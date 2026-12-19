<?php
/* Hook-only systems (tools/coverage/COVERAGE.md "Fielded but never used": nothing the CPU plays, only damage hooks
   and getters - testCritical, addCritical, onDamagedSystem, the shields' defensive mods, criticalPhaseEffects): the
   ship carrying one (unit2) shot at by an Omega (unit1, every weapon that bears, a called shot at the system) and a Gamma Starfury flight in its hex (unit3: fighters under a shield), so the hooks run as
   they do in play. Some start with the system or the ship already damaged (a 'prep'), for the Critical-phase hooks
   (SubReactorUniversal, SecondaryCnC, ShadowPilot, CoopStructureSelfRepair, HkControlNode). */

/* unit2 a $host at (3,0) facing the Omega; $system the one to call shots at (null: none); $prep readies unit2. */
function scHook(string $host, ?string $system, ?callable $prep = null, bool $flight = true): callable
{
    return function () use ($host, $system, $prep, $flight) {
        $units = [['Omega', 1, 0, 0, 0, 5], [$host, 2, 3, 0, 3, 5]];
        if ($flight) $units[] = ['GammaStarfury', 1, 3, 0, 0, 5];
        $gd = scGame(2, $units);
        [$a, $t] = $gd->ships;
        $called = $system ? scSystem($t, $system) : null;
        if ($prep) $prep($gd, $t);
        foreach ($a->systems as $w) {
            if (!($w instanceof Weapon) || $w instanceof RammingAttack || $w->isDestroyed()) continue;
            if (!Mathlib::isInArc(0, $w->startArc, $w->endArc)) continue; //the target is dead ahead
            scFire($gd, $a, $w, $t, $w->firingMode, $called ? $called->id : -1);
        }
        if ($flight) foreach ($gd->ships[2]->systems as $f) if ($f instanceof Fighter) foreach ($f->systems as $w) {
            if ($w instanceof Weapon && !($w instanceof RammingAttack) && !($w instanceof FighterMissileRack)) scFire($gd, $gd->ships[2], $w, $t, $w->firingMode);
        }
        return $gd;
    };
}

/* Earlier damage on unit2's $name (destroyed, or $amount boxes). */
function scHurt(string $name, bool $destroy = true, int $amount = 0, int $nth = 0): callable
{
    return fn($gd, $t) => scDamage($gd, $t, scSystem($t, $name, $nth), 1, $destroy, $amount);
}

return [
    'absorbtion-shield' => scHook('DrakhHeavyRaider', 'AbsorbtionShield'),
    'gravitic-thruster' => scHook('DrakhTanker', 'GraviticThruster'),
    'invulnerable-thruster' => scHook('DrakhMobileDefensePlatform', 'InvulnerableThruster'),
    'connection-strut' => scHook('GromeTelgarAM', 'ConnectionStrut'),
    'fighter-rail' => scHook('StrikeCarrier', 'FighterRail'),
    'flag-bridge' => scHook('Nitratha', 'FlagBridge'),
    'gravitic-shield' => scHook('Lyata', 'GraviticShield'),
    'mag-gravitic-thruster' => scHook('ShipBattlehex', 'MagGraviticThruster'),
    'mindrider-thruster' => scHook('Consortium', 'MindriderThruster'),
    'thought-shield' => scHook('Consortium', 'ThoughtShieldGenerator'),
    'secondary-cnc' => scHook('Consortium', 'SecondaryCnC', scHurt('CnC')),
    'sw-ray-shield' => scHook('swNebulonB2Frigate', 'SWRayShield'),
    'shadow-pilot' => scHook('ShadowCarrierPrimordial', 'ShadowPilot', scHurt('ShadowPilot', false, 3)),
    'sub-reactor' => scHook('CircasianTaryn', 'SubReactorUniversal', scHurt('SubReactorUniversal', false, 10), false),
    'sub-reactor-destroyed' => scHook('CircasianTaryn', 'SubReactorUniversal', scHurt('SubReactorUniversal'), false),
    'thirdspace-shield' => scHook('ThirdspaceCarrier', 'ThirdspaceShieldGenerator'),
    'trek-shield' => scHook('VulcanShran', 'TrekShieldProjector'),
    /* Every projector destroyed earlier: the projections take fire but none regenerates at the end of the turn
       (TrekShieldProjection::criticalPhaseEffects with no active projector - the shield does not fall either). */
    'trek-shield-no-projectors' => scHook('VulcanShran', 'TrekShieldProjection', function ($gd, $t) {
        foreach (scAllSystems($t) as $s) if ($s instanceof TrekShieldProjector) scDamage($gd, $t, $s, 1, true);
    }),
    'em-shield' => scHook('Pelta', 'EMShield'),
    'coop-structure-repair' => scHook('triadLesserTriumviron', null, fn($gd, $t) => scDamage($gd, $t, $t->getStructureSystem(0), 1, false, 6)),
    /* Cooperative repair: the Triad (unit1) undamaged, friends in range with damaged structure (an Omega, a flight
       with a damaged fighter, a Hyperion with its primary structure gone, which it may not help) and one out of range. */
    'coop-structure-repair-friends' => function () {
        $gd = scGame(2, [['triadLesserTriumviron', 1, 0, 0, 0, 0], ['Omega', 1, 2, 0, 0, 0], ['GammaStarfury', 1, 1, 0, 0, 0],
            ['Hyperion', 1, 3, 0, 0, 0], ['Omega', 1, 9, 0, 0, 0], ['Omega', 2, 20, 0, 3, 0]]);
        [, $omega, $flight, $hyperion, $far] = $gd->ships;
        scDamage($gd, $omega, $omega->getStructureSystem(1), 1, true);
        scDamage($gd, $omega, $omega->getStructureSystem(0), 1, false, 7);
        scDamage($gd, $flight, $flight->systems[1], 1, false, 3);
        scDamage($gd, $hyperion, $hyperion->getStructureSystem(0), 1, true);
        scDamage($gd, $far, $far->getStructureSystem(0), 1, false, 5);
        return $gd;
    },
    'hk-control-node' => scHook('QomYominAuxCarrier', 'HkControlNode', scHurt('HkControlNode', false, 2)),
];
