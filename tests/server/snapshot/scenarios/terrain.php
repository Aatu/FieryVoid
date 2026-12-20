<?php
/* Terrain in Pre-Firing (RammingAttack::beforePreFiringOrderResolution): a drifting field moving onto a unit at the
   start of the turn (getDriftOverruns: an asteroid and a meteor swarm overrunning an Omega that then moves away, an
   Omega standing still under the drift, a Shuttle flight), and the Dust Zone's once-a-turn damage
   (createDustZoneOrders / chooseDustZoneSide: a ship and a flight moving through full dust, a ship crossing a clump
   and one moving outside it). */

/* A $kind terrain unit (unit2, generated: userid -5) standing at (1,0) on turn 1 that drifted west onto (0,0) this
   turn ('drift' row, as TerrainDrift::rollDrifts writes it); unit1 a $unit at (0,0), moving $path afterwards. */
function scDrift(string $kind, string $unit = 'Omega', int $speed = 5, array $path = [[-1, 0], [-2, 0]]): array
{
    return ['preFiring' => true, 'game' => function () use ($kind, $unit, $speed, $path) {
        $gd = scGame(2, [[$unit, 1, 0, 0, 0, $speed], [$kind, 2, 1, 0, 3, 0]]);
        [$ship, $field] = $gd->ships;
        $field->userid = -5;
        $moves = array_values(array_filter($field->movement, fn($m) => $m->type !== 'end'));
        $moves[] = scMove(++$GLOBALS['scenarioIds'], 'drift', 0, 0, 3, 2, 1);
        $field->setMovements($moves);
        if ($path) scPath($ship, 2, $path);
        return $gd;
    }];
}

/* A Dust Zone game ($coverage, the clump $spans), its DustZone unit (unit2) parked off the map; unit1 a $unit
   moving $path from (0,0) at $speed. */
function scDustZone(string $unit, int $speed, array $path, int $coverage = 100, ?array $spans = null): array
{
    return ['preFiring' => true, 'game' => function () use ($unit, $speed, $path, $coverage, $spans) {
        $gd = scGame(2, [[$unit, 1, 0, 0, 0, $speed], ['DustZone', 2, 0, 0, 0, 0]]);
        $gd->rules = new GameRules(['dustZone' => ['coverage' => $coverage, 'spans' => $spans]]);
        [$ship, $zone] = $gd->ships;
        $zone->userid = -5;
        scPath($ship, 2, $path);
        return $gd;
    }];
}

$east = [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0]];
return [
    'drift-asteroid-overrun' => scDrift('asteroidSNew'),
    'drift-asteroid-standing-still' => scDrift('asteroidSNew', 'Omega', 0, []),
    'drift-meteor-overrun' => scDrift('MeteorSwarm'),
    'drift-asteroid-flight' => scDrift('asteroidSNew', 'Shuttle', 6),
    'dust-zone-ship' => scDustZone('Omega', 5, $east),
    'dust-zone-flight' => scDustZone('Shuttle', 14, $east),
    'dust-zone-clump-crossed' => scDustZone('Omega', 5, $east, 50, [[0, 2, 3]]),
    'dust-zone-clump-missed' => scDustZone('Omega', 5, $east, 50, [[4, 2, 3]]),
];
