<?php
/* Hangar operations (HangarOps), resolved where the game resolves them: Hangar::criticalPhaseEffects in Criticals'
   second pass (onHangarCriticalPhase, processWholeFlightDocks, serviceDockedFlights, processWholeFlightLaunches).
   The orders are the notes the client writes and onIndividualNotesLoaded reads for the turn: 'hangarDockOrder'
   ([{flightId, count}]) and 'hangarLaunchOrder' ([{phpclass, size, dockedFlightId, direction}]); the contents are the
   'hangarUsage' note (none: populateInitialHangarUsage fills the default shuttles). An Omega (unit1, Hangar of 26
   boxes) and a Gamma Starfury flight (unit2, 6 craft), an enemy Omega (unit3) far away.

   Docking: the whole flight, part of it, the approach refused (heading, hex, speed gap), a full hangar, an enemy
   carrier, a damaged hangar, a carrier destroyed this turn, and dock on turn 2 then launch on turn 3. Launching: a
   docked flight whole, in part (the "- Split" flight), with a direction, an unknown flight, two flights in one
   turn, the default shuttles and an anonymous stash, from a hangar damaged or destroyed, from a destroyed carrier. */

const SC_HANGAR_FIGHTER = 'GammaStarfury';

/* $flight: [x, y, facing, speed, player] of unit2, or null for none on the board (docked: $docked). */
function scHangar(int $turn, ?array $flight = [0, 0, 0, 5, 1], array $opts = []): TacGamedata
{
    $f = $flight ?? [0, 0, 0, 5, 1];
    $units = [[$opts['carrier'] ?? 'Omega', 1, 0, 0, 0, 5], [$opts['class'] ?? SC_HANGAR_FIGHTER, $f[4], $f[0], $f[1], $f[2], $f[3], 6], ['Omega', 2, 20, 0, 3, 0]];
    if (!empty($opts['second'])) $units[] = [SC_HANGAR_FIGHTER, 1, 0, 0, 0, 5, 6];
    $gd = scGame($turn, $units);
    $carrier = $gd->ships[0];
    $hangar = scSystem($carrier, 'Hangar');
    $usage = [];
    foreach ($opts['docked'] ?? [] as $unitId) { //flights docked on turn $turn - 1
        $fl = $gd->getShipById($unitId);
        $usage[] = ['phpclass' => SC_HANGAR_FIGHTER, 'name' => $fl->name, 'flightSize' => count($fl->systems),
            'hangarType' => 'heavy', 'dockedTurn' => $turn - 1, 'dockedFlightId' => $fl->id];
        $fl->removed = true;
    }
    if (isset($opts['stash'])) $usage[] = ['phpclass' => SC_HANGAR_FIGHTER, 'flightSize' => $opts['stash'], 'hangarType' => 'heavy', 'dockedTurn' => 1];
    if ($usage) scNote($carrier, $hangar, $turn - 1, 4, 'hangarUsage', 'hangarUsage', json_encode($usage));
    if (isset($opts['dock'])) scNote($carrier, $hangar, $turn, 2, 'hangarDockOrder', 'hangarDockOrder', json_encode($opts['dock']));
    if (isset($opts['launch'])) {
        $orders = array_map(fn($o) => $o + ['phpclass' => SC_HANGAR_FIGHTER], $opts['launch']);
        if (!empty($opts['shuttles'])) $orders = [['phpclass' => HangarOps::factionShuttleClass($carrier), 'size' => $opts['shuttles']]];
        scNote($carrier, $hangar, $turn, 2, 'hangarLaunchOrder', 'hangarLaunchOrder', json_encode($orders));
    }
    if (isset($opts['hangarDamage'])) scDamage($gd, $carrier, $hangar, $opts['hangarDamage'][0], $opts['hangarDamage'][1], $opts['hangarDamage'][2] ?? 0);
    if (!empty($opts['carrierDies'])) scDamage($gd, $carrier, $carrier->getStructureSystem(0), $turn, true);
    return $gd;
}

$dockAll = [['flightId' => 2, 'count' => 6]];

return [
    'dock-whole-flight' => fn() => scHangar(3, [0, 0, 0, 5, 1], ['dock' => $dockAll]),
    'dock-part-of-flight' => fn() => scHangar(3, [0, 0, 0, 5, 1], ['dock' => [['flightId' => 2, 'count' => 3]]]),
    'dock-heading-mismatch' => fn() => scHangar(3, [0, 0, 1, 5, 1], ['dock' => $dockAll]),
    'dock-other-hex' => fn() => scHangar(3, [2, 0, 0, 5, 1], ['dock' => $dockAll]),
    'dock-speed-gap' => fn() => scHangar(3, [0, 0, 0, 20, 1], ['dock' => $dockAll]),
    'dock-hangar-full' => fn() => scHangar(3, [0, 0, 0, 5, 1], ['dock' => $dockAll, 'stash' => 24]),
    'dock-hangar-nearly-full' => fn() => scHangar(3, [0, 0, 0, 5, 1], ['dock' => $dockAll, 'stash' => 21]),
    'dock-enemy-carrier' => fn() => scHangar(3, [0, 0, 0, 5, 2], ['dock' => $dockAll]),
    'dock-damaged-hangar' => fn() => scHangar(3, [0, 0, 0, 5, 1], ['dock' => $dockAll, 'hangarDamage' => [2, false, 20]]),
    'dock-destroyed-hangar' => fn() => scHangar(3, [0, 0, 0, 5, 1], ['dock' => $dockAll, 'hangarDamage' => [2, true]]),
    'dock-carrier-destroyed' => fn() => scHangar(3, [0, 0, 0, 5, 1], ['dock' => $dockAll, 'carrierDies' => true]),
    'dock-unknown-flight' => fn() => scHangar(3, [0, 0, 0, 5, 1], ['dock' => [['flightId' => 77, 'count' => 6]]]),
    /* Docks on turn 2 (the flight then off the board: removed, as the next load reads it), launches whole on turn 3. */
    'dock-then-launch' => ['game' => fn() => scHangar(2, [0, 0, 0, 5, 1], ['dock' => $dockAll]), 'next' => [function (TacGamedata $gd) {
        [$carrier, $flight] = $gd->ships;
        $flight->removed = true;
        scNote($carrier, scSystem($carrier, 'Hangar'), 3, 2, 'hangarLaunchOrder', 'hangarLaunchOrder',
            json_encode([['phpclass' => SC_HANGAR_FIGHTER, 'size' => 6, 'dockedFlightId' => 2]]));
    }]],
    'launch-whole-flight' => fn() => scHangar(3, null, ['docked' => [2], 'launch' => [['size' => 6, 'dockedFlightId' => 2]]]),
    'launch-part-of-flight' => fn() => scHangar(3, null, ['docked' => [2], 'launch' => [['size' => 2, 'dockedFlightId' => 2]]]),
    'launch-with-direction' => fn() => scHangar(3, null, ['docked' => [2], 'launch' => [['size' => 6, 'dockedFlightId' => 2, 'direction' => 3]]]),
    'launch-unknown-flight' => fn() => scHangar(3, null, ['docked' => [2], 'launch' => [['size' => 6, 'dockedFlightId' => 9]]]),
    'launch-two-flights' => fn() => scHangar(3, null, ['docked' => [2, 4], 'second' => true,
        'launch' => [['size' => 6, 'dockedFlightId' => 2], ['size' => 6, 'dockedFlightId' => 4]]]),
    'launch-default-shuttles' => fn() => scHangar(3, null, ['launch' => [], 'shuttles' => 2]),
    /* The faction's own shuttle (HangarOps::$factionShuttleMap): an Ipsha Ring Base launches ShuttleIpsha, not the generic
       Shuttle (the Ipsha line was missing until 2026-12-19). */
    'launch-default-shuttles-ipsha' => fn() => scHangar(3, null, ['launch' => [], 'shuttles' => 2, 'carrier' => 'RingBase']),
    'launch-anonymous-stash' => fn() => scHangar(3, null, ['stash' => 4, 'launch' => [['size' => 3]]]),
    'launch-damaged-hangar' => fn() => scHangar(3, null, ['docked' => [2], 'hangarDamage' => [2, false, 23], 'launch' => [['size' => 6, 'dockedFlightId' => 2]]]),
    'launch-hangar-hit-this-turn' => fn() => scHangar(3, null, ['docked' => [2], 'hangarDamage' => [3, false, 23], 'launch' => [['size' => 6, 'dockedFlightId' => 2]]]),
    'launch-destroyed-hangar' => fn() => scHangar(3, null, ['docked' => [2], 'hangarDamage' => [3, true], 'launch' => [['size' => 6, 'dockedFlightId' => 2]]]),
    'launch-carrier-destroyed' => fn() => scHangar(3, null, ['docked' => [2], 'carrierDies' => true, 'launch' => [['size' => 6, 'dockedFlightId' => 2]]]),
];
