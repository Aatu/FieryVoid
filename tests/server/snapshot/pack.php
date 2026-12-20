<?php
/* Packing of per-class snapshots (shared by classes.php and gamedata.php). */
/* The fixture form. A system's JSON has some 150 properties and most hold the same value in every system of its
   kind, so a faction file keeps tables of the commonest values ('groups': one per set of keys, i.e. per kind of
   system) and each system (each entry of a 'systems' map in a class's JSON, at any depth: a flight's craft and
   their weapons too) holds only its group number '#' and the values that differ. Unpacking gives back exactly the
   full form, so the comparison is on whole blueprints, and a changed default shows in every class that has it. */
function classSnapshotSignature(array $system)
{
    $keys = array_keys($system);
    sort($keys, SORT_STRING);
    return implode(',', $keys);
}

function classSnapshotCollect($value, array &$seen, $inSystems = false)
{
    if (!is_array($value)) return;
    foreach ($value as $k => $v) {
        if ($inSystems && is_array($v) && !array_is_list($v)) {
            $sig = classSnapshotSignature($v);
            foreach ($v as $sk => $sv) {
                $enc = json_encode($sv, JSON_PRESERVE_ZERO_FRACTION);
                $seen[$sig][$sk][$enc] = ($seen[$sig][$sk][$enc] ?? 0) + 1;
            }
        }
        classSnapshotCollect($v, $seen, $k === 'systems');
    }
}

function classSnapshotPack(array $classes)
{
    $seen = [];
    foreach ($classes as $c) if (isset($c['json'])) classSnapshotCollect($c['json'], $seen);
    ksort($seen, SORT_STRING);
    $groups = [];
    $index = [];
    foreach ($seen as $sig => $keys) {
        $defaults = [];
        foreach ($keys as $key => $values) {
            arsort($values);
            $defaults[$key] = json_decode((string)array_key_first($values), true, 4096, JSON_BIGINT_AS_STRING);
        }
        ksort($defaults, SORT_STRING);
        $index[$sig] = count($groups);
        $groups[] = (object)$defaults;
    }
    $out = [];
    foreach ($classes as $name => $c) {
        if (isset($c['json'])) $c['json'] = classSnapshotPackWalk($c['json'], $groups, $index);
        $out[$name] = $c;
    }
    return ['groups' => $groups, 'classes' => $out];
}

function classSnapshotPackWalk($value, array $groups, array $index, $inSystems = false)
{
    if (!is_array($value)) return $value;
    $out = [];
    foreach ($value as $k => $v) {
        if ($inSystems && is_array($v) && !array_is_list($v)) {
            $g = $index[classSnapshotSignature($v)];
            $defaults = (array)$groups[$g];
            $packed = ['#' => $g];
            foreach ($v as $sk => $sv) {
                if ($defaults[$sk] === $sv) continue;
                $packed[$sk] = classSnapshotPackWalk($sv, $groups, $index, $sk === 'systems');
            }
            $out[$k] = $packed;
        } else {
            $out[$k] = classSnapshotPackWalk($v, $groups, $index, $k === 'systems');
        }
    }
    return $out;
}

function classSnapshotUnpack(array $fixture)
{
    $out = [];
    foreach ($fixture['classes'] as $name => $c) {
        if (isset($c['json'])) $c['json'] = classSnapshotUnpackWalk($c['json'], $fixture['groups']);
        $out[$name] = $c;
    }
    return $out;
}

function classSnapshotUnpackWalk($value, array $groups, $inSystems = false)
{
    if (!is_array($value)) return $value;
    $out = [];
    foreach ($value as $k => $v) {
        if ($inSystems && is_array($v) && isset($v['#'])) {
            $full = $groups[$v['#']];
            unset($v['#']);
            foreach ($v as $sk => $sv) $full[$sk] = classSnapshotUnpackWalk($sv, $groups, $sk === 'systems');
            ksort($full, SORT_STRING);
            $out[$k] = $full;
        } else {
            $out[$k] = classSnapshotUnpackWalk($v, $groups, $k === 'systems');
        }
    }
    return $out;
}

/* First path where two snapshots differ, with both values. */
function classSnapshotDiff($a, $b, $path = '')
{
    if (is_array($a) && is_array($b)) {
        foreach ($a as $k => $v) {
            if (!array_key_exists($k, $b)) return "$path/$k: only in expected";
            $d = classSnapshotDiff($v, $b[$k], "$path/$k");
            if ($d !== null) return $d;
        }
        foreach ($b as $k => $v) {
            if (!array_key_exists($k, $a)) return "$path/$k: only in actual " . json_encode($v);
        }
        return null;
    }
    if ($a === $b) return null;
    return "$path: expected " . json_encode($a, JSON_PRESERVE_ZERO_FRACTION) . ', actual ' . json_encode($b, JSON_PRESERVE_ZERO_FRACTION);
}
