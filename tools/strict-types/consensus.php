<?php
declare(strict_types=1);
/* Sibling consensus for untyped override params (batch 30; the batch-28 rollPulses rule made general). AST only:
   commented-out code is never touched.

   Usage (in the container): php tools/strict-types/consensus.php <repo> [--dry] [--list <file>] [paths...]
   Off switch: ST_NO_CONSENSUS=1 (prints nothing, writes nothing).

   An untyped param P at position k of method m in class C (not a constructor or magic method, not variadic, not by
   reference) gets type T when
   - every declaration of m in C's family (the subtree of the topmost ancestor of C that declares m) that has a typed
     param at k has exactly T there (order of union members ignored), and there is at least one;
   - every ancestor of C that declares m is typed T at k (so C's T is a legal override: PHP refuses a child narrowing an
     untyped parent), and no interface the class or an ancestor implements declares m (own or built-in);
   - no class name in the family is declared twice (the `_old` copies);
   - P is never written in the body (assignment, compound op, ++/--, by-reference capture, foreach target, unset,
     extract / parse_str), and its default, if any, is a literal T takes;
   - for a T with a scalar member (int, float, string, bool), where a coercive caller could see its value converted:
     the body uses P only where int / float / numeric-string forms behave the same (arguments, arithmetic, loose
     comparisons, array keys, conditions, returns): no `===` / `!==`, `.` / interpolation / echo / print, is_*() /
     gettype / var_export / json_encode / serialize / strval / settype / instanceof, `match`.
   The callers of an override are the family's polymorphic call sites, which already pass T to the typed siblings
   (evidence and --check judged them); `--check` judges the new types like any other. Repeats to a fixed point.
   --list writes "file:line Class::method $param : type" per typed param. */
require __DIR__ . '/lib.php';
require __DIR__ . '/familylib.php';

use PhpParser\Node;
use PhpParser\NodeFinder;
use PhpParser\ParserFactory;

if (getenv('ST_NO_CONSENSUS')) { fwrite(STDERR, "consensus: off (ST_NO_CONSENSUS)\n"); exit(0); }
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
    $classes = []; $asts = []; $ifaces = [];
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
            foreach ($c->getMethods() as $m) {
                $ps = [];
                foreach ($m->params as $pa) $ps[] = $pa->type ? $pp->prettyPrint([$pa->type]) : null;
                $ms[strtolower($m->name->toString())] = $ps;
            }
            $classes[$lc] = ['parent' => $c->extends ? strtolower($c->extends->toString()) : null, 'methods' => $ms,
                'ifaces' => array_map(fn($n) => strtolower($n->toString()), $c->implements), 'dup' => false];
        }
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Interface_::class) as $i)
            $ifaces[strtolower($i->name->toString())] = ['extends' => array_map(fn($n) => strtolower($n->toString()), $i->extends),
                'methods' => array_map(fn($m) => strtolower($m->name->toString()), $i->getMethods())];
    }
    $chain = function (string $lc) use (&$classes): ?array { // C and its ancestors, or null when one is unknown / duplicated
        $out = [];
        for ($i = 0; $lc !== null && $i < 50; $i++) {
            if (!isset($classes[$lc]) || $classes[$lc]['dup']) return null;
            $out[] = $lc; $lc = $classes[$lc]['parent'];
        }
        return $out;
    };
    $ifaceDeclares = function (array $chainLc, string $m) use (&$classes, &$ifaces): bool {
        $todo = []; foreach ($chainLc as $lc) array_push($todo, ...$classes[$lc]['ifaces']);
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
    // children index for subtree walks
    $children = [];
    foreach ($classes as $lc => $info) if ($info['parent'] !== null) $children[$info['parent']][] = $lc;
    $subtree = function (string $root) use (&$children): array {
        $out = []; $todo = [$root];
        while ($todo) { $x = array_pop($todo); $out[] = $x; foreach ($children[$x] ?? [] as $c) $todo[] = $c; }
        return $out;
    };

    $n = 0;
    foreach ($asts as $file => [$src, $ast]) {
        if (!$inPaths($file)) continue;
        $ins = [];
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Class_::class) as $c) {
            if ($c->name === null) continue;
            $clc = strtolower($c->name->toString());
            $ch = $chain($clc);
            if ($ch === null) continue;
            foreach ($c->getMethods() as $meth) {
                $mlc = strtolower($meth->name->toString());
                if (str_starts_with($mlc, '__') || $meth->stmts === null) continue;
                $untyped = [];
                foreach ($meth->params as $k => $pa) if (!$pa->type && !$pa->variadic && !$pa->byRef && !$pa->attrGroups && !$pa->flags
                    && $pa->var instanceof Node\Expr\Variable && is_string($pa->var->name)) $untyped[$k] = $pa;
                if (!$untyped) continue;
                if ($ifaceDeclares($ch, $mlc)) continue;
                $root = null; foreach ($ch as $a) if (isset($classes[$a]['methods'][$mlc])) $root = $a;
                $family = $subtree($root);
                foreach ($family as $d) if ($classes[$d]['dup']) continue 2;
                foreach ($untyped as $k => $pa) {
                    $types = [];
                    foreach ($family as $d) {
                        $t = $classes[$d]['methods'][$mlc][$k] ?? null;
                        if ($t !== null) $types[implode('|', csMembers($t))] = $t;
                    }
                    if (count($types) !== 1) continue;
                    $type = reset($types); $mem = csMembers($type);
                    if (in_array('mixed', $mem, true)) continue;
                    // every ancestor declaration typed (equal by consensus)
                    foreach (array_slice($ch, 1) as $a) if (isset($classes[$a]['methods'][$mlc]) && ($classes[$a]['methods'][$mlc][$k] ?? null) === null) continue 2;
                    $name = $pa->var->name;
                    if ($pa->default !== null && !csDefaultFits($pa->default, $mem)) continue;
                    $GLOBALS['csName'] = $name;
                    if (csWritten($meth->stmts, $name, $finder)) continue;
                    if (array_intersect($mem, ['int', 'float', 'string', 'bool']) && csScalarUnsafe($meth->stmts, $name, $finder)) continue;
                    $ins[$pa->getStartFilePos()] = "$type ";
                    $line = sprintf("%s:%d %s::%s \$%s : %s", substr($file, strlen($repo) + 1), $meth->getStartLine(), $c->name, $meth->name, $name, $type);
                    echo $line, "\n"; $listed[] = $line;
                    $n++;
                }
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
