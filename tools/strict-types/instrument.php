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
$fns = 0; $rets = 0; $stripped = 0; $failed = [];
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
                $edits[] = [$r->expr->getStartFilePos(), 0, sprintf('\TypeRec::r(%s, ', var_export($key, true))];
                $edits[] = [$r->expr->getEndFilePos() + 1, 0, ')'];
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
        $out = stApplyEdits($src, $edits);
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

echo "instrumented $fns functions, $rets returns; stripped $stripped native types written by the conversion\n";
foreach ($failed as $f) echo "not instrumented (parse error): $f\n";
