<?php
/**
 * What the recorded games exercise, read from their tapes and snapshots (no database, nothing is replayed):
 *
 *   php tests/server/snapshot/coverage.php           the table and the weapon classes that never appear
 *   php tests/server/snapshot/coverage.php --json    the same as JSON
 *   php tests/server/snapshot/coverage.php <game>... only those games
 *
 * Per class: fire orders (normal / ballistic / intercept ...), shots fired and hit (the resolved orders), hits it
 * dealt (damage rows from its orders), damage taken, systems destroyed, criticals taken (and their kinds).
 * The class of a ship comes from the poll replies (ship id -> phpclass); the class of a system from building that
 * ship class (systems and, for flights, the fighters' systems), so the ids line up with the ones the game used.
 */
require_once __DIR__ . '/bootstrap.php';

$asJson = in_array('--json', $argv, true);

/* A row of a SELECT, by column name: prepared statements keep the table's column order, query() keeps the names. */
function covRow(array $row, array $columns)
{
    if (!array_is_list($row)) return $row;
    $out = [];
    foreach ($columns as $i => $c) $out[$c] = $row[$i] ?? null;
    return $out;
}

/* The values of an INSERT ... VALUES (...) with the values written in the SQL. */
function covInlineValues($sql)
{
    if (!preg_match('/VALUES\s*\((.*)\)\s*$/is', $sql, $m)) return [];
    return array_map('trim', str_getcsv($m[1], ',', "'", '\\'));
}

$fireCols = ['id', 'type', 'shooterid', 'targetid', 'weaponid', 'calledid', 'turn', 'firingmode', 'needed', 'rolled',
    'gameid', 'notes', 'shotshit', 'shots', 'pubnotes', 'intercepted', 'x', 'y', 'damageclass', 'resolutionorder'];

$classOfShip = [];   // "game:shipid" => phpclass
$systemsOf = [];     // phpclass => [systemid => system class]
$stats = [];         // class => counters
$critKinds = [];     // class => [crit => n]

function covSystems($phpclass)
{
    global $systemsOf;
    if (isset($systemsOf[$phpclass])) return $systemsOf[$phpclass];
    $map = [];
    try {
        $ship = new $phpclass(0, 0, 'coverage', 0);
        if ($ship instanceof FighterFlight) { //the most fighters a flight can have, so every fighter's ids exist
            $ship->flightSize = 12;
            $ship->populate();
        }
        foreach ($ship->systems as $sys) {
            $map[(int)$sys->id] = get_class($sys);
            if (!empty($sys->systems)) {
                foreach ($sys->systems as $sub) $map[(int)$sub->id] = get_class($sub);
            }
        }
    } catch (Throwable $e) {
    }
    return $systemsOf[$phpclass] = $map;
}

function covClass($game, $shipid, $systemid)
{
    global $classOfShip;
    $phpclass = $classOfShip["$game:$shipid"] ?? null;
    if ($phpclass === null) return "(ship $shipid)";
    return covSystems($phpclass)[(int)$systemid] ?? "($phpclass #$systemid)";
}

function covAdd($class, $what, $n = 1)
{
    global $stats;
    $stats[$class][$what] = ($stats[$class][$what] ?? 0) + $n;
}

$games = [];
foreach (glob(__DIR__ . '/games/*/steps.json') as $f) $games[] = basename(dirname($f));
$only = array_values(array_filter(array_slice($argv, 1), fn($a) => $a[0] !== '-'));
if ($only) $games = array_values(array_intersect($games, $only));

foreach ($games as $game) {
    $dir = snapshotGameDir($game);
    //ship classes, from every poll reply
    foreach (glob("$dir/expected/*.json.gz") as $file) {
        $snap = snapshotReadJson($file);
        $ships = $snap['reply']['ships'] ?? null;
        if (!is_array($ships)) continue;
        foreach ($ships as $ship) {
            if (isset($ship['id'], $ship['phpclass'])) $classOfShip[$game . ':' . $ship['id']] = $ship['phpclass'];
        }
    }

    $orders = []; // fire order id => order (shooter, weapon, type)
    $seenOrder = [];
    foreach (glob("$dir/tape/*.json.gz") as $file) {
        foreach (snapshotReadJson($file) as $ev) {
            $sql = $ev['sql'];
            if (preg_match('/^SELECT \* FROM `?tac_fireorder`?/i', $sql) && !empty($ev['rows'])) {
                foreach ($ev['rows'] as $row) {
                    $o = covRow($row, $fireCols);
                    $orders[(int)$o['id']] = $o;
                }
            } else if (preg_match('/^INSERT INTO `tac_fireorder`/', $sql)) {
                $v = covInlineValues($sql);
                $o = array_combine(array_slice($fireCols, 0, count($v)), $v);
                $o['id'] = $ev['insert_id'];
                $orders[(int)$o['id']] = $o;
                $cls = covClass($game, $o['shooterid'], $o['weaponid']);
                covAdd($cls, 'order:' . $o['type']);
            } else if (preg_match('/^UPDATE tac_fireorder SET targetid = \?/', $sql)) {
                //targetid, firingmode, needed, rolled, notes, pubnotes, shots, shotshit, intercepted, x, y, resolutionorder, type, id
                $p = $ev['params'];
                $id = (int)$p[13];
                if (isset($seenOrder["$game:$id"])) continue;
                $seenOrder["$game:$id"] = true;
                $o = $orders[$id] ?? null;
                if ($o === null) continue;
                $cls = covClass($game, $o['shooterid'], $o['weaponid']);
                covAdd($cls, 'resolved');
                covAdd($cls, 'shots', (int)$p[6]);
                covAdd($cls, 'hits', (int)$p[7]);
                if ((int)$p[8] > 0) covAdd($cls, 'shots intercepted', (int)$p[8]);
            } else if (preg_match('/^INSERT INTO `tac_damage`/', $sql)) {
                //null, shipid, gameid, systemid, turn, damage, armour, shields, fireorderid, destroyed, undestroyed, pubnotes, damageclass
                $v = covInlineValues($sql);
                $target = covClass($game, $v[1], $v[3]);
                covAdd($target, 'damage taken', (int)$v[5]);
                if ((int)$v[9]) covAdd($target, 'destroyed');
                $o = $orders[(int)$v[8]] ?? null;
                if ($o !== null) covAdd(covClass($game, $o['shooterid'], $o['weaponid']), 'damage dealt', (int)$v[5]);
            } else if (preg_match('/^INSERT INTO `tac_critical`/', $sql)) {
                //null, gameid, shipid, systemid, type, turn, turnend, param
                $v = covInlineValues($sql);
                $target = covClass($game, $v[2], $v[3]);
                covAdd($target, 'criticals');
                $critKinds[$target][$v[4]] = ($critKinds[$target][$v[4]] ?? 0) + 1;
            }
        }
    }
}

//every weapon class the server knows: the classmap of autoload.php, filtered to Weapon's subclasses
$allWeapons = [];
$autoload = file_get_contents(SNAPSHOT_ROOT . '/source/autoload.php');
preg_match_all("/'([a-z0-9_]+)' => '\\/server\\/model\\/weapons\\//", $autoload, $m);
foreach ($m[1] as $lower) {
    try {
        if (class_exists($lower) && is_subclass_of($lower, 'Weapon')) {
            $r = new ReflectionClass($lower);
            if (!$r->isAbstract()) $allWeapons[$r->getName()] = true;
        }
    } catch (Throwable $e) {
    }
}
//only the weapon classes some ship or flight class mounts: the class snapshots (classes/*.json.gz) list every built
//system's class under "derived". This leaves out base and helper classes no ship carries (Ammo, AmmoMag ...).
$mounted = [];
$walk = function ($x) use (&$walk, &$mounted) {
    if (!is_array($x)) return;
    if (isset($x['class']) && is_string($x['class'])) $mounted[$x['class']] = true;
    foreach ($x as $v) if (is_array($v)) $walk($v);
};
foreach (glob(__DIR__ . '/classes/[!_]*.json.gz') as $file) {
    foreach (snapshotReadJson($file)['classes'] ?? [] as $entry) {
        if (is_array($entry)) $walk($entry['derived'] ?? null);
    }
}
$unmounted = [];
if ($mounted) {
    foreach (array_keys($allWeapons) as $cls) {
        if (!isset($mounted[$cls])) { $unmounted[] = $cls; unset($allWeapons[$cls]); }
    }
}
sort($unmounted);
$fired = [];
foreach ($stats as $cls => $s) {
    if (isset($allWeapons[$cls]) && (($s['resolved'] ?? 0) > 0 || array_filter(array_keys($s), fn($k) => str_starts_with($k, 'order:')))) $fired[$cls] = true;
}
//the generated firing test (firing.php, firing/*.json.gz): a weapon class counts when one of its modes resolved a fire order
$generated = [];
foreach (glob(__DIR__ . '/firing/*.json.gz') as $file) {
    foreach (snapshotReadJson($file) as $cls => $entry) {
        foreach ($entry['modes'] ?? [] as $r) {
            foreach ($r['orders'] ?? [] as $o) {
                if (str_starts_with((string)$o['weapon'], "shooter:$cls#") && (int)$o['rolled'] > 0 && isset($allWeapons[$cls])) $generated[$cls] = true;
            }
        }
    }
}
$missingGames = array_keys(array_diff_key($allWeapons, $fired));
sort($missingGames);
$missing = array_keys(array_diff_key($allWeapons, $fired, $generated));
sort($missing);
ksort($stats);

if ($asJson) {
    echo json_encode(['games' => $games, 'classes' => $stats, 'criticals' => $critKinds,
        'weapons' => ['known' => count($allWeapons), 'exercised' => array_keys($fired), 'generated' => array_keys($generated),
            'missingFromGames' => $missingGames, 'missing' => $missing,
            'unmounted' => $unmounted]],
        JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n";
    exit(0);
}

$cols = ['order:normal', 'order:ballistic', 'order:intercept', 'resolved', 'shots', 'hits', 'shots intercepted',
    'damage dealt', 'damage taken', 'destroyed', 'criticals'];
$short = ['normal', 'ballist', 'icept', 'resolvd', 'shots', 'hits', 'shot-i', 'dmg out', 'dmg in', 'destr', 'crits'];
echo 'Games: ' . implode(', ', $games) . "\n\n";
printf("%-34s", 'class');
foreach ($short as $s) printf("%8s", $s);
echo "  other\n";
foreach ($stats as $cls => $s) {
    printf("%-34s", substr($cls, 0, 34));
    foreach ($cols as $c) printf("%8s", isset($s[$c]) ? $s[$c] : '');
    $other = array_diff_key($s, array_flip($cols));
    $extra = [];
    foreach ($other as $k => $n) $extra[] = "$k $n";
    if (isset($critKinds[$cls])) {
        $k = [];
        foreach ($critKinds[$cls] as $crit => $n) $k[] = "$crit $n";
        $extra[] = 'crits: ' . implode(' ', $k);
    }
    echo '  ' . implode(', ', $extra) . "\n";
}
printf("\nWeapon classes exercised by the games: %d of %d (those some ship or flight class mounts; %d other Weapon classes no class mounts are left out)\n",
    count($fired), count($allWeapons), count($unmounted));
printf("Fired by the generated firing test (firing.php, a fire order resolved with a roll): %d; by either: %d of %d\n",
    count($generated), count($fired + $generated), count($allWeapons));
echo 'Never fired in a game (' . count($missingGames) . "):\n" . wordwrap(implode(' ', $missingGames), 118) . "\n";
echo 'Never fired at all (' . count($missing) . "):\n" . wordwrap(implode(' ', $missing), 118) . "\n";
