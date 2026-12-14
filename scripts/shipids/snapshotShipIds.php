<?php
/**
 * SHIP_VARIANTS_PLAN.md step 1: a snapshot of every ship class's systems by id, to prove the explicit-id
 * rewrite changed no id and no system.
 *
 *   php scripts/shipids/snapshotShipIds.php --out=/tmp/before.json   (on the tree before the change)
 *   php scripts/shipids/snapshotShipIds.php --out=/tmp/after.json    (after it)
 *   php scripts/shipids/snapshotShipIds.php --compare=/tmp/before.json,/tmp/after.json
 *
 * For each class the game can load (shipClassList.php; flights included) and each system, by id: its class,
 * location, name, the usual stats, and a hash of its WHOLE state (every property, nested objects
 * included; a reference to another system is written as that system's id, to the ship as "#unit"), so a
 * change anywhere in a system shows. Classes that fail to build are listed as such. Run inside the php
 * container, from the repository root.
 */

require_once dirname(__DIR__, 2) . '/source/autoload.php';
require_once __DIR__ . '/shipClassList.php';

$opts = array('out' => null, 'compare' => null, 'ship' => null);
foreach (array_slice($argv, 1) as $arg) {
    if (preg_match('/^--(out|compare|ship)=(.*)$/', $arg, $m)) $opts[$m[1]] = $m[2];
    else { fwrite(STDERR, "unknown argument $arg\n"); exit(2); }
}

if ($opts['compare'] !== null) exit(compareSnapshots(...explode(',', $opts['compare'], 2)));
if ($opts['out'] === null) { fwrite(STDERR, "--out=FILE or --compare=A,B\n"); exit(2); }

/** A value as plain data: objects to arrays of their properties, systems and units to references. */
function normalise($value, $top, $depth = 0, &$seen = array()) {
    if ($depth > 12) return '#deep';
    if (is_object($value)) {
        if ($value instanceof BaseShip) return '#unit';
        if ($value instanceof ShipSystem && $value !== $top) return '#sys:' . $value->id . ':' . get_class($value);
        $key = spl_object_id($value);
        if (isset($seen[$key])) return '#seen:' . get_class($value);
        $seen[$key] = true;
        $out = array('#class' => get_class($value));
        foreach ((array)$value as $name => $v) { //(array) includes protected and private properties
            $name = preg_replace('/^\0[^\0]*\0/', '', (string)$name);
            $out[$name] = normalise($v, $top, $depth + 1, $seen);
        }
        unset($seen[$key]);
        ksort($out);
        return $out;
    }
    if (is_array($value)) {
        $out = array();
        foreach ($value as $k => $v) $out[$k] = normalise($v, $top, $depth + 1, $seen);
        return $out;
    }
    if (is_float($value) && (is_nan($value) || is_infinite($value))) return '#float:' . var_export($value, true);
    return $value;
}

function describeSystem($system) {
    $state = normalise($system, $system);
    $sub = array();
    if (isset($system->systems) && is_array($system->systems)) { //a fighter's own systems
        foreach ($system->systems as $s) $sub[] = $s->id;
    }
    return array(
        'class' => get_class($system), 'loc' => $system->location, 'name' => $system->name,
        'displayName' => $system->displayName ?? null,
        'armour' => $system->armour, 'maxhealth' => $system->maxhealth, 'powerReq' => $system->powerReq,
        'output' => $system->output, 'startArc' => $system->startArc ?? null, 'endArc' => $system->endArc ?? null,
        'sub' => $sub,
        'hash' => md5(json_encode($state, JSON_PARTIAL_OUTPUT_ON_ERROR)),
    );
}

$SHIPS_DIR = dirname(__DIR__, 2) . '/source/server/model/ships/';
$snapshot = array();
foreach (shipClassList() as $className => $classFile) {
    {
        if ($opts['ship'] !== null && $className !== $opts['ship']) continue;
        ob_start();
        try {
            $ship = new $className(0, 0, '', 0, 0, false, false, array());
        } catch (\Throwable $e) {
            ob_end_clean();
            $snapshot[$className] = array('error' => $e->getMessage());
            continue;
        }
        ob_end_clean();
        $systems = array();
        foreach ($ship->systems as $id => $system) {
            $entry = describeSystem($system);
            if ($id !== $system->id) $entry['keyMismatch'] = $id;
            $systems[(string)$id] = $entry;
            if (isset($system->systems) && is_array($system->systems)) { //a flight's craft: their systems too
                foreach ($system->systems as $sid => $s) $systems[$id . '/' . $sid] = describeSystem($s);
            }
        }
        $snapshot[$className] = array(
            'file' => $classFile,
            'order' => array_map('strval', array_keys($ship->systems)), //the order matters too (loops, hit allocation)
            'structures' => $ship->structures ?? null,
            'systems' => $systems,
        );
    }
}
ksort($snapshot);
file_put_contents($opts['out'], json_encode($snapshot, JSON_PRETTY_PRINT | JSON_PARTIAL_OUTPUT_ON_ERROR));
$errors = count(array_filter($snapshot, function ($s) { return isset($s['error']); }));
echo count($snapshot) . " classes ($errors fail to build) -> {$opts['out']}\n";

function compareSnapshots($a, $b) {
    $before = json_decode(file_get_contents($a), true);
    $after = json_decode(file_get_contents($b), true);
    $diffs = 0;
    $report = function ($msg) use (&$diffs) { if (++$diffs <= 200) echo $msg, "\n"; };
    foreach (array_unique(array_merge(array_keys($before), array_keys($after))) as $class) {
        if (!isset($before[$class])) { $report("$class: only after"); continue; }
        if (!isset($after[$class])) { $report("$class: only before"); continue; }
        $x = $before[$class]; $y = $after[$class];
        if (isset($x['error']) || isset($y['error'])) {
            if (($x['error'] ?? null) !== ($y['error'] ?? null)) $report("$class: build error " . json_encode($x['error'] ?? null) . ' -> ' . json_encode($y['error'] ?? null));
            continue;
        }
        if ($x['order'] !== $y['order']) $report("$class: system order differs");
        if ($x['structures'] !== $y['structures']) $report("$class: structures differ");
        foreach (array_unique(array_merge(array_keys($x['systems']), array_keys($y['systems']))) as $id) {
            $p = $x['systems'][$id] ?? null; $q = $y['systems'][$id] ?? null;
            if ($p === $q) continue;
            if ($p === null || $q === null) { $report("$class #$id: " . ($p === null ? 'only after' : 'only before')); continue; }
            foreach ($p as $k => $v) if (($q[$k] ?? null) !== $v) $report("$class #$id {$p['class']}: $k " . json_encode($v) . ' -> ' . json_encode($q[$k] ?? null));
        }
    }
    echo $diffs === 0 ? "IDENTICAL (" . count($before) . " classes)\n" : "$diffs difference(s)\n";
    return $diffs === 0 ? 0 : 1;
}
