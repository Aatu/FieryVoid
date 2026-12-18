<?php
/**
 * Class snapshot test: every ship and flight class under source/server/model/ships/, built the way the server builds
 * a blueprint (ShipLoader::getShipsByClass: constructor, beforeTurn on each system, Enhancements::setEnhancementOptions,
 * notesFill), and compared with the stored snapshot in classes/<faction dir>.json.gz.
 *
 *   php tests/server/snapshot/classes.php               compare every class
 *   php tests/server/snapshot/classes.php --update      rewrite the snapshots from the current code
 *   php tests/server/snapshot/classes.php <dir> ...     only these faction directories (e.g. EA Narn)
 *
 * Per class the snapshot holds the ship's whole JSON (json_encode of the object, as the static generator and
 * BlueprintCache encode it, before ShipCompactor), decoded with JSON_BIGINT_AS_STRING so int, float and string
 * stay apart, plus a few values only methods give (see derived()). A class that cannot be built is stored as its
 * error, so a new failure and a fixed one both show. Exit 0 when everything matches.
 */
require_once __DIR__ . '/bootstrap.php';
ini_set('memory_limit', '-1');

$args = array_slice($argv, 1);
$update = in_array('--update', $args, true);
$only = array_values(array_filter($args, function ($a) { return $a !== '--update'; }));

$shipRoot = SNAPSHOT_ROOT . '/source/server/model/ships';
$fixtureDir = __DIR__ . '/classes';

/* Everything a method computes from the built blueprint without a game: hit section table, the section picked
   from each bearing, and per system its output and health, per weapon (and per firing mode) the loading,
   damage and intercept figures. Each value is caught on its own so one throwing method shows as its error. */
function classSnapshotTry(callable $f)
{
    try {
        return $f();
    } catch (Throwable $e) {
        return '!' . get_class($e) . ': ' . $e->getMessage();
    }
}

function classSnapshotDerived($ship)
{
    $out = [];
    $out['filledLocations'] = classSnapshotTry(function () use ($ship) { return $ship->fillLocations($ship->getLocations()); });
    $bearings = [];
    for ($b = 0; $b < 360; $b += 30) {
        $bearings[$b] = classSnapshotTry(function () use ($ship, $b) { $pick = $ship->doGetHitSectionBearing($b); return is_array($pick) ? ($pick['loc'] ?? $pick) : $pick; });
    }
    $out['hitSectionByBearing'] = $bearings;
    $out['combatValue'] = classSnapshotTry(function () use ($ship) { return $ship->calculateCombatValue(); });

    $systems = [];
    $list = [];
    foreach ($ship->systems as $sys) {
        if (!empty($sys->fighter) && !empty($sys->systems)) { //a flight: its craft, and the craft's systems
            $list[] = $sys;
            foreach ($sys->systems as $cs) $list[] = $cs;
        } else {
            $list[] = $sys;
        }
    }
    foreach ($list as $i => $sys) {
        $d = ['class' => get_class($sys)];
        $d['output'] = classSnapshotTry(function () use ($sys) { return $sys->getOutput(); });
        $d['remainingHealth'] = classSnapshotTry(function () use ($sys) { return $sys->getRemainingHealth(); });
        if ($sys instanceof Weapon) {
            $modes = is_array($sys->firingModes) ? array_keys($sys->firingModes) : [1];
            $orig = $sys->firingMode;
            $perMode = [];
            foreach ($modes as $m) {
                $perMode[$m] = classSnapshotTry(function () use ($sys, $m) {
                    $sys->changeFiringMode($m);
                    return [
                        'range' => $sys->range,
                        'minDamage' => $sys->minDamage,
                        'maxDamage' => $sys->maxDamage,
                        'avgDamage' => $sys->getAvgDamage(),
                        'normalLoad' => $sys->getNormalLoad(),
                        'loadingTime' => $sys->getLoadingTime(),
                        'rakeSize' => $sys->getRakeSize(),
                        'calledShotMod' => $sys->getCalledShotMod(),
                        'interceptRating' => $sys->getInterceptRating(1),
                        'damageType' => $sys->damageType,
                        'weaponClass' => $sys->weaponClass,
                    ];
                });
            }
            classSnapshotTry(function () use ($sys, $orig) { $sys->changeFiringMode($orig); return null; });
            $d['modes'] = $perMode;
        }
        $systems[$i] = $d;
    }
    $out['systems'] = $systems;
    return $out;
}

function classSnapshotBuild($name)
{
    ob_start(); //some class files print stray whitespace after their closing tag when loaded
    try {
        return classSnapshotBuildQuiet($name);
    } finally {
        ob_end_clean();
    }
}

function classSnapshotBuildQuiet($name)
{
    if (!class_exists($name)) return ['error' => 'no class ' . $name];
    mt_srand(crc32($name));
    Dice::$seeded = true;
    $offerChoiceLists = Enhancements::$offerChoiceLists;
    $offerSystemEnhancements = Enhancements::$offerSystemEnhancements;
    try {
        //as ShipLoader::getShipsByClass (game.php's blueprints) builds it
        Enhancements::$offerChoiceLists = false;
        Enhancements::$offerSystemEnhancements = false;
        $ship = new $name(0, 0, "", 0, 0, false, false, array());
        foreach ($ship->systems as $system) $system->beforeTurn($ship, 0, 0);
        Enhancements::setEnhancementOptions($ship);
        $ship->notesFill();
        $json = json_encode($ship, JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR);
        $out = ['json' => json_decode($json, true, 4096, JSON_BIGINT_AS_STRING | JSON_THROW_ON_ERROR)];
        $out['derived'] = classSnapshotDerived($ship);
        return snapshotNormalise($out);
    } catch (Throwable $e) {
        return ['error' => get_class($e) . ': ' . $e->getMessage()];
    } finally {
        Enhancements::$offerChoiceLists = $offerChoiceLists;
        Enhancements::$offerSystemEnhancements = $offerSystemEnhancements;
    }
}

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

$dirs = [];
foreach (scandir($shipRoot) as $d) {
    if ($d[0] === '.' || !is_dir("$shipRoot/$d")) continue;
    if ($only && !in_array($d, $only, true)) continue;
    $dirs[] = $d;
}

$t0 = microtime(true);
$classes = 0; $errors = []; $bad = 0; $fixtureBytes = 0;
foreach ($dirs as $dir) {
    $files = glob("$shipRoot/$dir/*.php");
    sort($files, SORT_STRING);
    $actual = [];
    foreach ($files as $f) {
        $name = basename($f, '.php');
        $actual[$name] = classSnapshotBuild($name);
        $classes++;
        if (isset($actual[$name]['error'])) $errors[] = "$dir/$name: " . $actual[$name]['error'];
    }
    ksort($actual, SORT_STRING);
    $file = "$fixtureDir/" . preg_replace('/[^A-Za-z0-9_.-]/', '_', $dir) . '.json.gz';
    if ($update) {
        $packed = classSnapshotPack($actual);
        if (classSnapshotDiff(classSnapshotUnpack(json_decode(json_encode($packed, JSON_PRESERVE_ZERO_FRACTION), true, 4096, JSON_BIGINT_AS_STRING)), $actual) !== null) {
            echo "FAIL $dir: the packed snapshot does not unpack to the classes\n";
            $bad++;
        }
        snapshotWriteJson($file, $packed, false);
    } elseif (!is_file($file)) {
        $bad++;
        echo "FAIL $dir: no snapshot $file (run with --update)\n";
    } else {
        $expected = classSnapshotUnpack(snapshotReadJson($file));
        $diffs = 0;
        foreach (array_unique(array_merge(array_keys($expected), array_keys($actual))) as $name) {
            $d = classSnapshotDiff($expected[$name] ?? ['missing' => true], $actual[$name] ?? ['missing' => true]);
            if ($d !== null) {
                $diffs++;
                if ($diffs <= 5) echo "FAIL $dir/$name $d\n";
            }
        }
        if ($diffs) { $bad += $diffs; echo "FAIL $dir: $diffs classes differ\n"; }
    }
    if (is_file($file)) $fixtureBytes += filesize($file);
    gc_collect_cycles();
}

printf("%d classes in %d faction directories, %d known failures (stored as errors), %s%s\n",
    $classes, count($dirs), count($errors), $update ? 'snapshots written' : ($bad ? "$bad classes differ" : 'all match'),
    sprintf(', fixtures %.1f MB, %.1f s', $fixtureBytes / 1048576, microtime(true) - $t0));
foreach ($errors as $e) echo "  error $e\n";
exit($bad ? 1 : 0);
