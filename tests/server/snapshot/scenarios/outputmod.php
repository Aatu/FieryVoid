<?php
/* Defensive systems whose hit-chance penalty is their output: a critical that reduces the output must WEAKEN them.
   Criticals store the reduction as a negative outputMod (OutputReduced1 is -1), so getDefensiveHitChangeMod adds it.
   Until 2026-12-19 InterceptorMkI (and so MkII, Prototype, HeavyInterceptorBattery), FlakArray2 and Particleimpeder
   subtracted it, which made a reduced interceptor STRONGER. No hit chart gives these systems an output critical today,
   so the scenarios put one on by hand. Compare the 'needed' of the orders between the intact and reduced runs.

   unit2 (the $host, at (3,0) facing the shooter) is shot at by an Omega (unit1) with every weapon that bears dead
   ahead; $prep readies unit2. */

function scOutputHost(string $host, ?callable $prep = null): callable
{
    return function () use ($host, $prep) {
        $gd = scGame(2, [['Omega', 1, 0, 0, 0, 5], [$host, 2, 3, 0, 3, 5]]);
        [$a, $t] = $gd->ships;
        if ($prep) $prep($gd, $t);
        foreach ($a->systems as $w) {
            if (!($w instanceof Weapon) || $w instanceof RammingAttack || $w->isDestroyed()) continue;
            if (!Mathlib::isInArc(0, $w->startArc, $w->endArc)) continue; //the target is dead ahead
            scFire($gd, $a, $w, $t, $w->firingMode);
        }
        return $gd;
    };
}

/* An $crit on every $class system of unit2, from turn 1. */
function scOutputCrit(string $class, string $crit = 'OutputReduced1'): callable
{
    return function ($gd, $t) use ($class, $crit) {
        foreach ($t->systems as $s) if ($s instanceof $class) scCrit($gd, $t, $s, $crit, 1);
    };
}

return [
    'interceptor-mk2-intact' => scOutputHost('Omega'),
    'interceptor-mk2-reduced' => scOutputHost('Omega', scOutputCrit('InterceptorMkII')),
    'interceptor-mk2-reduced-2' => scOutputHost('Omega', scOutputCrit('InterceptorMkII', 'OutputReduced2')),
    'interceptor-mk1-intact' => scOutputHost('HyperionPulseArmored'),
    'interceptor-mk1-reduced' => scOutputHost('HyperionPulseArmored', scOutputCrit('InterceptorMkI')),
];
