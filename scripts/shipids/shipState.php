<?php
/**
 * A ship's state as plain data, for comparing two builds of a ship (snapshotShipIds.php, and
 * tests/server/shipVariants.php: an empty variant must build exactly the PHP ship).
 */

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

/** The whole ship: every property (systems by reference) plus each system's description and state hash. */
function shipState($ship) {
    $state = array();
    foreach ((array)$ship as $name => $value) {
        $name = preg_replace('/^\0[^\0]*\0/', '', (string)$name);
        $state[$name] = normalise($value, null);
    }
    ksort($state);
    $state['#systems'] = array();
    foreach ($ship->systems as $id => $system) $state['#systems'][$id] = describeSystem($system);
    return $state;
}
