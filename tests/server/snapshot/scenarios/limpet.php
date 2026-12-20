<?php
/* Limpet Bore: a bore attached to a system (the LimpetBore critical LimpetBoreTorpedo places) tries to blow up at end
   of turn (ShipSystem::doLimpetBore): its chance grows each turn it stays on, and after four failed turns it drops off. */

function scLimpet(string $target, string $system, int $turn, int $since): callable
{
    return function () use ($target, $system, $turn, $since) {
        $gd = scGame($turn, [['Fenja', 1, 4, 0, 0, 5], [$target, 2, 0, 0, 0, 5]]);
        $ship = $gd->ships[1];
        scCrit($gd, $ship, scSystem($ship, $system), 'LimpetBore', $since);
        return $gd;
    };
}

return [
    'limpet-first-turn' => scLimpet('Omega', 'heavyLaser', 2, 2),
    'limpet-third-turn' => scLimpet('Omega', 'scanner', 4, 2),
    'limpet-last-turn' => scLimpet('Omega', 'heavyPulse', 6, 2),
    'limpet-small-system' => scLimpet('Tethys', 'lightPulse', 3, 2),
    'limpet-not-yet-active' => scLimpet('Omega', 'engine', 2, 3),
];
