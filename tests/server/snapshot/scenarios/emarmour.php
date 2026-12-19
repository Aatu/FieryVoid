<?php
/* Electromagnetic weapons that treat armour as 1 point lower, except against EM-resistant targets (Advanced Armor or
   a mine), which keep their full armour. Until 2026-12-19 NexusLightChargeCannon and NexusChargeCannon returned an
   undefined $armor for those targets: a warning that Manager's error handler turns into an exception, so the
   firing could not resolve (it stalled a smoke game). NexusChargeCannon is on no ship; the light one is on the
   Qom Yomin and Makar ships.

   unit1 (a Makar Sraeloon Refit 2 Rail, two 360-degree Light Charge Cannons) fires only those at unit2 ($target,
   at (3,0) facing it). Compare the damage entries' armour: Advanced Armor full, the Omega 1 lower. */

function scChargeCannonAt(string $target): callable
{
    return function () use ($target) {
        $gd = scGame(2, [['MakarSraeloonRefit2Rail', 1, 0, 0, 0, 5], [$target, 2, 3, 0, 3, 5]]);
        [$a, $t] = $gd->ships;
        foreach ($a->systems as $w) {
            if ($w instanceof NexusLightChargeCannon && !$w->isDestroyed()) scFire($gd, $a, $w, $t, $w->firingMode);
        }
        return $gd;
    };
}

return [
    'light-charge-cannon-vs-advanced-armor' => scChargeCannonAt('ShadowDestroyer'),
    'light-charge-cannon-vs-omega' => scChargeCannonAt('Omega'),
];
