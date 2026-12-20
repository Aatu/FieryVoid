<?php
/* Jumps, jump points and gates (JumpEngine): the legacy boost-to-hyperspace jump at the end of fireWeapons
   (doHyperspaceJump, with an intact, damaged and destroyed drive), a ship's jump point with its 'Vortex' note loaded
   (criticalPhaseEffects / rollVortexJumpFailure on a damaged drive, closeExpiredVortices: held, not maintained, the
   four-turn cap, out of range, holder destroyed), a fixed gate's programmed hold ('VortexHold') running out over two
   turns, and gate claims in Initial Orders (openSignalledGates / resolveGateClaims: one claim, two players claiming
   one gate). */

/* A Cylon Basestar (legacy drive) boosting its drive to jump out, with the drive at $damage boxes lost. */
function scJumpBoost(int $damage, bool $destroyed = false): callable
{
    return function () use ($damage, $destroyed) {
        $gd = scGame(2, [['CylonBasestar', 1, 0, 0, 0, 5], ['Omega', 2, 4, 0, 3, 5]]);
        [$ship] = $gd->ships;
        $engine = scSystem($ship, 'JumpEngine');
        if ($destroyed || $damage) scDamage($gd, $ship, $engine, 1, $destroyed, $damage);
        scBoost($gd, $ship, $engine);
        return $gd;
    };
}

/* An Omega (unit1) holding a jump point (unit3, $dist hexes away) it opened on $openTurn; the game at $turn. */
function scVortexGame(int $turn, int $openTurn, int $dist = 1, int $engineDamage = 0, bool $maintain = false): TacGamedata
{
    $gd = scGame($turn, [['Omega', 1, 0, 0, 0, 0], ['Omega', 2, 8, 0, 3, 0], ['SpawnJumpPoint', 1, $dist, 0, 0, 0]]);
    [$ship, , $vortex] = $gd->ships;
    $engine = scSystem($ship, 'JumpEngine');
    if ($engineDamage) scDamage($gd, $ship, $engine, max(1, $openTurn - 1), false, $engineDamage);
    scNote($ship, $engine, $openTurn, 2, $vortex->id, 'Vortex', "$openTurn,-1,");
    if ($maintain) scFire($gd, $ship, $engine, $ship, JumpEngine::MAINTAIN_MODE);
    return $gd;
}

/* A gate (unit1, JumpgateCapital) and an Omega of each player at $d1 / $d2 hexes, each signalling the gate for a
   $hold-turn hold (Initial Orders), or none for a null distance. */
function scGateClaims(?int $d1, ?int $d2, int $hold = 2): array
{
    return ['initialOrders' => true, 'game' => function () use ($d1, $d2, $hold) {
        $gd = scGame(2, [['JumpgateCapital', 1, 0, 0, 0, 0], ['Omega', 1, $d1 ?? 9, 0, 3, 0], ['Omega', 2, -($d2 ?? 9), 0, 0, 0]]);
        [$gate, $a, $b] = $gd->ships;
        $engine = scSystem($gate, 'JumpEngine');
        if ($d1 !== null) scFire($gd, $gate, $engine, $a, $hold);
        if ($d2 !== null) scFire($gd, $gate, $engine, $b, $hold);
        return $gd;
    }];
}

return [
    'boost-jump' => scJumpBoost(0),
    'boost-jump-damaged-drive' => scJumpBoost(5),
    'boost-jump-destroyed-drive' => scJumpBoost(0, true),
    'vortex-opening-turn' => fn() => scVortexGame(2, 2),
    'vortex-opening-turn-damaged-drive' => fn() => scVortexGame(2, 2, 1, 8),
    'vortex-not-maintained' => fn() => scVortexGame(3, 2),
    'vortex-maintained-damaged-drive' => fn() => scVortexGame(3, 2, 1, 8, true),
    'vortex-four-turn-cap' => fn() => scVortexGame(6, 2, 1, 0, true),
    'vortex-holder-out-of-range' => fn() => scVortexGame(3, 2, 6, 0, true),
    'vortex-holder-destroyed' => function () {
        $gd = scVortexGame(3, 2, 1, 0, true);
        $ship = $gd->ships[0];
        scDamage($gd, $ship, $ship->getStructureSystem(0), 3, true);
        return $gd;
    },
    'vortex-two-turns' => ['game' => fn() => scVortexGame(2, 2, 1, 4), 'next' => [function (TacGamedata $gd) {
        $ship = $gd->ships[0];
        scFire($gd, $ship, scSystem($ship, 'JumpEngine'), $ship, JumpEngine::MAINTAIN_MODE);
    }]],
    'gate-hold-runs-out' => ['game' => function () {
        $gd = scGame(2, [['JumpgateCapital', 1, 0, 0, 0, 0], ['Omega', 1, 2, 0, 3, 0], ['SpawnJumpPoint', 1, 1, 0, 0, 0]]);
        [$gate, $ship, $vortex] = $gd->ships;
        $engine = scSystem($gate, 'JumpEngine');
        scNote($gate, $engine, 2, 2, $vortex->id, 'Vortex', '2,-1,');
        scNote($gate, $engine, 2, 2, $vortex->id, 'VortexHold', '2,1');
        return $gd;
    }, 'next' => [fn() => null, fn() => null]],
    'gate-claim-one' => scGateClaims(3, null),
    'gate-claim-contested' => scGateClaims(3, 5),
    'gate-claim-contested-tie' => scGateClaims(4, 4, 3),
];
