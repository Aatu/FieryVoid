<?php
/* Ramming (RammingAttack): a declared ram in the Firing phase (an Omega, unit1, at another in its hex: intact,
   destroyed, jumped out to hyperspace; a shuttle flight's fighters ramming), Pre-Firing's automatic rams into an
   Enormous unit (a Circasian Taryn starbase): a ship that cannot skin-dance, a shuttle flight skin-dancing
   (getSkinDancingResult: success / aborted on the d20, failed at high speed, too slow), the Firing phase's ram on a
   failed attach (Firing::createFailedAttachRamOrders: a breaching pod and a Claweagle that never attached, a pod
   whose marines attach to the base), and a meteor swarm entered by an Omega with declared meteor defence
   (resolveMeteors / defendAgainstMeteor). */

/* unit1 (Omega, or a flight) declares a ram (an order with its DB id, as a declared one loads) at unit2 (an Omega) in its hex; $prep readies the target. */
function scRam(string $shooter = 'Omega', ?callable $prep = null): callable
{
    return function () use ($shooter, $prep) {
        $gd = scGame(2, [[$shooter, 1, 0, 0, 0, 6], ['Omega', 2, 0, 0, 3, 4]]);
        [$a, $b] = $gd->ships;
        if ($prep) $prep($gd, $b);
        if ($a instanceof FighterFlight) {
            foreach ($a->systems as $f) foreach ($f->systems as $s) if ($s instanceof RammingAttack) scFire($gd, $a, $s, $b, 1)->id = ++$GLOBALS['scenarioIds'];
        } else {
            scFire($gd, $a, scSystem($a, 'RammingAttack'), $b, 1)->id = ++$GLOBALS['scenarioIds']; //declared earlier: a DB id
        }
        return $gd;
    };
}

/* unit1 in the hex of a Taryn starbase (unit2, Enormous) at $speed, Pre-Firing first; $more adds orders. */
function scEnormousHex(string $unit, int $speed, ?callable $more = null): array
{
    return ['preFiring' => true, 'game' => function () use ($unit, $speed, $more) {
        $gd = scGame(2, [[$unit, 1, 0, 0, 0, $speed], ['CircasianTaryn', 2, 0, 0, 0, 0]]);
        if ($more) $more($gd, ...$gd->ships);
        return $gd;
    }];
}

/* An Omega (unit1) moving from (-1,0) into a meteor swarm's hex (unit2, at 0,0) at $speed; with $defend, every
   weapon able to intercept declares meteor defence (one gun each), as Initial Orders saves it. */
function scMeteor(int $speed, bool $defend): array
{
    return ['preFiring' => true, 'game' => function () use ($speed, $defend) {
        $gd = scGame(2, [['Omega', 1, -1, 0, 0, $speed], ['MeteorSwarm', 2, 0, 0, 0, 0]]);
        [$ship, $swarm] = $gd->ships;
        $swarm->userid = -5; //generated terrain
        scPath($ship, 2, [[0, 0]]);
        if ($defend) foreach ($ship->systems as $w) {
            if (!($w instanceof Weapon) || $w->intercept <= 0) continue;
            $o = new FireOrder(-1, 'meteorDefence', $ship->id, -1, $w->id, -1, 2, $w->firingMode, 0, 0, 1, 0, 0, 0, 0, null, -1);
            $w->setFireOrder($o);
        }
        return $gd;
    }];
}

$destroyed = fn($gd, $b) => scDamage($gd, $b, $b->getStructureSystem(0), 1, true);
$jumped = function ($gd, $b) {
    $s = $b->getStructureSystem(0);
    $s->damage[] = new DamageEntry(++$GLOBALS['scenarioIds'], $b->id, 1, 1, $s->id, $s->getRemainingHealth(), 0, 0, -1, true, false, '', 'HyperspaceJump');
};

return [
    'ram-ship' => scRam(),
    'ram-destroyed-target' => scRam('Omega', $destroyed),
    'ram-jumped-target' => scRam('Omega', $jumped),
    'ram-flight' => scRam('Shuttle'),
    'auto-ram-ship' => scEnormousHex('Omega', 5),
    'skin-dance' => scEnormousHex('Shuttle', 5),
    'skin-dance-fast' => scEnormousHex('Shuttle', 16),
    'skin-dance-still' => scEnormousHex('Shuttle', 0),
    'failed-attach-pod' => scEnormousHex('breachingpodhyach', 5),
    'failed-attach-claw' => scEnormousHex('Claweagle', 5),
    'attach-base-pod' => scEnormousHex('breachingpodhyach', 5, function ($gd, $pod, $base) {
        foreach (array_slice(scFlightMarines($pod), 0, 1) as $m) scFire($gd, $pod, $m, $base, 1);
    }),
    'meteor' => scMeteor(6, false),
    'meteor-defended' => scMeteor(6, true),
    'meteor-slow-defended' => scMeteor(2, true),
];
