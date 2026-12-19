<?php
/**
 * Line coverage report: smoke games vs the snapshot suites (see tools/coverage/README.md).
 *
 *   php tools/coverage/report.php <covdir> <smoke results dir> [out dir=tools/coverage/out]
 *
 * <covdir>/smoke/*.cov   one PCOV dump per smoke game (FV_COV_DIR, prepend.php)
 * <covdir>/suite-*.cov   one merged dump per snapshot suite (FV_COV_FILE)
 * <smoke results dir>    smoke.php's <n>.json, with 'fleet' (recorded when FV_COV_DIR is set)
 * Writes <out>/coverage.json and tools/coverage/COVERAGE.md. A line ran if any dump says 1. Needs the lab database
 * (fire orders of the smoke games). Run in the lab's PHP container with PCOV off.
 */
require_once __DIR__ . '/../../tests/server/snapshot/bootstrap.php';
ini_set('memory_limit', '-1');

[$covdir, $resdir] = [$argv[1] ?? '/tmp/fvcov', $argv[2] ?? '/tmp/fvcovsmoke'];
$outdir = $argv[3] ?? __DIR__ . '/out';
if (!is_dir($outdir)) mkdir($outdir, 0777, true);
$SRC = '/usr/src/current/source/server/';

/* ---- 1. dumps ---- */
function covMerge(array &$acc, array $cov)
{
    foreach ($cov as $f => $lines) {
        if (!isset($acc[$f])) { $acc[$f] = $lines; continue; }
        $a = &$acc[$f];
        foreach ($lines as $l => $v) if ($v > 0 || !isset($a[$l])) $a[$l] = $v;
        unset($a);
    }
}
$smoke = []; $smokeSeconds = [];
foreach (glob("$covdir/smoke/*.cov") as $f) {
    $d = unserialize(file_get_contents($f));
    $argvOf = $d['meta']['argv'] ?? [];
    if (($argvOf[1] ?? '') !== 'game') continue;
    $smokeSeconds[(int)$argvOf[2]] = $d['meta']['seconds'];
    covMerge($smoke, $d['lines']);
}
$suites = [];
foreach (glob("$covdir/suite-*.cov") as $f) {
    $name = substr(basename($f, '.cov'), 6);
    $suites[$name] = unserialize(file_get_contents($f));
}
$suiteAll = [];
foreach ($suites as $s) covMerge($suiteAll, $s);
$union = $smoke;
covMerge($union, $suiteAll);

function covCount(array $cov, ?array $files = null)
{
    $hit = 0; $all = 0;
    foreach ($cov as $f => $lines) {
        if ($files !== null && !isset($files[$f])) continue;
        foreach ($lines as $v) { $all++; if ($v > 0) $hit++; }
    }
    return [$hit, $all];
}
/* hit lines of $set over the executable lines of $union (a file one set never loaded counts as all missed) */
function covHits(array $set, array $union, ?callable $fileFilter = null)
{
    $hit = 0; $all = 0;
    foreach ($union as $f => $lines) {
        if ($fileFilter && !$fileFilter($f)) continue;
        $all += count($lines);
        if (!isset($set[$f])) continue;
        foreach ($set[$f] as $v) if ($v > 0) $hit++;
    }
    return [$hit, $all];
}
$pct = fn($a) => $a[1] ? round(100 * $a[0] / $a[1], 1) : 0.0;

//files under source/server that no process loaded (their executable lines are unknown: count them as raw lines)
$allFiles = [];
foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($SRC, FilesystemIterator::SKIP_DOTS)) as $fi) {
    if (substr($fi->getFilename(), -4) === '.php') $allFiles[$fi->getPathname()] = true;
}
$neverLoaded = array_diff_key($allFiles, $union);
$neverLoadedLines = 0;
foreach ($neverLoaded as $f => $_) $neverLoadedLines += count(file($f));

/* ---- 2. classes and methods (reflection) ---- */
function covClassesIn($file)
{
    $out = []; $ns = '';
    $t = token_get_all(file_get_contents($file));
    for ($i = 0; $i < count($t); $i++) {
        if (!is_array($t[$i])) continue;
        if (in_array($t[$i][0], [T_CLASS, T_TRAIT], true)) {
            if ($i > 0 && is_array($t[$i - 1]) && $t[$i - 1][0] === T_DOUBLE_COLON) continue; // Foo::class
            for ($j = $i + 1; $j < count($t); $j++) {
                if (is_array($t[$j]) && $t[$j][0] === T_STRING) { $out[] = $t[$j][1]; break; }
                if (!is_array($t[$j]) && $t[$j] === '(') break; //anonymous class
            }
        }
    }
    return $out;
}
$methodRan = function (array $cov, $file, $start, $end) {
    if (!isset($cov[$file])) return [false, null];
    $exec = 0; $hit = false;
    foreach ($cov[$file] as $l => $v) {
        if ($l < $start || $l > $end) continue;
        $exec++;
        if ($v > 0) $hit = true;
    }
    return [$hit, $exec];
};
$classes = []; // class => [file, start, end, parent, methods => [name => [start, end, exec, smoke, suites]]]
foreach ($union as $file => $_) {
    foreach (covClassesIn($file) as $cls) {
        try {
            if (!class_exists($cls) && !trait_exists($cls)) continue;
            $rc = new ReflectionClass($cls);
        } catch (Throwable $e) { continue; }
        if ($rc->getFileName() !== $file) continue;
        $methods = [];
        foreach ($rc->getMethods() as $m) {
            if ($m->getDeclaringClass()->getName() !== $rc->getName() || $m->getFileName() !== $file) continue;
            [$s, $e] = [$m->getStartLine(), $m->getEndLine()];
            [$hs, $exec] = $methodRan($union, $file, $s, $e);
            $methods[$m->getName()] = ['lines' => [$s, $e], 'exec' => $exec ?? 0,
                'smoke' => $methodRan($smoke, $file, $s, $e)[0], 'suites' => $methodRan($suiteAll, $file, $s, $e)[0], 'union' => $hs];
        }
        $lines = ['smoke' => [0, 0], 'suites' => [0, 0], 'union' => [0, 0]];
        foreach ($union[$file] as $l => $v) {
            if ($l < $rc->getStartLine() || $l > $rc->getEndLine()) continue;
            foreach (['smoke' => $smoke, 'suites' => $suiteAll, 'union' => $union] as $k => $set) {
                $lines[$k][1]++;
                if (($set[$file][$l] ?? -1) > 0) $lines[$k][0]++;
            }
        }
        $classes[$rc->getName()] = ['file' => substr($file, strlen($SRC)), 'parent' => $rc->getParentClass() ? $rc->getParentClass()->getName() : null,
            'lines' => $lines, 'methods' => $methods];
    }
}

/* Method kinds. passive: built or shown, never played (constructor, the JSON / data window, values the constructor sets);
   housekeeping: called for every system of every ship each turn whatever the player does. Everything else is active. */
const COV_PASSIVE = ['__construct', 'stripForJson', 'setSystemDataWindow', 'setMinDamage', 'setMaxDamage', 'getSpecialAbilityValue',
    'setSpecialAbilityValue', 'populate', 'getStartLoading', 'getDefensiveType', 'setSystemData', 'getSystemData'];
const COV_HOUSEKEEPING = ['beforeTurn', 'onConstructed', 'generateIndividualNotes', 'onIndividualNotesLoaded', 'criticalPhaseEffects',
    'onAdvancingGamedata', 'setInitialSystemData', 'onFiringPhaseEnd', 'isDetectedBy', 'effectCriticals', 'setLoading', 'getLoadingTime',
    'getTurnsloaded', 'setTimes', 'firedOnTurn', 'getLoading'];
/* a getter (get/is/has/can...) is weak evidence of use: rendering and the deciders' scans call them on everything */
/* damage hooks: run when the system is hit or crit, whatever its owner does */
const COV_DAMAGE = ['testCritical', 'addCritical', 'onDamagedSystem', 'beforeDamagedSystem', 'ammoExplosion', 'setCriticals', 'damageOneSheet'];
const COV_STRONG_GETTERS = ['getDamage', 'calculateHitBase', 'getCalledShotMod', 'getHitChanceMod', 'getInterceptRating', 'getDamageMod'];
function covKind($m)
{
    if (in_array($m, COV_PASSIVE, true)) return 'passive';
    if (in_array($m, COV_HOUSEKEEPING, true)) return 'housekeeping';
    if (in_array($m, COV_DAMAGE, true)) return 'damage';
    if (in_array($m, COV_STRONG_GETTERS, true)) return 'active';
    if (preg_match('/^(get|is|has|can|calculate|check|show)[A-Z]/', $m)) return 'getter';
    return 'active';
}

/* ---- 3. fleets of the smoke games, fire orders ---- */
$fielded = []; // system class => [games => [n=>1], factions => [f=>n], ships => [cls=>1]]
$shipFielded = [];
$games = [];
$gameOfId = [];
$fleetOf = []; // gameid => ships (from the DB, ids)
foreach (glob("$resdir/*.json") as $f) {
    $r = json_decode(file_get_contents($f), true);
    if (!$r || empty($r['fleet'])) continue;
    $n = (int)$r['n'];
    $games[$n] = ['factions' => $r['factions'], 'turn' => $r['turnReached'], 'status' => $r['status'], 'gameid' => $r['gameid'] ?? null,
        'seconds' => $r['seconds'] ?? null, 'cpuSeat' => $r['cpuSeat'], 'units' => count($r['fleet']), 'errors' => count($r['errors'])];
    if (isset($r['gameid'])) $gameOfId[(int)$r['gameid']] = $n;
    foreach ($r['fleet'] as $ship) {
        $shipFielded[$ship['phpclass']][$n] = 1;
        foreach (array_unique($ship['systems']) as $sc) {
            $fielded[$sc]['games'][$n] = 1;
            $fielded[$sc]['factions'][$ship['faction']] = 1;
            $fielded[$sc]['ships'][$ship['phpclass']] = 1;
        }
    }
}
//fire orders per weapon class, from the lab database (the smoke games are left there)
$engaged = []; // system class => [n => 1] games where its ship fired some weapon
$ew = []; // system class => [EW type => entries of the ships carrying it]
$fired = []; // weapon class => [orders, games => [n=>1], types => [type => n]]
try {
    $real = snapshotRealConnection();
    $db = snapshotDBManager($real);
    foreach ($gameOfId as $gid => $n) {
        $sysClass = [];
        $gd = $db->getTacGamedata(3, $gid);
        foreach ($gd->ships as $ship) {
            foreach ($ship->systems as $s) {
                $sysClass[$ship->id][$s->id] = get_class($s);
                if (!empty($s->systems)) foreach ($s->systems as $sub) $sysClass[$ship->id][$sub->id] = get_class($sub);
            }
        }
        unset($gd);
        $res = $real->query("SELECT shooterid, weaponid, type, count(*) c FROM tac_fireorder WHERE gameid = $gid GROUP BY shooterid, weaponid, type");
        while ($row = $res->fetch_assoc()) {
            $cls = $sysClass[$row["shooterid"]][$row["weaponid"]] ?? "(ship {$row["shooterid"]} #{$row['weaponid']})";
            $fired[$cls]['orders'] = ($fired[$cls]['orders'] ?? 0) + (int)$row['c'];
            $fired[$cls]['games'][$n] = 1;
            $fired[$cls]['types'][$row['type']] = ($fired[$cls]['types'][$row['type']] ?? 0) + (int)$row['c'];
        }
        //games in which the ship carrying a class fired something (a weapon its ship never got to use any gun with proves little)
        $res = $real->query("SELECT DISTINCT shooterid FROM tac_fireorder WHERE gameid = $gid AND type <> 'intercept'");
        while ($row = $res->fetch_assoc()) {
            foreach (array_unique($sysClass[$row['shooterid']] ?? []) as $cls) $engaged[$cls][$n] = 1;
        }
        //EW by type per ship, credited to every system class the ship carries (ELINT EW is played through EW, not ElintScanner's methods)
        $res = $real->query("SELECT shipid, type, count(*) c FROM tac_ew WHERE gameid = $gid GROUP BY shipid, type");
        while ($row = $res->fetch_assoc()) {
            foreach (array_unique($sysClass[$row['shipid']] ?? []) as $cls) $ew[$cls][$row['type']] = ($ew[$cls][$row['type']] ?? 0) + (int)$row['c'];
        }
    }
} catch (Throwable $e) {
    fwrite(STDERR, 'fire orders: ' . $e->getMessage() . "\n");
}

/* ---- 4. fielded but never used ---- */
const COV_GENERIC = ['ShipSystem', 'Weapon', 'Fighter', 'SuperHeavyFighter', 'BaseShip', 'BaseShipNoAft', 'HeavyCombatVessel',
    'MediumShip', 'LCV', 'OSAT', 'StarBase', 'SmallStarBaseFourSections', 'FighterFlight'];
//every ship has them; their code runs through ShipSystem (damage) whatever the deciders do
const COV_INFRA = ['Structure'];
const COV_EW_SYSTEMS = ['ElintScanner' => ['SOEW', 'SDEW', 'DIST', 'BDEW']];
$verdicts = [];
foreach ($fielded as $sc => $info) {
    //the code of the class: its own methods, else (a data-only subclass) the nearest ancestor below the generic bases that has some
    $owner = $sc; $via = null;
    while ($owner !== null && isset($classes[$owner])) {
        $own = array_filter(array_keys($classes[$owner]['methods']), fn($m) => covKind($m) !== 'passive');
        if ($own) break;
        $owner = $classes[$owner]['parent'];
        if ($owner === null || in_array($owner, COV_GENERIC, true)) { $owner = null; break; }
        $via = $owner;
    }
    $isWeapon = is_subclass_of($sc, 'Weapon');
    $firedInfo = $fired[$sc] ?? null;
    $v = ['class' => $sc, 'weapon' => $isWeapon, 'games' => count($info['games']), 'factions' => array_keys($info['factions']),
        'ships' => array_slice(array_keys($info['ships']), 0, 4), 'via' => $owner !== $sc ? $owner : null,
        'fireOrders' => $firedInfo['orders'] ?? 0, 'firedGames' => count($firedInfo['games'] ?? []), 'fireTypes' => $firedInfo['types'] ?? []];
    $v['ew'] = $ew[$sc] ?? [];
    $v['shipFiredGames'] = count($engaged[$sc] ?? []);
    if (in_array($sc, COV_INFRA, true)) { $v['verdict'] = 'infrastructure'; $verdicts[$sc] = $v; continue; }
    if ($owner === null || !isset($classes[$owner])) {
        $v['verdict'] = $isWeapon ? ($v['fireOrders'] > 0 ? 'used (fired; own methods not hit)' : 'never used (never fired)') : 'no own code';
        $verdicts[$sc] = $v; continue;
    }
    $ran = ['active' => [], 'getter' => [], 'housekeeping' => [], 'damage' => []]; $not = []; $notPlay = 0;
    foreach ($classes[$owner]['methods'] as $m => $mi) {
        $k = covKind($m);
        if ($k === 'passive') continue;
        if ($mi['smoke']) $ran[$k][] = $m; else { $not[] = $m; if ($k === 'active') $notPlay++; }
    }
    $v['ranActive'] = $ran['active']; $v['ranGetters'] = $ran['getter']; $v['ranHousekeeping'] = $ran['housekeeping']; $v['neverRan'] = $not;
    $v['suitesRan'] = array_keys(array_filter($classes[$owner]['methods'], fn($mi, $m) => covKind($m) !== 'passive' && !$mi['smoke'] && $mi['suites'], ARRAY_FILTER_USE_BOTH));
    if ($ran['active']) $v['verdict'] = $not ? 'used (partly)' : 'used';
    else if ($notPlay === 0 && !$isWeapon) $v['verdict'] = 'nothing to play (own code: damage hooks / getters only)';
    else if ($ran['getter'] || $ran['housekeeping']) $v['verdict'] = 'never used (only ' . ($ran['getter'] ? 'getters' : '') . ($ran['getter'] && $ran['housekeeping'] ? ' / ' : '') . ($ran['housekeeping'] ? 'housekeeping' : '') . ' ran)';
    else $v['verdict'] = 'never used';
    //a weapon is judged by its fire orders (the deciders call calculateHitBase / getDamage estimates on weapons they never fire)
    if ($isWeapon) $v['verdict'] = $v['fireOrders'] > 0 ? ($ran['active'] ? $v['verdict'] : 'used (fired; own methods not hit)') : 'never used (never fired' . ($ran['active'] ? '; ' . implode(' ', $ran['active']) . ' ran' : '') . ')';
    //systems played through EW orders: used when their ships allotted that kind of EW
    if (isset(COV_EW_SYSTEMS[$sc]) && strpos($v['verdict'], 'never') === 0) {
        $kinds = array_intersect(array_keys($v['ew']), COV_EW_SYSTEMS[$sc]);
        if ($kinds) $v['verdict'] = 'used (EW ' . implode(' ', $kinds) . '; own methods not hit)';
    }
    $verdicts[$sc] = $v;
}
ksort($verdicts);

/* ---- 5. biggest never-hit methods in fielded classes (own and code-owner classes) ---- */
$gapClasses = [];
foreach ($verdicts as $sc => $v) { $gapClasses[$sc] = $v['games']; if ($v['via']) $gapClasses[$v['via']] = max($gapClasses[$v['via']] ?? 0, $v['games']); }
foreach ($shipFielded as $sc => $g) $gapClasses[$sc] = count($g);
//the ancestors of fielded classes carry their shared code (Weapon::fire, ShipSystem ...): count them too
foreach (array_keys($gapClasses) as $sc) {
    $p = $classes[$sc]['parent'] ?? null;
    while ($p !== null && isset($classes[$p])) { $gapClasses[$p] = max($gapClasses[$p] ?? 0, $gapClasses[$sc]); $p = $classes[$p]['parent']; }
}
$gaps = [];
foreach ($gapClasses as $cls => $g) {
    if (!isset($classes[$cls])) continue;
    foreach ($classes[$cls]['methods'] as $m => $mi) {
        if ($mi['smoke'] || covKind($m) === 'passive' || $mi['exec'] < 1) continue;
        $gaps[] = ['method' => "$cls::$m", 'file' => $classes[$cls]['file'] . ':' . $mi['lines'][0], 'lines' => $mi['exec'], 'fieldedGames' => $g, 'suites' => $mi['suites']];
    }
}
usort($gaps, fn($a, $b) => $b['lines'] <=> $a['lines']);

/* ---- 6. output ---- */
$totals = ['smoke' => covHits($smoke, $union), 'suites' => covHits($suiteAll, $union), 'union' => covHits($union, $union)];
foreach ($suites as $name => $s) $totals["suite $name"] = covHits($s, $union);
$isModel = fn($f) => strpos($f, $SRC . 'model/') === 0;
$modelTotals = ['smoke' => covHits($smoke, $union, $isModel), 'suites' => covHits($suiteAll, $union, $isModel), 'union' => covHits($union, $union, $isModel)];
$noShips = fn($f) => strpos($f, $SRC . 'model/ships/') !== 0;
$codeTotals = ['smoke' => covHits($smoke, $union, $noShips), 'suites' => covHits($suiteAll, $union, $noShips), 'union' => covHits($union, $union, $noShips)];
$byDir = [];
foreach ($union as $f => $lines) {
    $rel = substr($f, strlen($SRC));
    $dir = preg_match('#^model/ships/#', $rel) ? 'model/ships' : dirname($rel);
    foreach ($lines as $l => $v) {
        $byDir[$dir]['all'] = ($byDir[$dir]['all'] ?? 0) + 1;
        if (($smoke[$f][$l] ?? -1) > 0) $byDir[$dir]['smoke'] = ($byDir[$dir]['smoke'] ?? 0) + 1;
        if (($suiteAll[$f][$l] ?? -1) > 0) $byDir[$dir]['suites'] = ($byDir[$dir]['suites'] ?? 0) + 1;
        if ($v > 0) $byDir[$dir]['union'] = ($byDir[$dir]['union'] ?? 0) + 1;
    }
}
ksort($byDir);
$perFile = [];
foreach ($union as $f => $lines) {
    $perFile[substr($f, strlen($SRC))] = ['exec' => count($lines), 'smoke' => covHits(array_intersect_key($smoke, [$f => 1]), [$f => $lines])[0],
        'suites' => covHits(array_intersect_key($suiteAll, [$f => 1]), [$f => $lines])[0], 'union' => covHits([$f => $lines], [$f => $lines])[0]];
}
$perClass = [];
foreach ($classes as $c => $ci) $perClass[$c] = ['file' => $ci['file'], 'exec' => $ci['lines']['union'][1], 'smoke' => $ci['lines']['smoke'][0],
    'suites' => $ci['lines']['suites'][0], 'union' => $ci['lines']['union'][0]];

$json = ['totals' => $totals, 'modelTotals' => $modelTotals, 'codeTotals' => $codeTotals, 'neverLoadedFiles' => count($neverLoaded), 'neverLoadedRawLines' => $neverLoadedLines,
    'games' => $games, 'smokeSeconds' => $smokeSeconds, 'byDir' => $byDir, 'perFile' => $perFile, 'perClass' => $perClass,
    'fielded' => $verdicts, 'gaps' => $gaps, 'fired' => $fired];
file_put_contents("$outdir/coverage.json", json_encode($json, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

/* COVERAGE.md */
$md = [];
$md[] = '# Line coverage: smoke games vs snapshot suites';
$md[] = '';
$md[] = 'Generated by `tools/coverage/report.php` (how to run: tools/coverage/README.md). Lab instance, PCOV, source/server only.';
$md[] = sprintf('Smoke: %d games (%s). Suites: %s (touch left out: it calls everything on purpose).', count($games),
    $games ? 'n ' . min(array_keys($games)) . '-' . max(array_keys($games)) : '-', implode(', ', array_keys($suites)));
$md[] = '';
$md[] = '## Totals';
$md[] = '';
$md[] = 'Executable lines of every source/server file some process loaded (a file one side never loaded counts as missed there).';
$md[] = sprintf('%d more files (%d raw lines, mostly ship classes nobody built) were loaded by no process.', count($neverLoaded), $neverLoadedLines);
$md[] = '';
$md[] = 'model/ships/ (ship constructors: 70% of the lines, which classes.php and gamedata.php build all of) swamps the totals: the last column leaves it out.';
$md[] = '';
$md[] = '| set | lines hit | of | % | model/ only % | without model/ships: hit | of | % |';
$md[] = '|---|---:|---:|---:|---:|---:|---:|---:|';
foreach ($totals as $k => $t) $md[] = sprintf('| %s | %d | %d | %.1f | %s | %s |', $k, $t[0], $t[1], $pct($t), isset($modelTotals[$k]) ? sprintf('%.1f', $pct($modelTotals[$k])) : '',
    isset($codeTotals[$k]) ? sprintf('%d | %d | %.1f', $codeTotals[$k][0], $codeTotals[$k][1], $pct($codeTotals[$k])) : ' | |');
$md[] = '';
$md[] = '### By directory';
$md[] = '';
$md[] = '| dir | exec lines | smoke % | suites % | union % |';
$md[] = '|---|---:|---:|---:|---:|';
foreach ($byDir as $d => $b) $md[] = sprintf('| %s | %d | %.1f | %.1f | %.1f |', $d, $b['all'], 100 * ($b['smoke'] ?? 0) / $b['all'], 100 * ($b['suites'] ?? 0) / $b['all'], 100 * ($b['union'] ?? 0) / $b['all']);
$md[] = '';
$md[] = '### Biggest files: lines only the suites hit, and lines nobody hit';
$md[] = '';
$md[] = '| file | exec | smoke % | suites % | union % | missed |';
$md[] = '|---|---:|---:|---:|---:|---:|';
$pf = $perFile;
uasort($pf, fn($a, $b) => ($b['exec'] - $b['smoke']) <=> ($a['exec'] - $a['smoke']));
foreach (array_slice($pf, 0, 30, true) as $f => $p) $md[] = sprintf('| %s | %d | %.0f | %.0f | %.0f | %d |', $f, $p['exec'], 100 * $p['smoke'] / $p['exec'], 100 * $p['suites'] / $p['exec'], 100 * $p['union'] / $p['exec'], $p['exec'] - $p['union']);

$never = array_filter($verdicts, fn($v) => strpos($v['verdict'], 'never') === 0);
$used = array_filter($verdicts, fn($v) => strpos($v['verdict'], 'used') === 0);
$noCode = array_filter($verdicts, fn($v) => in_array($v['verdict'], ['no own code', 'infrastructure'], true) || strpos($v['verdict'], 'nothing to play') === 0);
$md[] = '';
$md[] = '## Fielded but never used';
$md[] = '';
$md[] = sprintf('%d system classes appeared in the smoke fleets: %d used, %d **never used**, %d with nothing the CPU plays (no own code below the generic bases, or only damage hooks (%s) and getters: they run when the system is hit, not when it is used; listed in coverage.json).',
    count($verdicts), count($used), count($never), count($noCode), implode(', ', COV_DAMAGE));
$md[] = '';
$md[] = 'A class counts as used when one of its own non-passive methods ran in a smoke game (a data-only subclass is judged by the nearest';
$md[] = 'ancestor that has code, "via"). Passive: ' . implode(', ', COV_PASSIVE) . '. "Only getters / housekeeping ran" is still never used:';
$md[] = 'getters (get/is/has/can/calculate/check...) are called by the JSON and the deciders\' scans, housekeeping (' . implode(', ', array_slice(COV_HOUSEKEEPING, 0, 6)) . ' ...) every turn.';
$md[] = 'An ElintScanner is used when its ship allotted ELINT EW (SOEW, SDEW, DIST, BDEW: tac_ew). A weapon is judged by its fire orders in the smoke games (lab database): none means never used, even when the deciders called its calculateHitBase / getDamage to weigh it. Structure is left out (infrastructure).';
$md[] = '"suites" lists the never-run methods the snapshot suites do reach.';
$md[] = '';
$byFaction = [];
foreach ($never as $sc => $v) foreach ($v['factions'] as $f) $byFaction[$f][] = $sc;
uasort($byFaction, fn($a, $b) => count($b) <=> count($a));
$md[] = '### By faction (a class carried by several factions is listed under each)';
$md[] = '';
foreach ($byFaction as $f => $list) {
    $md[] = sprintf('- **%s** (%d): %s', $f, count($list), implode(', ', array_map(fn($c) => $c . ' (' . $verdicts[$c]['games'] . ')', $list)));
}
$md[] = '';
$md[] = '### Never used, by number of games fielded';
$md[] = '';
$md[] = '"ship fired" = games in which the ship carrying it fired some other weapon: for a weapon, 0 there means its ship never engaged (weak evidence), more means the CPU skipped it.';
$md[] = '';
$md[] = '| class | games | ship fired | weapon | verdict | own methods never run | suites reach | via | factions |';
$md[] = '|---|---:|---:|---|---|---|---|---|---|';
uasort($never, fn($a, $b) => [$b['shipFiredGames'], $b['games']] <=> [$a['shipFiredGames'], $a['games']]);
foreach ($never as $sc => $v) $md[] = sprintf('| %s | %d | %d | %s | %s | %s | %s | %s | %s |', $sc, $v['games'], $v['shipFiredGames'], $v['weapon'] ? 'yes' : '', $v['verdict'],
    implode(' ', array_slice($v['neverRan'], 0, 8)) . (count($v['neverRan']) > 8 ? ' ...' : ''), implode(' ', array_slice($v['suitesRan'], 0, 6)), $v['via'] ?? '', implode(', ', $v['factions']));
$md[] = '';
$md[] = '## Systems the CPU uses';
$md[] = '';
$md[] = '| class | games | fire orders | active methods that ran | never ran |';
$md[] = '|---|---:|---:|---|---|';
uasort($used, fn($a, $b) => $b['games'] <=> $a['games']);
foreach ($used as $sc => $v) $md[] = sprintf('| %s | %d | %d | %s | %s |', $sc . ($v['via'] ? " (via {$v['via']})" : ''), $v['games'], $v['fireOrders'],
    implode(' ', array_slice($v['ranActive'], 0, 6)), implode(' ', array_slice($v['neverRan'], 0, 6)) . (count($v['neverRan']) > 6 ? ' ...' : ''));
$md[] = '';
$md[] = '## Top 30 never-hit methods in fielded classes (and their ancestors)';
$md[] = '';
$md[] = '| method | exec lines | fielded in games | suites hit it | at |';
$md[] = '|---|---:|---:|---|---|';
foreach (array_slice($gaps, 0, 30) as $g) $md[] = sprintf('| %s | %d | %d | %s | %s |', $g['method'], $g['lines'], $g['fieldedGames'], $g['suites'] ? 'yes' : 'no', $g['file']);
$md[] = '';
$secs = array_filter(array_column($games, 'seconds'));
$md[] = '## Smoke games';
$md[] = '';
$md[] = sprintf('%d games, %.0f s per game on average with coverage (smoke.php\'s own clock).', count($games), $secs ? array_sum($secs) / count($secs) : 0);
//PCOV overhead: the same game numbers played without coverage (FV_COV_BASELINE, default /tmp/fvnocov: smoke.sh without FV_COV)
$base = [];
foreach (glob((getenv('FV_COV_BASELINE') ?: '/tmp/fvnocov') . '/*.json') as $f) {
    $r = json_decode(file_get_contents($f), true);
    if ($r && isset($r['seconds'], $games[(int)$r['n']]['seconds'])) $base[(int)$r['n']] = [$games[(int)$r['n']]['seconds'], $r['seconds'], $games[(int)$r['n']]['turn'], $r['turnReached']];
}
if ($base) {
    ksort($base);
    $md[] = '';
    $md[] = 'PCOV overhead, the same games without coverage (same n; the games are deterministic per n but timing also depends on the other jobs):';
    $md[] = '';
    $md[] = '| n | with PCOV s | without s | ratio | turns with / without |';
    $md[] = '|---:|---:|---:|---:|---|';
    foreach ($base as $n => [$w, $wo, $tw, $two]) $md[] = sprintf('| %d | %.1f | %.1f | %.2f | %s / %s |', $n, $w, $wo, $wo > 0 ? $w / $wo : 0, $tw, $two);
    $sw = array_sum(array_column($base, 0)); $swo = array_sum(array_column($base, 1));
    $md[] = sprintf('| all | %.1f | %.1f | %.2f | |', $sw, $swo, $swo > 0 ? $sw / $swo : 0);
    $json['overhead'] = $base;
    file_put_contents("$outdir/coverage.json", json_encode($json, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
}
file_put_contents(__DIR__ . '/COVERAGE.md', implode("\n", $md) . "\n");
printf("without model/ships: smoke %.1f%%  suites %.1f%%  union %.1f%% (of %d lines)\n", $pct($codeTotals['smoke']), $pct($codeTotals['suites']), $pct($codeTotals['union']), $codeTotals['union'][1]);
printf("smoke %.1f%%  suites %.1f%%  union %.1f%% (of %d lines); fielded %d: used %d, never %d, no code %d; report: tools/coverage/COVERAGE.md\n",
    $pct($totals['smoke']), $pct($totals['suites']), $pct($totals['union']), $totals['union'][1], count($verdicts), count($used), count($never), count($noCode));
