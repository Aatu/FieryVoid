<?php
/* Builds an instrumented copy of the repository's server code for collect.sh:
 *
 *   php instrument.php <repo root> <copy root>
 *
 * <copy root>/source/server is source/server with, in every function and method body (text edits, line numbers kept):
 *   - on the line of the opening brace: \TypeRec::a('<key>', $this or null, [$param1, $param2, ...]);
 *   - every `return expr;` of its own body becomes `return \TypeRec::r('<key>', expr);`
 *     (not in functions that return by reference or are generators).
 * Native types that source/server did not have before the conversion (tools/strict-types/base, from base.sh) are
 * removed from the copy, so the recorder sees the values as the callers pass them (not coerced by the types written
 * so far) and a type the evidence contradicts does not stop the run.
 * <copy root>/source/autoload.php is the real one with TypeRec.php required first. The snapshot test scripts are
 * copied (their __DIR__ must be in the copy) and their fixture directories are symlinked to the real ones.
 */
require __DIR__ . '/lib.php';

use PhpParser\Node;

[$self, $repo, $copy] = $argv + [null, null, null];
if (!$repo || !$copy) { fwrite(STDERR, "usage: php instrument.php <repo root> <copy root>\n"); exit(2); }
$repo = realpath($repo);

$rm = fn($d) => is_dir($d) ? exec('rm -rf ' . escapeshellarg($d)) : null;
$rm($copy);
mkdir("$copy/source", 0777, true);
mkdir("$copy/tests/server/snapshot", 0777, true);

$baseDir = __DIR__ . '/base';
if (!is_dir("$baseDir/source/server")) { fwrite(STDERR, "run tools/strict-types/base.sh first (on the host)\n"); exit(2); }
$fns = 0; $rets = 0; $stripped = 0; $failed = []; $writes = 0; $unwrapped = 0;
// own functions and methods with a by-reference parameter: a call to one with a property argument is a write site
$byRefNames = [];
foreach (stServerFiles($repo) as $file) {
    try { $ast = stParser()->parse(file_get_contents($file)); } catch (Throwable $e) { continue; }
    stEachFunction($ast, function ($class, $fn) use (&$byRefNames) {
        foreach ($fn->getParams() as $p) if ($p->byRef && isset($fn->name)) $byRefNames[strtolower($fn->name->toString())] = true;
    });
}
foreach (stServerFiles($repo) as $file) {
    $rel = substr($file, strlen($repo));
    $src = file_get_contents($file);
    $out = $src;
    try {
        $ast = stParser()->parse($src);
        $tokens = stParser()->getTokens();
        $edits = [];
        stEachFunction($ast, function ($class, $fn) use (&$edits, &$fns, &$rets, $tokens) {
            $key = stKey($class, $fn);
            if ($key === null || $fn->getStmts() === null) return;
            if ($class instanceof Node\Stmt\Interface_) return;
            $vars = [];
            foreach ($fn->getParams() as $p) $vars[] = $p->variadic ? 'null' : '$' . $p->var->name;
            $self = ($fn instanceof Node\Stmt\ClassMethod && !$fn->isStatic()) ? '$this' : 'null';
            $edits[] = [stBodyOpen($tokens, $fn) + 1, 0, sprintf(' \TypeRec::a(%s, %s, [%s]);', var_export($key, true), $self, implode(', ', $vars))];
            $fns++;
            $returns = stOwnReturns($fn, $hasYield);
            if ($fn->byRef || $hasYield) return;
            foreach ($returns as $r) {
                if ($r->expr === null) continue;
                $edits[] = [$r->expr->getStartFilePos(), 0, sprintf('\TypeRec::r(%s, ', var_export($key, true)), 'open', 0];
                $edits[] = [$r->expr->getEndFilePos() + 1, 0, ')', 'close', 0];
                $rets++;
            }
        });
        $base = stBaseTypes($baseDir, $rel) ?? [];
        foreach (stDeclaredTypes($ast, $tokens) as $id => [$from, $to]) {
            if (isset($base[$id])) continue;
            while ($to < strlen($src) && $src[$to] === ' ') $to++;
            $edits[] = [$from, $to - $from, ''];
            $stripped++;
        }
        $site = ltrim($rel, '/');
        $wrap = stWriteSites($ast, $src, $site, $byRefNames, $writes, $unwrapped); // [pos, text, open|close, depth]
        $out = stApplyOrdered($src, $edits, $wrap);
    } catch (Throwable $e) {
        $failed[] = "$rel: " . $e->getMessage();
    }
    $dest = $copy . $rel;
    if (!is_dir(dirname($dest))) mkdir(dirname($dest), 0777, true);
    file_put_contents($dest, $out);
}

file_put_contents("$copy/source/autoload.php",
    "<?php require_once " . var_export(__DIR__ . '/TypeRec.php', true) . "; ?>" . file_get_contents("$repo/source/autoload.php"));
foreach (scandir("$repo/source") as $e) {
    if ($e === '.' || $e === '..' || $e === 'server' || $e === 'autoload.php' || $e === 'public') continue;
    symlink("$repo/source/$e", "$copy/source/$e");
}
// source/public: global.php (and what it includes) copied, so that its dirname(__DIR__) is the copy; the rest linked
mkdir("$copy/source/public");
foreach (scandir("$repo/source/public") as $e) {
    if ($e === '.' || $e === '..') continue;
    if ($e === 'global.php' || $e === 'compression_helper.php') copy("$repo/source/public/$e", "$copy/source/public/$e");
    else symlink("$repo/source/public/$e", "$copy/source/public/$e");
}
// static ship generation (it builds every class with the enhancement offer lists on, which the class test leaves off),
// writing under the copy instead of source/public/static
file_put_contents("$copy/generateStaticShipFile.php", str_replace("__DIR__ . '/source/public/static", "'$copy/static",
    file_get_contents("$repo/generateStaticShipFile.php")));
mkdir("$copy/static/json", 0777, true);
foreach (scandir("$repo/tests/server/snapshot") as $e) {
    if ($e === '.' || $e === '..') continue;
    $from = "$repo/tests/server/snapshot/$e";
    if (is_dir($from)) symlink($from, "$copy/tests/server/snapshot/$e");
    else copy($from, "$copy/tests/server/snapshot/$e");
}
symlink("$repo/docker", "$copy/docker");

echo "instrumented $fns functions, $rets returns, $writes property write sites ($unwrapped not: receiver with side effects); stripped $stripped native types written by the conversion\n";
foreach ($failed as $f) echo "not instrumented (parse error): $f\n";

/** Insertions at one position in text order: closes inner first, then the rest, then opens outer first. */
function stApplyOrdered(string $src, array $edits, array $wrap): string
{
    $at = []; $plain = [];
    foreach ($edits as $e) {
        if ($e[1] === 0 && isset($e[3])) $at[$e[0]][] = [$e[2], $e[3], $e[4]];
        elseif ($e[1] === 0) $at[$e[0]][] = [$e[2], 'other', 0];
        else $plain[] = $e;
    }
    foreach ($wrap as [$pos, $text, $kind, $depth]) $at[$pos][] = [$text, $kind, $depth];
    foreach ($at as $pos => $list) {
        usort($list, function ($a, $b) {
            $rank = ['close' => 0, 'other' => 1, 'open' => 2];
            if ($a[1] !== $b[1]) return $rank[$a[1]] <=> $rank[$b[1]];
            return $a[1] === 'close' ? $b[2] <=> $a[2] : $a[2] <=> $b[2];
        });
        $plain[] = [$pos, 0, implode('', array_column($list, 0))];
    }
    return stApplyEdits($src, $plain);
}

/** An expression that can be evaluated again without side effects (the receiver of a write, read after it). */
function stPure($e): bool
{
    if ($e instanceof Node\Expr\Variable) return is_string($e->name);
    if ($e instanceof Node\Scalar || $e instanceof Node\Expr\ConstFetch || $e instanceof Node\Expr\ClassConstFetch) return true;
    if ($e instanceof Node\Expr\PropertyFetch) return stPure($e->var) && ($e->name instanceof Node\Identifier || stPure($e->name));
    if ($e instanceof Node\Expr\StaticPropertyFetch) return $e->class instanceof Node\Name && $e->name instanceof Node\VarLikeIdentifier;
    if ($e instanceof Node\Expr\ArrayDimFetch) return $e->dim !== null && stPure($e->var) && stPure($e->dim);
    if ($e instanceof Node\Expr\BinaryOp\Concat) return stPure($e->left) && stPure($e->right);
    return false;
}

/** The write sites of a file: every `=`, compound op, `=&`, ++/-- and element write whose target is a property, and
    every call passing a property to a (possibly) by-reference parameter, wrapped as
    \TypeRec::w('<file>:<line>', <write>, fn() => [<receiver>, <name>]) so the recorder reads the property after it. */
function stWriteSites(array $ast, string $src, string $site, array $byRefNames, int &$writes, int &$unwrapped): array
{
    $out = [];
    $text = fn(Node $n) => substr($src, $n->getStartFilePos(), $n->getEndFilePos() - $n->getStartFilePos() + 1);
    $propOf = function ($t) {
        while ($t instanceof Node\Expr\ArrayDimFetch) $t = $t->var;
        return $t instanceof Node\Expr\PropertyFetch ? $t : null;
    };
    $walk = function ($n, int $depth) use (&$walk, &$out, $text, $propOf, $site, $byRefNames, &$writes, &$unwrapped) {
        if (is_array($n)) { foreach ($n as $x) $walk($x, $depth); return; }
        if (!$n instanceof Node) return;
        $fetch = null;
        if ($n instanceof Node\Expr\Assign || $n instanceof Node\Expr\AssignOp || $n instanceof Node\Expr\AssignRef
            || $n instanceof Node\Expr\PreInc || $n instanceof Node\Expr\PostInc || $n instanceof Node\Expr\PreDec || $n instanceof Node\Expr\PostDec) {
            $fetch = $propOf($n->var);
        } elseif ($n instanceof Node\Expr\FuncCall || $n instanceof Node\Expr\MethodCall || $n instanceof Node\Expr\StaticCall) {
            $refIdx = null;
            if ($n instanceof Node\Expr\FuncCall && $n->name instanceof Node\Name && function_exists($n->name->toString())
                && ($rf = new ReflectionFunction($n->name->toString()))->isInternal()) {
                foreach ($rf->getParameters() as $i => $rp) if ($rp->isPassedByReference()) $refIdx[$i] = true;
                if ($refIdx && ($last = end($rf->getParameters())) && $last->isVariadic() && $last->isPassedByReference()) $refIdx['*'] = true;
            } elseif (isset($n->name) && $n->name instanceof Node\Identifier || $n->name instanceof Node\Name) {
                if (isset($byRefNames[strtolower($n->name->toString())])) $refIdx = ['*' => true];
            }
            if ($refIdx) foreach ($n->args as $i => $a) {
                if (!$a instanceof Node\Arg || !(isset($refIdx[$i]) || isset($refIdx['*']))) continue;
                if (($fetch = $propOf($a->value)) !== null) break;
            }
        }
        if ($fetch !== null) {
            if (stPure($fetch->var) && ($fetch->name instanceof Node\Identifier || stPure($fetch->name))) {
                $name = $fetch->name instanceof Node\Identifier ? var_export($fetch->name->toString(), true) : $text($fetch->name);
                $out[] = [$n->getStartFilePos(), sprintf('\TypeRec::w(%s, ', var_export($site . ':' . $n->getStartLine(), true)), 'open', $depth + 1];
                $out[] = [$n->getEndFilePos() + 1, sprintf(', fn() => [%s, %s])', $text($fetch->var), $name), 'close', $depth + 1];
                $writes++;
                $depth++;
            } else {
                $unwrapped++;
            }
        }
        foreach ($n->getSubNodeNames() as $s) $walk($n->$s, $depth);
    };
    $walk($ast, 0);
    return $out;
}
