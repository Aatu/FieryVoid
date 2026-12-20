<?php
declare(strict_types=1);
/* Hand family typing on the AST (batch 30; replaces the batch 27-29 regex scripts, which also typed commented-out code).

   Usage (in the container):
     php tools/strict-types/familytype.php <repo> <method> <pos|r> <type> [--dry] [--only Class,Class] [--except Class,Class]
   Writes <type> on every UNTYPED declaration of <method> (class, interface and trait methods; case-insensitive) at
   parameter position <pos> (0-based), or as the return type with `r`. Typed declarations are left alone (list them
   with --dry: they are printed as "keep"). The decision itself (why the type is right) belongs in ST_SKIP /
   STRICT_TYPES_FINDINGS.md; `--check` and touchcheck judge it like any written type. */
require __DIR__ . '/lib.php';

use PhpParser\Node;
use PhpParser\NodeFinder;
use PhpParser\ParserFactory;

$args = array_slice($argv, 1);
$dry = false; $only = null; $except = [];
$pos = [];
for ($i = 0; $i < count($args); $i++) {
    if ($args[$i] === '--dry') $dry = true;
    elseif ($args[$i] === '--only') $only = array_map('strtolower', explode(',', $args[++$i]));
    elseif ($args[$i] === '--except') $except = array_map('strtolower', explode(',', $args[++$i]));
    else $pos[] = $args[$i];
}
if (count($pos) !== 4) { fwrite(STDERR, "usage: familytype.php <repo> <method> <pos|r> <type> [--dry] [--only A,B] [--except A,B]\n"); exit(2); }
[$repo, $method, $at, $type] = $pos;
$repo = realpath($repo) ?: $repo;
$method = strtolower($method);
$parser = (new ParserFactory)->createForNewestSupportedVersion();
$finder = new NodeFinder;
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($repo . '/source/server', FilesystemIterator::SKIP_DOTS));
$files = [];
foreach ($it as $f) if ($f->getExtension() === 'php') $files[] = $f->getPathname();
sort($files);
$n = 0;
foreach ($files as $file) {
    $src = file_get_contents($file);
    if (stripos($src, $method) === false) continue;
    try { $ast = $parser->parse($src); } catch (Throwable $e) { continue; }
    $ins = [];
    foreach ($finder->findInstanceOf($ast, Node\Stmt\ClassLike::class) as $c) {
        $cn = $c->name ? $c->name->toString() : '{anonymous}';
        if ($only !== null && !in_array(strtolower($cn), $only, true)) continue;
        if (in_array(strtolower($cn), $except, true)) continue;
        foreach ($c->getMethods() as $m) {
            if (strtolower($m->name->toString()) !== $method) continue;
            $where = sprintf("%s:%d %s::%s", substr($file, strlen($repo) + 1), $m->getStartLine(), $cn, $m->name);
            if ($at === 'r') {
                if ($m->returnType !== null) { if ($dry) echo "keep $where\n"; continue; }
                // after the closing paren of the parameter list: find it in the source between the last param (or the name) and the body
                $from = $m->params ? end($m->params)->getEndFilePos() + 1 : $m->name->getEndFilePos() + 1;
                $close = strpos($src, ')', $from);
                if ($close === false) continue;
                $ins[$close + 1] = ": $type";
            } else {
                $p = $m->params[(int)$at] ?? null;
                if ($p === null || $p->variadic) continue;
                if ($p->type !== null) { if ($dry) echo "keep $where\n"; continue; }
                $ins[$p->getStartFilePos()] = "$type ";
            }
            echo "type $where\n";
            $n++;
        }
    }
    if (!$ins || $dry) continue;
    krsort($ins);
    foreach ($ins as $o => $txt) $src = substr($src, 0, $o) . $txt . substr($src, $o);
    file_put_contents($file, $src);
}
fwrite(STDERR, "$n declarations" . ($dry ? " (dry)" : '') . "\n");
