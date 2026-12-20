<?php
declare(strict_types=1);
/* Pass-through params (batch 30). AST only: commented-out code is never touched.

   Usage (in the container): php tools/strict-types/passthrough.php <repo> [--dry] [--list <file>] [paths...]
   Off switch: ST_NO_PASSTHROUGH=1 (prints nothing, writes nothing).

   The general form of ctor-forward.php. An untyped param P of a function or method in a strict file gets type T when
   - a call that always runs when the body gets that far (ptCalls: inside a top-level statement, with nothing before it
     that can leave the body (return / throw / exit; no generators), in an unconditional part of it: not behind
     && / || / ?? / ?:, a match arm, a closure or a nullsafe chain) passes P as the plain variable at a non-variadic
     position k whose declared type is T, where the callee is certain: an own function, `new X`, `X::m()`,
     `parent::m()` (the nearest ancestor's declaration), or `$this->m()` / `self::m()` / `static::m()` (the
     implementation found upwards AND every override below the class must have the same type there);
   - P is never written (as consensus.php), its default is a literal T takes, T has no bare `float` without `int` (an
     int would be converted at the new boundary instead of in the callee);
   - for a method: no interface the class or an ancestor implements declares it; every ancestor declaration is typed
     at P's position with members T has (PHP refuses narrowing); every typed descendant declaration takes all of T.
   Every value that got past that statement before already met T in a strict call, so behaviour is kept except that
   the same TypeError comes a few lines earlier (and a coercive caller's convertible scalar is now converted where
   it used to fail at the callee). Repeats to a fixed point. --list writes one line per typed param. */
require __DIR__ . '/lib.php';
require __DIR__ . '/familylib.php';

use PhpParser\Node;
use PhpParser\NodeFinder;
use PhpParser\ParserFactory;

if (getenv('ST_NO_PASSTHROUGH')) { fwrite(STDERR, "passthrough: off (ST_NO_PASSTHROUGH)\n"); exit(0); }
$args = array_slice($argv, 1);
$repo = realpath(array_shift($args) ?? '.') ?: '.';
$dry = false; $listFile = null; $paths = [];
for ($i = 0; $i < count($args); $i++) {
    if ($args[$i] === '--dry') $dry = true;
    elseif ($args[$i] === '--list') $listFile = $args[++$i];
    else $paths[] = $args[$i];
}
if ($paths === []) $paths = [$repo . '/source/server'];
$parser = (new ParserFactory)->createForNewestSupportedVersion();
$pp = new PhpParser\PrettyPrinter\Standard;
$finder = new NodeFinder;

$all = [];
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($repo . '/source/server', FilesystemIterator::SKIP_DOTS));
foreach ($it as $f) if ($f->getExtension() === 'php') $all[] = $f->getPathname();
sort($all);
$inPaths = function (string $file) use ($paths): bool {
    foreach ($paths as $p) { $r = realpath($p); if ($r !== false && ($file === $r || str_starts_with($file, $r . '/'))) return true; }
    return false;
};

$round = 0; $total = 0; $listed = [];
do {
    $round++;
    $classes = []; $asts = []; $ifaces = []; $funcs = [];
    $sig = function ($fn) use ($pp): array {
        $ps = [];
        foreach ($fn->params as $pa) $ps[] = [$pa->type ? $pp->prettyPrint([$pa->type]) : null, $pa->variadic];
        return $ps;
    };
    foreach ($all as $file) {
        $src = file_get_contents($file);
        if (!str_contains($src, '<?php')) continue;
        try { $ast = $parser->parse($src); } catch (Throwable $e) { continue; }
        $asts[$file] = [$src, $ast];
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Class_::class) as $c) {
            if ($c->name === null) continue;
            $lc = strtolower($c->name->toString());
            if (isset($classes[$lc])) { $classes[$lc]['dup'] = true; continue; }
            $ms = [];
            foreach ($c->getMethods() as $m) $ms[strtolower($m->name->toString())] = $sig($m);
            $classes[$lc] = ['parent' => $c->extends ? strtolower($c->extends->toString()) : null, 'methods' => $ms,
                'ifaces' => array_map(fn($n) => strtolower($n->toString()), $c->implements), 'dup' => false];
        }
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Interface_::class) as $i)
            $ifaces[strtolower($i->name->toString())] = ['extends' => array_map(fn($n) => strtolower($n->toString()), $i->extends),
                'methods' => array_map(fn($m) => strtolower($m->name->toString()), $i->getMethods())];
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Function_::class) as $fn) {
            $lc = strtolower($fn->name->toString());
            $funcs[$lc] = isset($funcs[$lc]) ? null : $sig($fn); // declared twice: ambiguous
        }
    }
    $children = [];
    foreach ($classes as $lc => $info) if ($info['parent'] !== null) $children[$info['parent']][] = $lc;
    $up = function (?string $lc, string $m) use (&$classes): ?array { // nearest declaration upwards
        for ($i = 0; $lc !== null && $i < 50; $i++) {
            if (!isset($classes[$lc]) || $classes[$lc]['dup']) return null;
            if (isset($classes[$lc]['methods'][$m])) return $classes[$lc]['methods'][$m];
            $lc = $classes[$lc]['parent'];
        }
        return null;
    };
    $below = function (string $lc, string $m) use (&$classes, &$children): ?array { // declarations strictly below, null if a dup
        $out = []; $todo = $children[$lc] ?? [];
        while ($todo) {
            $x = array_pop($todo);
            if ($classes[$x]['dup']) return null;
            if (isset($classes[$x]['methods'][$m])) $out[] = $classes[$x]['methods'][$m];
            foreach ($children[$x] ?? [] as $c) $todo[] = $c;
        }
        return $out;
    };
    $ifaceDeclares = function (string $lc, string $m) use (&$classes, &$ifaces): bool {
        $todo = [];
        for ($i = 0; $lc !== null && $i < 50; $i++) {
            if (!isset($classes[$lc])) return true;
            array_push($todo, ...$classes[$lc]['ifaces']);
            $lc = $classes[$lc]['parent'];
        }
        $seen = [];
        while ($todo) {
            $n = array_pop($todo);
            if (isset($seen[$n])) continue; $seen[$n] = true;
            if (!isset($ifaces[$n])) { if ($n !== 'jsonserializable' || $m === 'jsonserialize') return true; continue; }
            if (in_array($m, $ifaces[$n]['methods'], true)) return true;
            array_push($todo, ...$ifaces[$n]['extends']);
        }
        return false;
    };
    // the callee's declared type at position $k, or null when it is not certain
    $calleeType = function (Node\Expr $call, int $k, ?string $clc) use (&$classes, &$funcs, $up, $below): ?string {
        $at = function (?array $ps) use ($k): ?string { if ($ps === null || !isset($ps[$k]) || $ps[$k][1]) return null; return $ps[$k][0]; };
        if ($call instanceof Node\Expr\FuncCall) {
            if (!$call->name instanceof Node\Name) return null;
            $lc = strtolower(ltrim($call->name->toString(), '\\'));
            return array_key_exists($lc, $funcs) ? $at($funcs[$lc]) : null;
        }
        if ($call instanceof Node\Expr\New_) {
            if (!$call->class instanceof Node\Name) return null;
            $n = strtolower($call->class->toString());
            if (in_array($n, ['self', 'static', 'parent'], true)) return null;
            return $at($up($n, '__construct'));
        }
        if (!$call->name instanceof Node\Identifier) return null;
        $m = strtolower($call->name->toString());
        $virtual = function () use ($clc, $m, $at, $up, $below): ?string {
            if ($clc === null) return null;
            $t = $at($up($clc, $m));
            if ($t === null) return null;
            $bs = $below($clc, $m);
            if ($bs === null) return null;
            foreach ($bs as $ps) if ($at($ps) !== $t) return null;
            return $t;
        };
        if ($call instanceof Node\Expr\MethodCall) {
            if (!$call->var instanceof Node\Expr\Variable || $call->var->name !== 'this') return null;
            return $virtual();
        }
        if ($call instanceof Node\Expr\StaticCall && $call->class instanceof Node\Name) {
            $n = strtolower($call->class->toString());
            if ($n === 'parent') return $clc === null ? null : $at($up($classes[$clc]['parent'] ?? null, $m));
            if ($n === 'self' || $n === 'static') return $virtual();
            return isset($classes[$n]) ? $at($up($n, $m)) : null;
        }
        return null;
    };

    $n = 0;
    foreach ($asts as $file => [$src, $ast]) {
        if (!$inPaths($file)) continue;
        if (!preg_match('/declare\s*\(\s*strict_types\s*=\s*1\s*\)/', $src)) continue;
        $ins = [];
        $fns = [];
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Class_::class) as $c) {
            if ($c->name === null) continue;
            $clc = strtolower($c->name->toString());
            if ($classes[$clc]['dup'] ?? true) continue;
            foreach ($c->getMethods() as $m) $fns[] = [$m, $clc, $c->name->toString()];
        }
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Function_::class) as $fn) if (($funcs[strtolower($fn->name->toString())] ?? null) !== null) $fns[] = [$fn, null, null];
        foreach ($fns as [$fn, $clc, $cname]) {
            if ($fn->stmts === null) continue;
            $mlc = strtolower($fn->name->toString());
            if ($clc !== null && $mlc !== '__construct' && str_starts_with($mlc, '__')) continue;
            if ($finder->findFirst($fn->stmts, fn($x) => $x instanceof Node\Expr\Yield_ || $x instanceof Node\Expr\YieldFrom)) continue;
            $untyped = [];
            foreach ($fn->params as $k => $pa) if (!$pa->type && !$pa->variadic && !$pa->byRef && !$pa->attrGroups && !$pa->flags
                && $pa->var instanceof Node\Expr\Variable && is_string($pa->var->name)) $untyped[$pa->var->name] = $k;
            if (!$untyped) continue;
            $isMethod = $clc !== null;
            if ($isMethod && $mlc !== '__construct' && $ifaceDeclares($clc, $mlc)) continue;
            // the certain calls: top-level statements before anything that can leave the body
            $found = []; // name => type
            foreach ($fn->stmts as $st) {
                foreach (ptCalls($st) as $e) {
                    $ok = true;
                    foreach ($e->args as $a) if (!$a instanceof Node\Arg || $a->unpack || $a->name !== null) $ok = false;
                    if ($ok) foreach ($e->args as $k => $a) {
                        if (!$a->value instanceof Node\Expr\Variable || !is_string($a->value->name) || !isset($untyped[$a->value->name])) continue;
                        if (isset($found[$a->value->name])) continue;
                        $t = $calleeType($e, $k, $clc);
                        if ($t !== null) $found[$a->value->name] = $t;
                    }
                }
                if ($st instanceof Node\Stmt\Return_ || $finder->findFirst([$st], fn($x) => $x instanceof Node\Stmt\Return_ || $x instanceof Node\Expr\Throw_ || $x instanceof Node\Expr\Exit_)) break;
            }
            foreach ($found as $name => $type) {
                $mem = csMembers($type);
                if (in_array('mixed', $mem, true) || (in_array('float', $mem, true) && !in_array('int', $mem, true))) continue;
                $k = $untyped[$name]; $pa = $fn->params[$k];
                if ($pa->default !== null && !csDefaultFits($pa->default, $mem)) continue;
                $GLOBALS['csName'] = $name;
                if (csWritten($fn->stmts, $name, $finder)) continue;
                if ($isMethod) {
                    // ancestors typed with members T has; typed descendants take all of T
                    $pl = $classes[$clc]['parent'];
                    for ($i = 0; $pl !== null && $i < 50; $i++) {
                        if (!isset($classes[$pl]) || $classes[$pl]['dup']) continue 2;
                        if (isset($classes[$pl]['methods'][$mlc]) && $mlc !== '__construct') {
                            $at = $classes[$pl]['methods'][$mlc][$k][0] ?? null;
                            if ($at === null || array_diff(csMembers($at), $mem)) continue 2;
                        }
                        $pl = $classes[$pl]['parent'];
                    }
                    if ($mlc !== '__construct') {
                        $bs = $below($clc, $mlc);
                        if ($bs === null) continue;
                        foreach ($bs as $ps) { $dt = $ps[$k][0] ?? null; if ($dt !== null && array_diff($mem, csMembers($dt))) continue 2; }
                    }
                }
                $ins[$pa->getStartFilePos()] = "$type ";
                $line = sprintf("%s:%d %s%s \$%s : %s", substr($file, strlen($repo) + 1), $fn->getStartLine(), $cname !== null ? "$cname::" : '', $fn->name, $name, $type);
                echo $line, "\n"; $listed[] = $line;
                $n++;
            }
        }
        if (!$ins || $dry) continue;
        krsort($ins);
        foreach ($ins as $at => $txt) $src = substr($src, 0, $at) . $txt . substr($src, $at);
        file_put_contents($file, $src);
    }
    $total += $n;
    fwrite(STDERR, "round $round: $n params\n");
} while ($n > 0 && !$dry);
fwrite(STDERR, "total: $total params\n");
if ($listFile !== null) file_put_contents($listFile, implode("\n", $listed) . "\n");

/** the calls that always run when statement $st runs (its unconditional parts), outermost first */
function ptCalls(Node $n): array
{
    $out = [];
    $walk = function (?Node $e) use (&$walk, &$out): void {
        if ($e === null) return;
        if ($e instanceof Node\Stmt\Expression || $e instanceof Node\Stmt\Return_) { $walk($e->expr); return; }
        if ($e instanceof Node\Stmt\If_ || $e instanceof Node\Stmt\Switch_ || $e instanceof Node\Stmt\While_) { $walk($e->cond); return; }
        if ($e instanceof Node\Stmt\Foreach_) { $walk($e->expr); return; }
        if ($e instanceof Node\Stmt\Echo_) { foreach ($e->exprs as $x) $walk($x); return; }
        if ($e instanceof Node\Stmt\For_) { foreach ($e->init as $x) $walk($x); return; }
        if (!$e instanceof Node\Expr) return;
        $nullsafe = fn($x) => (new NodeFinder)->findFirst([$x], fn($y) => $y instanceof Node\Expr\NullsafeMethodCall || $y instanceof Node\Expr\NullsafePropertyFetch) !== null;
        if ($e instanceof Node\Expr\FuncCall || $e instanceof Node\Expr\New_ || $e instanceof Node\Expr\MethodCall || $e instanceof Node\Expr\StaticCall) {
            if ($e instanceof Node\Expr\MethodCall && $nullsafe($e->var)) return;
            $out[] = $e;
            if ($e instanceof Node\Expr\MethodCall) $walk($e->var);
            if ($e instanceof Node\Expr\FuncCall && $e->name instanceof Node\Expr) $walk($e->name);
            foreach ($e->args as $a) if ($a instanceof Node\Arg) $walk($a->value);
            return;
        }
        if ($e instanceof Node\Expr\BinaryOp) {
            $walk($e->left);
            if (!$e instanceof Node\Expr\BinaryOp\BooleanAnd && !$e instanceof Node\Expr\BinaryOp\BooleanOr && !$e instanceof Node\Expr\BinaryOp\LogicalAnd
                && !$e instanceof Node\Expr\BinaryOp\LogicalOr && !$e instanceof Node\Expr\BinaryOp\Coalesce) $walk($e->right);
            return;
        }
        if ($e instanceof Node\Expr\Assign || $e instanceof Node\Expr\AssignOp) { if (!$e instanceof Node\Expr\AssignOp\Coalesce) $walk($e->expr); return; }
        if ($e instanceof Node\Expr\Ternary || $e instanceof Node\Expr\Match_) { $walk($e->cond); return; }
        if ($e instanceof Node\Expr\UnaryMinus || $e instanceof Node\Expr\UnaryPlus || $e instanceof Node\Expr\BooleanNot
            || $e instanceof Node\Expr\BitwiseNot || $e instanceof Node\Expr\Cast || $e instanceof Node\Expr\Print_) { $walk($e->expr); return; }
        if ($e instanceof Node\Expr\Array_) { foreach ($e->items as $it) if ($it !== null && !$it->unpack) { $walk($it->key); $walk($it->value); } return; }
        if ($e instanceof Node\Expr\ArrayDimFetch || $e instanceof Node\Expr\PropertyFetch) { if (!$nullsafe($e)) $walk($e->var); return; }
    };
    $walk($n);
    return $out;
}
