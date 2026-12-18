<?php
/* apply.php --check [--strip]: included by apply.php after it has read source/server (uses its $classes, $children,
   $files, $repo, $fev, $pev, $isTarget, $strip, $dry). See the header of apply.php. */

use PhpParser\Node;


$baseDir = __DIR__ . '/base';
if (!is_dir("$baseDir/source/server")) { fwrite(STDERR, "run tools/strict-types/base.sh first (on the host)\n"); exit(2); }


$written = []; // file => [id => [from, to, type text]]  (types the conversion wrote, all of source/server)
foreach ($files as $file => [$src, $tokens]) {
    $rel = substr($file, strlen($repo));
    if (is_file($baseDir . $rel) && file_get_contents($baseDir . $rel) === $src) continue; // unchanged: nothing written
    $ast = stParser()->parse($src);
    $own = stDeclaredTypes($ast, stParser()->getTokens()); // before stBaseTypes, which parses again
    $base = stBaseTypes($baseDir, $rel) ?? [];
    foreach ($own as $id => [$from, $to]) {
        if (!isset($base[$id])) $written[$file][$id] = [$from, $to, substr($src, $from, $to - $from)];
    }
}

/** True when the code alone proves a written return type of Class::method: the body always ends in a return, and
    every return's value is a literal, a cast, arithmetic, a comparison, `new X` or `$this` whose kind the type takes,
    or statically certain by StAssign::certainKinds (batch 23). */
function stProvenReturn(array $classes, string $class, string $method, string $type): bool
{
    $c = $classes[strtolower($class)] ?? null;
    $m = $c['methods'][strtolower($method)][0] ?? null;
    if ($m === null || $m->stmts === null) return false;
    $rets = stOwnReturns($m, $hasYield);
    if ($hasYield || !$rets || !terminates($m->stmts)) return false;
    foreach ($rets as $r) {
        if ($r->expr === null) return false;
        if ($r->expr instanceof PhpParser\Node\Expr\New_ && $r->expr->class instanceof PhpParser\Node\Name) $kinds = [$r->expr->class->toString()];
        elseif ($r->expr instanceof PhpParser\Node\Expr\Variable && $r->expr->name === 'this') $kinds = [$c['name']];
        else $kinds = exprKinds($r->expr);
        if (!$kinds && isset($GLOBALS['static'])) $kinds = array_keys($GLOBALS['static']->certainKinds($r->expr, [strtolower($class), $m]) ?? []); // batch 23 inference
        if (!$kinds) return false;
        foreach ($kinds as $k) if (!stAccepts($classes, $type, $k)) return false;
    }
    return true;
}

$unev = $unevidenced ?? false;
$unevLines = []; $proven = []; $unevByFile = [];
$bad = [];        // "lc::mlc" or "lc::$prop" => true
$lines = []; $judged = 0; $noEv = 0; $staticLines = []; $staticCount = ['props' => 0, 'returns' => 0, 'params' => 0];
foreach ($written as $file => $ids) {
    if (!$isTarget($file)) continue;
    foreach ($ids as $id => [, , $type]) {
        if (preg_match('/^(.*)::\$(\w+)$/', $id, $mm)) {
            $kinds = $pev[$id] ?? null; $what = "prop   $id";
            $fam = strtolower($mm[1]) . '::$' . $mm[2];
        } else {
            preg_match('/^(.*?)::(\w+)#(p(\d+)|r)$/', $id, $mm);
            $ev = $fev["$mm[1]::$mm[2]"] ?? null;
            if (!empty($classes[strtolower($mm[1])]['iface'])) { // an own interface: the evidence of its family's class declarations
                $ev = null;
                foreach (ifaceFamily($classes, $children, strtolower($mm[1]), strtolower($mm[2])) as $c) {
                    if ($classes[$c]['iface'] || !isset($classes[$c]['methods'][strtolower($mm[2])])) continue;
                    $e = $fev[$classes[$c]['methods'][strtolower($mm[2])][1]] ?? null;
                    if ($e === null) continue;
                    $ev ??= ['params' => [], 'return' => []];
                    foreach ($e['params'] as $pi => $ks) foreach ($ks as $k => $n) $ev['params'][$pi][$k] = ($ev['params'][$pi][$k] ?? 0) + $n;
                    foreach ($e['return'] as $k => $n) $ev['return'][$k] = ($ev['return'][$k] ?? 0) + $n;
                }
            }
            $kinds = $ev === null ? null : ($mm[3] === 'r' ? $ev['return'] : ($ev['params'][(int)$mm[4]] ?? null));
            if ($ev !== null && $mm[3] === 'r' && trim(ltrim(trim($type), ':')) === 'void') $kinds = $ev['return'] ?: null;
            $what = ($mm[3] === 'r' ? 'return ' : 'param  ') . $id;
            $fam = strtolower($mm[1]) . '::' . strtolower($mm[2]);
        }
        $bareT = trim(ltrim(trim($type), ':'));
        $sp = str_contains($id, '::$') ? $static->propProblems(strtolower($mm[1]), $mm[2], $bareT)
            : ($bareT === 'void' ? [] : $static->sureProblems($id, $bareT));
        if ($sp) {
            $staticLines[] = sprintf("%-70s %-28s static: %s%s", $what, $bareT, implode('; ', array_slice($sp, 0, 3)), count($sp) > 3 ? ' (+' . (count($sp) - 3) . ')' : '');
            $staticCount[str_contains($id, '::$') ? 'props' : ($mm[3] === 'r' ? 'returns' : 'params')]++;
            $bad[$fam] = true;
        }
        if (!$kinds) {
            $noEv++;
            $bare = trim(ltrim(trim($type), ':'));
            if ($unev && $bare !== 'void') {
                $proof = $mm[3] === 'r' && !str_contains($id, '::$') ? stProvenReturn($classes, $mm[1], $mm[2], $type) : false;
                if ($proof) { $proven[] = sprintf("%-70s %-28s proven by code", "return $id", $bare); }
                else { $unevLines[] = sprintf("%-70s %s", $what, $bare); $bad[$fam] = true; $unevByFile[substr($file, strlen($repo) + 1)] = ($unevByFile[substr($file, strlen($repo) + 1)] ?? 0) + 1; }
            }
            continue;
        }
        $judged++;
        $wrong = array_values(array_filter(array_keys($kinds), fn($k) => !stAccepts($classes, $type, $k)));
        if (!$wrong && ($wide ?? false) && !str_ends_with($id, '#r')) { // int|string with no string seen any more: narrow it (not
            // returns: a return type is the union over the overrides, which this per-declaration test does not see)
            $members = array_map('strtolower', explode('|', ltrim(trim(ltrim(trim($type), ':')), '?')));
            if (in_array('int', $members, true) && in_array('string', $members, true)
                && !isset($kinds['string']) && !isset($kinds['numstr'])) {
                $lines[] = sprintf("%-70s %-28s wide, seen %s", $what, trim(ltrim(trim($type), ':')), implode(',', array_keys($kinds)));
                $bad[$fam] = true;
                continue;
            }
        }
        if (!$wrong) continue;
        $lines[] = sprintf("%-70s %-28s seen %s", $what, trim(ltrim(trim($type), ':')), implode(',', array_keys($kinds)));
        $bad[$fam] = true;
    }
}
sort($lines);
echo implode("\n", $lines), ($lines ? "\n" : '');
if ($unev) {
    sort($unevLines); sort($proven);
    echo "-- non-void types without evidence (removed with --strip, with their method's or property's family):\n";
    echo implode("\n", $unevLines), ($unevLines ? "\n" : '');
    echo "-- non-void types without evidence that the code proves (kept unless their family is stripped):\n";
    echo implode("\n", $proven), ($proven ? "\n" : '');
    ksort($unevByFile);
    echo "-- by file:\n";
    foreach ($unevByFile as $f => $n) echo "  $n  $f\n";
    printf("%d non-void types without evidence, %d of them proven by code\n", count($unevLines) + count($proven), count($proven));
}
printf("%d conversion-written types in the targets checked against evidence, %d contradicted, %d without evidence\n",
    $judged, count($lines), $noEv);
sort($staticLines);
echo "-- against the static assignment rule (assign.php):\n", implode("\n", $staticLines), ($staticLines ? "\n" : '');
printf("static rule: %d properties, %d returns, %d params wrong\n", $staticCount['props'], $staticCount['returns'], $staticCount['params']);
if (!$strip || !$bad) return;

/* strip: the contradicted members over their whole hierarchy */
$famIds = []; // file => [id => true]
foreach (array_keys($bad) as $fam) {
    $isProp = str_contains($fam, '::$');
    [$lc, $member] = $isProp ? explode('::$', $fam) : explode('::', $fam);
    if (!isset($classes[$lc])) continue;
    $anc = ancestors($classes, $lc);
    $root = $anc ? end($anc) : $lc;
    $tree = $isProp ? [] : ifaceFamily($classes, $children, $lc, $member); // joined through an own interface: all of it
    foreach ($tree ?: array_merge([$root], descendants($children, $root)) as $c) {
        $name = $classes[$c]['name'];
        foreach ($written[$classes[$c]['file']] ?? [] as $id => $r) {
            $hit = $isProp ? $id === "$name::\$$member"
                           : preg_match('/^' . preg_quote($name, '/') . '::(\w+)#/', $id, $m2) && strtolower($m2[1]) === $member;
            if ($hit) $famIds[$classes[$c]['file']][$id] = $r;
        }
    }
}
$n = 0;
foreach ($famIds as $file => $ids) {
    $src = $files[$file][0];
    $edits = [];
    foreach ($ids as $id => [$from, $to]) {
        if (!str_ends_with($id, '#r')) while ($to < strlen($src) && $src[$to] === ' ') $to++; // a return type: keep the space before `{`
        $edits[] = [$from, $to - $from, ''];
        $n++;
    }
    if (!$dry) file_put_contents($file, stApplyEdits($src, $edits));
}
printf("stripped %d types in %d files%s\n", $n, count($famIds), $dry ? ' (dry run)' : '');
