<?php
/* Grappling Claw (Drazi Claweagle, unit1) against a ship in its hex (unit2): attaching and delivering marines
   (GrapplingClaw::calculateHitBase / onDamagedSystem), and a destroyed claw handing its marines to the other one
   (criticalPhaseEffects / exchangeMarines). */

function scClaw(string $target, int $mode, bool $attached = false, ?string $called = null): callable
{
    return function () use ($target, $mode, $attached, $called) {
        $gd = scGame(1, [['Claweagle', 1, 0, 0, 0, 5], [$target, 2, 0, 0, 0, 5]]);
        [$eagle, $ship] = $gd->ships;
        if ($attached) scAttach($eagle, $ship, 1);
        $calledId = $called === null ? -1 : scSystem($ship, $called)->id;
        scFire($gd, $eagle, scSystem($eagle, 'GrapplingClaw'), $ship, $mode, $calledId);
        return $gd;
    };
}

return [
    'claw-capture' => scClaw('Omega', 1),
    'claw-attached-sabotage' => scClaw('Omega', 2, true, 'heavyLaser'),
    'claw-rescue-small' => scClaw('Tethys', 3),
    /* A posted order at a fighter flight: claws attach to ships only. The page offers no flight (fireControl[0] null);
       the server refuses one (needed 0, a note) - before 2026-12-19 the delivery read a CnC the flight lacks and threw. */
    'claw-at-flight-refused' => scClaw('GammaStarfury', 1),
    'claw-destroyed-exchange' => function () {
        $gd = scGame(2, [['Claweagle', 1, 0, 0, 0, 5], ['Omega', 2, 3, 0, 0, 5]]);
        [$eagle] = $gd->ships;
        scDamage($gd, $eagle, scSystem($eagle, 'GrapplingClaw', 0), 2, true);
        return $gd;
    },
];
