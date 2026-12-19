<?php
/* Deletes class members by name, on the AST (nikic/php-parser from tools/strict-types/vendor): commented-out code is
   never touched. Used for "Dead code deletion 1" on this branch and, with the same list, on aava-php-base-casts (the
   comparison baseline), so both trees lose the same lines.

   Usage (container, repo root):
       php tools/dead-code/delete.php <root> <list.tsv> [--dry]
   <root> is the tree to edit (`.` or a checkout of another branch); list lines: relpath TAB Class TAB method|property TAB name
   (property names without `$`). A method goes with its doc comment; a property with its doc comment, or only its own
   item when the declaration is grouped (`public $a, $b;`). A line left with nothing but whitespace or a trailing `//`
   comment goes whole. Every listed member must be found exactly once, or nothing is written for that file. */
require __DIR__ . '/../strict-types/lib.php';

use PhpParser\Node;
use PhpParser\NodeFinder;

[$root, $listFile] = [$argv[1] ?? null, $argv[2] ?? null];
$dry = in_array('--dry', $argv, true);
if ($root === null || $listFile === null) { fwrite(STDERR, "usage: delete.php <root> <list.tsv> [--dry]\n"); exit(2); }

$byFile = [];
foreach (file($listFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
    [$rel, $class, $kind, $name] = explode("\t", $line);
    $byFile[$rel][] = [strtolower($class), $kind, $name];
}

$finder = new NodeFinder();
$bad = 0; $removedLines = 0; $removed = 0;
foreach ($byFile as $rel => $items) {
    $path = "$root/$rel";
    $src = file_get_contents($path);
    $ast = stParser()->parse($src);
    $ranges = []; // [start, end) byte offsets
    $ok = true;
    foreach ($items as [$class, $kind, $name]) {
        $hits = [];
        foreach ($finder->findInstanceOf($ast, Node\Stmt\ClassLike::class) as $c) {
            if ($c->name === null || strtolower($c->name->toString()) !== $class) continue;
            foreach ($c->stmts as $st) {
                if ($kind === 'method' && $st instanceof Node\Stmt\ClassMethod && strtolower($st->name->toString()) === strtolower($name)) {
                    $hits[] = [nodeStart($st), $st->getEndFilePos() + 1];
                }
                if ($kind === 'property' && $st instanceof Node\Stmt\Property) {
                    foreach ($st->props as $i => $p) {
                        if ($p->name->toString() !== $name) continue;
                        if (count($st->props) === 1) { $hits[] = [nodeStart($st), $st->getEndFilePos() + 1]; continue; }
                        // grouped: the item and the comma after it (or before it, for the last one)
                        if ($i < count($st->props) - 1) $hits[] = [$p->getStartFilePos(), $st->props[$i + 1]->getStartFilePos()];
                        else $hits[] = [$st->props[$i - 1]->getEndFilePos() + 1, $p->getEndFilePos() + 1];
                    }
                }
            }
        }
        if (count($hits) !== 1) { fwrite(STDERR, "NOT FOUND ONCE (" . count($hits) . "): $rel $class::$name ($kind)\n"); $ok = false; $bad++; continue; }
        $ranges[] = $hits[0];
    }
    if (!$ok) continue;
    usort($ranges, fn($a, $b) => $b[0] <=> $a[0]);
    $before = substr_count($src, "\n");
    foreach ($ranges as [$s, $e]) {
        $ls = strrpos(substr($src, 0, $s), "\n"); $ls = $ls === false ? 0 : $ls + 1;
        $le = strpos($src, "\n", $e); $le = $le === false ? strlen($src) : $le;
        $head = substr($src, $ls, $s - $ls);
        $tail = substr($src, $e, $le - $e);
        if (trim($head) === '' && (trim($tail) === '' || preg_match('~^\s*//~', $tail))) { $s = $ls; $e = min($le + 1, strlen($src)); }
        $src = substr($src, 0, $s) . substr($src, $e);
        $removed++;
    }
    $removedLines += $before - substr_count($src, "\n");
    if (!$dry) file_put_contents($path, $src);
}
echo "removed $removed members, $removedLines lines" . ($dry ? ' (dry)' : '') . "; not found: $bad\n";
exit($bad ? 1 : 0);

function nodeStart(Node $n): int
{
    $d = $n->getDocComment();
    return $d !== null ? $d->getStartFilePos() : $n->getStartFilePos();
}
