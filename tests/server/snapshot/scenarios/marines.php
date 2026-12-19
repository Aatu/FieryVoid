<?php
/* Marines: delivery by a breaching pod flight (Marines::onDamagedSystem, the three missions) and the missions resolved
   at end of turn (ShipSystem::criticalPhaseEffects: doCaptureMission / checkShipCaptured, doWreakHavocMission,
   doSabotageMission / sabotageTargetsLost, doRescueMission, returnMarines). unit1 is the pod flight (player 1),
   unit2 the boarded ship (player 2), in the same hex. */

/* A pod flight and its target in one hex; the pod's first $n Marines fire in $mode (at $called, a system id, if given). */
function scMarinesDelivery(string $target, int $mode, int $n = 2, ?string $called = null, ?callable $more = null): callable
{
    return function () use ($target, $mode, $n, $called, $more) {
        $gd = scGame(1, [['breachingpodhyach', 1, 0, 0, 0, 5], [$target, 2, 0, 0, 3, 5]]);
        [$pod, $ship] = $gd->ships;
        $calledId = $called === null ? -1 : scSystem($ship, $called)->id;
        foreach (array_slice(scFlightMarines($pod), 0, $n) as $m) scFire($gd, $pod, $m, $ship, $mode, $calledId);
        if ($more) $more($gd, $pod, $ship);
        return $gd;
    };
}

/* Turn $turn: the pod attached to section 1 of the target, which carries the given parties (critical class => system
   name, the party aboard since $since). $more($gd, $pod, $ship) adds the rest. */
function scMarinesAboard(string $target, array $parties, int $turn = 2, int $since = 2, ?callable $more = null): callable
{
    return function () use ($target, $parties, $turn, $since, $more) {
        $gd = scGame($turn, [['breachingpodhyach', 1, 0, 0, 0, 5], [$target, 2, 0, 0, 3, 5]]);
        [$pod, $ship] = $gd->ships;
        scAttach($pod, $ship, 1);
        foreach ($parties as [$crit, $system]) scCrit($gd, $ship, scSystem($ship, $system), $crit, $since, 0, scPod($pod));
        if ($more) $more($gd, $pod, $ship);
        return $gd;
    };
}

$captured = function ($gd, $pod, $ship) { scCrit($gd, $ship, scSystem($ship, 'CnC'), 'ShipDisabled', 1); };
/* The pod gone from the hull (no pod free to take a party back), and the ship captured on turn $when. */
$capturedNoPod = fn(int $when) => function ($gd, $pod, $ship) use ($when) {
    scCrit($gd, $ship, scSystem($ship, 'CnC'), 'ShipDisabled', $when);
    $pod->attached = []; $ship->hasAttached = [];
};
$noDefenders = function ($gd, $pod, $ship) {
    $cnc = scSystem($ship, 'CnC');
    for ($i = $ship->howManyMarines(); $i > 0; $i--) scCrit($gd, $ship, $cnc, 'DefenderLost', 1);
};

return [
    'deliver-capture' => scMarinesDelivery('Omega', 1),
    'deliver-sabotage-called' => scMarinesDelivery('Omega', 2, 2, 'heavyLaser'),
    'deliver-sabotage-general' => scMarinesDelivery('Omega', 2, 1),
    'deliver-rescue' => scMarinesDelivery('Omega', 3, 1),
    'deliver-narn-defends' => scMarinesDelivery('GQuan', 1, 1),
    'deliver-to-captured' => scMarinesDelivery('Tethys', 1, 1, null, $captured),
    'capture-two-parties' => scMarinesAboard('Tethys', [['CaptureShip', 'CnC'], ['CaptureShipElite', 'CnC']]),
    'capture-vs-capital' => scMarinesAboard('Omega', [['CaptureShip', 'CnC']]),
    'capture-no-defenders' => scMarinesAboard('Tethys', [['CaptureShip', 'CnC'], ['Sabotage', 'mediumPulse'], ['RescueMission', 'CnC']], 2, 2, $noDefenders),
    'capture-already-captured' => scMarinesAboard('Tethys', [['CaptureShip', 'CnC']], 2, 2, $captured),
    'wreak-havoc' => scMarinesAboard('Omega', [['Sabotage', 'CnC']]),
    'wreak-havoc-elite-long' => scMarinesAboard('Tethys', [['SabotageElite', 'CnC']], 6, 2),
    'wreak-havoc-narn' => scMarinesAboard('GQuan', [['Sabotage', 'CnC']]),
    /* Roll 1 (damage to a random primary system) forced - an elite party (-1) against a very Poor Crew (-9): the roll is 0 -
       with the C&C down to 1 box. The damage is the d6, capped by the HIT system's boxes (until 2026-12-19 by the C&C's). */
    'wreak-havoc-damage-damaged-cnc' => scMarinesAboard('Omega', [['SabotageElite', 'CnC']], 2, 2, function ($gd, $pod, $ship) {
        $ship->enhancementOptions = [['POOR_CREW', 'Poor Crew', 9, 9, 0, 0]];
        $cnc = scSystem($ship, 'CnC');
        scDamage($gd, $ship, $cnc, 1, false, $cnc->maxhealth - 1);
    }),
    'sabotage-weapon' => scMarinesAboard('Omega', [['Sabotage', 'heavyLaser']]),
    'sabotage-elite-small-system' => scMarinesAboard('Tethys', [['SabotageElite', 'lightPulse']]),
    'sabotage-target-destroyed' => scMarinesAboard('Omega', [['Sabotage', 'heavyLaser']], 2, 2,
        function ($gd, $pod, $ship) { scDamage($gd, $ship, scSystem($ship, 'heavyLaser'), 1, true); }),
    'sabotage-target-destroyed-no-pod' => function () {
        //no pod attached any more: the party goes on to Wreak Havoc on the C&C
        $gd = scGame(2, [['breachingpodhyach', 1, 3, 0, 0, 5], ['Omega', 2, 0, 0, 3, 5]]);
        [$pod, $ship] = $gd->ships;
        $laser = scSystem($ship, 'heavyLaser');
        scCrit($gd, $ship, $laser, 'Sabotage', 2, 0, scPod($pod));
        scDamage($gd, $ship, $laser, 1, true);
        return $gd;
    },
    'rescue' => scMarinesAboard('Omega', [['RescueMission', 'CnC']]),
    'rescue-elite-late' => scMarinesAboard('Tethys', [['RescueMissionElite', 'CnC']], 5, 2),
    'rescue-captured' => scMarinesAboard('Tethys', [['RescueMission', 'CnC']], 2, 2, $captured),
    /* No pod free: the party stays aboard; the note comes once, on the capture turn (until 2026-12-19 it came every turn). */
    'rescue-captured-no-pod' => scMarinesAboard('Tethys', [['RescueMission', 'CnC']], 2, 2, $capturedNoPod(1)),
    'rescue-captured-this-turn-no-pod' => scMarinesAboard('Tethys', [['RescueMission', 'CnC']], 2, 2, $capturedNoPod(2)),
];
