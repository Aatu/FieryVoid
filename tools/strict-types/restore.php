<?php
declare(strict_types=1);
/* Batch 36: write back the native types an older tree had and the current tree lost (batch 35's strip rounds), without
   stripping anything: types are only ADDED to untyped params / returns, or widened (--widen).

   Usage (in the container):
     php tools/strict-types/restore.php <repo> <oldRepo> [--dry] [--list <file>]
       For every param / return typed in <oldRepo>/source/server and untyped now (same file, class, method, position and
       param name), write the old type, kept LSP-safe over the class hierarchy (own classes and interfaces):
       - a param: every ancestor declaration of the method must be typed (an untyped one = mixed: the restore is dropped),
         and the restored type takes the union of the ancestors' types (widened, never narrowed);
       - a return: every override below must be typed with a subset (an untyped one drops the restore; a typed one outside
         the old type widens it), and the result must fit every typed ancestor's return (else dropped).
       Constructors are not checked against ancestors (PHP does not). Trait methods and classes with a duplicated name
       are left (counted). Repeats to a fixed point.
     php tools/strict-types/restore.php <repo> --widen <file> [--dry]
       <file>: lines "Class::method#p<i> kinds" or "Class::method#r kinds" (kinds comma-separated, e.g. null,float):
       adds the kinds to that declaration, and for a param also to every typed override below, for a return to every
       typed ancestor declaration above (both widen, so LSP holds). */
require __DIR__ . '/lib.php';

use PhpParser\Node;

$args = array_slice($argv, 1);
$dry = false; $list = null; $widen = null; $pos = [];
for ($i = 0; $i < count($args); $i++) {
    if ($args[$i] === '--dry') $dry = true;
    elseif ($args[$i] === '--list') $list = $args[++$i];
    elseif ($args[$i] === '--widen') $widen = $args[++$i];
    else $pos[] = $args[$i];
}
$repo = rtrim($pos[0] ?? '', '/');
$old = $widen === null ? rtrim($pos[1] ?? '', '/') : null;
if ($repo === '' || ($widen === null && $old === '')) { fwrite(STDERR, "usage: restore.php <repo> <oldRepo> [--dry] [--list f] | <repo> --widen <file> [--dry]\n"); exit(2); }

/** Members of a type node, as written (null when it cannot be handled: intersection types). */
function rsMembers(?Node $t): ?array
{
    if ($t === null) return null;
    if ($t instanceof Node\NullableType) { $m = rsMembers($t->type); return $m === null ? null : array_merge($m, ['null']); }
    if ($t instanceof Node\UnionType) { $out = []; foreach ($t->types as $x) { $m = rsMembers($x); if ($m === null) return null; $out = array_merge($out, $m); } return $out; }
    if ($t instanceof Node\Name) return [$t->toCodeString()];
    if ($t instanceof Node\Identifier) return [$t->toString()];
    return null;
}

function rsText(array $members): string
{
    $seen = []; $out = [];
    foreach ($members as $m) { $k = strtolower(ltrim($m, '\\')); if (!isset($seen[$k])) { $seen[$k] = true; $out[] = $m; } }
    if (isset($seen['mixed'])) return 'mixed';
    if (isset($seen['bool'])) $out = array_values(array_filter($out, fn($m) => !in_array(strtolower($m), ['true', 'false'], true)));
    if (count($out) === 2 && isset($seen['null'])) {
        $other = array_values(array_filter($out, fn($m) => strtolower($m) !== 'null'));
        if (count($other) === 1) return '?' . $other[0];
    }
    // null last
    usort($out, fn($a, $b) => (strtolower($a) === 'null') <=> (strtolower($b) === 'null'));
    return implode('|', $out);
}

/** Read every class-like and method of source/server. */
function rsScan(string $repo): array
{
    $classes = []; $dup = []; $files = [];
    foreach (stServerFiles($repo) as $file) {
        $src = file_get_contents($file);
        try { $ast = stParser()->parse($src); } catch (Throwable $e) { continue; }
        $tokens = stParser()->getTokens();
        $rel = substr($file, strlen($repo) + 1);
        $files[$rel] = [$src, $tokens];
        $walk = function ($n) use (&$walk, &$classes, &$dup, $rel) {
            if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
            if (!$n instanceof Node) return;
            if ($n instanceof Node\Stmt\ClassLike && $n->name !== null) {
                $lc = strtolower($n->name->toString());
                if (isset($classes[$lc])) $dup[$lc] = true;
                $parents = [];
                if ($n instanceof Node\Stmt\Class_) {
                    if ($n->extends) $parents[] = strtolower($n->extends->toString());
                    foreach ($n->implements as $i) $parents[] = strtolower($i->toString());
                } elseif ($n instanceof Node\Stmt\Interface_) {
                    foreach ($n->extends as $i) $parents[] = strtolower($i->toString());
                }
                $methods = [];
                foreach ($n->getMethods() as $m) $methods[strtolower($m->name->toString())] = $m;
                $classes[$lc] ??= ['name' => $n->name->toString(), 'parents' => $parents, 'trait' => $n instanceof Node\Stmt\Trait_,
                    'methods' => $methods, 'file' => $rel];
            }
            foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
        };
        $walk($ast);
    }
    return [$classes, $dup, $files];
}

/** All own ancestors (parents and interfaces, transitively). */
function rsAncestors(array $classes, string $lc): array
{
    $out = []; $todo = $classes[$lc]['parents'] ?? [];
    while ($todo) {
        $p = array_shift($todo);
        if (isset($out[$p]) || !isset($classes[$p])) continue;
        $out[$p] = true;
        foreach ($classes[$p]['parents'] as $q) $todo[] = $q;
    }
    return array_keys($out);
}

/** True when type member $m (of a declaration in class $ctx) is covered by the members $sup (of class $supCtx). */
function rsCovers(array $classes, array $sup, string $supCtx, string $m, string $ctx): bool
{
    $norm = function (string $x, string $c) { $x = strtolower(ltrim($x, '\\')); return $x === 'self' ? $c : $x; };
    $s = array_map(fn($x) => $norm($x, $supCtx), $sup);
    $m = $norm($m, $ctx);
    if (in_array('mixed', $s, true) || in_array($m, $s, true)) return true;
    if (($m === 'true' || $m === 'false') && in_array('bool', $s, true)) return true;
    if ($m === 'static' && (in_array($ctx, $s, true))) return true;
    if (isset($classes[$m])) {
        if (in_array('object', $s, true)) return true;
        foreach (rsAncestors($classes, $m) as $a) if (in_array($a, $s, true)) return true;
    }
    return false;
}

function rsSubset(array $classes, array $sub, string $ctx, array $sup, string $supCtx): bool
{
    foreach ($sub as $m) if (!rsCovers($classes, $sup, $supCtx, $m, $ctx)) return false;
    return true;
}

[$classes, $dup, $files] = rsScan($repo);
$children = [];
foreach ($classes as $lc => $c) foreach ($c['parents'] as $p) $children[$p][] = $lc;
$descendants = function (string $lc) use ($children): array {
    $out = []; $todo = $children[$lc] ?? [];
    while ($todo) { $c = array_shift($todo); if (isset($out[$c])) continue; $out[$c] = true; foreach ($children[$c] ?? [] as $d) $todo[] = $d; }
    return array_keys($out);
};

/* T[lc][mlc][slot] = members (slot 'r' or param index), from the current tree; null = untyped */
$T = [];
foreach ($classes as $lc => $c) foreach ($c['methods'] as $mlc => $m) {
    foreach ($m->params as $i => $p) $T[$lc][$mlc][$i] = $p->type === null ? null : rsMembers($p->type);
    $T[$lc][$mlc]['r'] = $m->returnType === null ? null : rsMembers($m->returnType);
}

$edits = []; // file => [pos => [len, text]]
$log = [];

if ($widen !== null) {
    $n = 0;
    foreach (file($widen, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (!preg_match('/^(\w+)::(\w+)#(p(\d+)|r)\s+([\w,\\\\]+)/', trim($line), $mm)) { fwrite(STDERR, "skip: $line\n"); continue; }
        $lc = strtolower($mm[1]); $mlc = strtolower($mm[2]); $slot = $mm[3] === 'r' ? 'r' : (int)$mm[4];
        $kinds = array_map(fn($k) => $k === 'numstr' ? 'string' : $k, explode(',', $mm[5]));
        $targets = [$lc];
        if ($slot === 'r') { foreach (rsAncestors($classes, $lc) as $a) $targets[] = $a; }
        elseif ($mlc !== '__construct') { foreach ($descendants($lc) as $d) $targets[] = $d; }
        foreach ($targets as $t) {
            $m = $classes[$t]['methods'][$mlc] ?? null;
            $cur = $T[$t][$mlc][$slot] ?? null;
            if ($m === null || $cur === null) continue;
            $add = array_values(array_filter($kinds, fn($k) => !rsCovers($classes, $cur, $t, $k, $t)));
            if (!$add) continue;
            $node = $slot === 'r' ? $m->returnType : $m->params[$slot]->type;
            $new = rsText(array_merge($cur, $add));
            $T[$t][$mlc][$slot] = array_merge($cur, $add);
            $edits[$classes[$t]['file']][$node->getStartFilePos()] = [$node->getEndFilePos() + 1 - $node->getStartFilePos(), $new];
            $log[] = sprintf("widen %s::%s#%s %s -> %s", $classes[$t]['name'], $mm[2], $mm[3], rsText($cur), $new);
            $n++;
        }
    }
} else {
    [$oc, , ] = rsScan($old);
    /* candidates: typed in the old tree, untyped now */
    $R = []; // lc => mlc => slot => members (restored)
    $skipped = ['trait' => 0, 'dup' => 0, 'renamed' => 0, 'intersection' => 0];
    foreach ($classes as $lc => $c) {
        $o = $oc[$lc] ?? null;
        if ($o === null || $o['file'] !== $c['file']) continue;
        foreach ($c['methods'] as $mlc => $m) {
            $om = $o['methods'][$mlc] ?? null;
            if ($om === null) continue;
            $slots = [];
            foreach ($m->params as $i => $p) {
                if ($p->type !== null || !isset($om->params[$i]) || $om->params[$i]->type === null) continue;
                if ($om->params[$i]->var->name !== $p->var->name) { $skipped['renamed']++; continue; }
                $slots[$i] = rsMembers($om->params[$i]->type);
            }
            if ($m->returnType === null && $om->returnType !== null) $slots['r'] = rsMembers($om->returnType);
            foreach ($slots as $s => $mem) {
                if ($mem === null) { $skipped['intersection']++; continue; }
                if ($c['trait']) { $skipped['trait']++; continue; }
                if (isset($dup[$lc])) { $skipped['dup']++; continue; }
                $R[$lc][$mlc][$s] = $mem;
                $T[$lc][$mlc][$s] = $mem;
            }
        }
    }
    $dropped = ['param: untyped ancestor' => 0, 'return: untyped override' => 0, 'return: outside an ancestor' => 0];
    for ($round = 0, $changed = true; $changed && $round < 50; $round++) {
        $changed = false;
        foreach ($R as $lc => $ms) foreach ($ms as $mlc => $slots) foreach ($slots as $s => $mem) {
            if ($s === 'r') {
                foreach ($descendants($lc) as $d) {
                    if (!isset($classes[$d]['methods'][$mlc])) continue;
                    if ($classes[$d]['trait'] || isset($dup[$d])) continue;
                    $dt = $T[$d][$mlc]['r'];
                    if ($dt === null) { unset($R[$lc][$mlc][$s]); $T[$lc][$mlc][$s] = null; $dropped['return: untyped override']++; $changed = true; continue 2; }
                    if (!rsSubset($classes, $dt, $d, $T[$lc][$mlc]['r'], $lc)) {
                        $add = array_values(array_filter($dt, fn($k) => !rsCovers($classes, $T[$lc][$mlc]['r'], $lc, $k, $d)));
                        $add = array_map(fn($k) => strtolower($k) === 'self' ? $classes[$d]['name'] : (strtolower($k) === 'static' ? $classes[$d]['name'] : $k), $add);
                        $T[$lc][$mlc]['r'] = $R[$lc][$mlc]['r'] = array_merge($T[$lc][$mlc]['r'], $add);
                        $changed = true;
                    }
                }
                foreach (rsAncestors($classes, $lc) as $a) {
                    if (!isset($classes[$a]['methods'][$mlc]) || $T[$a][$mlc]['r'] === null) continue;
                    if (!rsSubset($classes, $T[$lc][$mlc]['r'], $lc, $T[$a][$mlc]['r'], $a)) {
                        unset($R[$lc][$mlc][$s]); $T[$lc][$mlc][$s] = null; $dropped['return: outside an ancestor']++; $changed = true; continue 2;
                    }
                }
            } else {
                if ($mlc === '__construct') continue;
                foreach (rsAncestors($classes, $lc) as $a) {
                    if (!isset($classes[$a]['methods'][$mlc])) continue;
                    $am = $classes[$a]['methods'][$mlc];
                    if ($am->isPrivate()) continue;
                    if (!array_key_exists($s, $T[$a][$mlc])) continue; // the ancestor has fewer params
                    $at = $T[$a][$mlc][$s];
                    if ($at === null) { unset($R[$lc][$mlc][$s]); $T[$lc][$mlc][$s] = null; $dropped['param: untyped ancestor']++; $changed = true; continue 2; }
                    if (!rsSubset($classes, $at, $a, $T[$lc][$mlc][$s], $lc)) {
                        $add = array_values(array_filter($at, fn($k) => !rsCovers($classes, $T[$lc][$mlc][$s], $lc, $k, $a)));
                        $add = array_map(fn($k) => strtolower($k) === 'self' ? $classes[$a]['name'] : $k, $add);
                        $T[$lc][$mlc][$s] = $R[$lc][$mlc][$s] = array_merge($T[$lc][$mlc][$s], $add);
                        $changed = true;
                    }
                }
            }
        }
    }
    $nP = 0; $nR = 0;
    foreach ($R as $lc => $ms) foreach ($ms as $mlc => $slots) foreach ($slots as $s => $mem) {
        $m = $classes[$lc]['methods'][$mlc];
        $rel = $classes[$lc]['file'];
        $text = rsText($mem);
        if ($s === 'r') {
            $at = stParamsClose($files[$rel][1], $m) + 1;
            $edits[$rel][$at] = [0, ": $text"]; $nR++;
        } else {
            $edits[$rel][$m->params[$s]->getStartFilePos()] = [0, "$text "]; $nP++;
        }
        $log[] = sprintf("%s %s::%s#%s %s", $s === 'r' ? 'return' : 'param ', $classes[$lc]['name'], $m->name, $s === 'r' ? 'r' : "p$s", $text);
    }
    fprintf(STDERR, "restored %d params, %d returns; skipped %s; dropped %s\n", $nP, $nR, json_encode($skipped), json_encode($dropped));
}

foreach ($edits as $rel => $es) {
    $src = $files[$rel][0];
    $list2 = [];
    foreach ($es as $p => [$len, $text]) $list2[] = [$p, $len, $text];
    if (!$dry) file_put_contents("$repo/$rel", stApplyEdits($src, $list2));
}
sort($log);
if ($list !== null) file_put_contents($list, implode("\n", $log) . "\n");
fprintf(STDERR, "%d edits in %d files%s\n", array_sum(array_map('count', $edits)), count($edits), $dry ? ' (dry)' : '');
