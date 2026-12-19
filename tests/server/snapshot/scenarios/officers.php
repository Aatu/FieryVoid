<?php
/* Officers (Officers.php): expert officers bought as enhancement rows (['OFF_...', label, count, ...]), posted at
   onConstructed (pickPosts, apply), and acting where the game runs them: the kill roll of an officer whose post took
   damage through its armour (Criticals: rollKills after Pass 1), the Expert Engineer's and Scavenger's end-of-turn
   repairs (runRepairs, after Pass 2), the shooter's officers in Firing (Laser Technician, Anticipator), a post or
   ship destroyed (out of action next turn: the snapshot's 'officers' list), and the Expert Graviton Controller's
   rotation (rotateGravitic, the gravRotate order, judged as it comes: its answer is the snapshot's 'orderResult').
   An Omega (unit1) and an enemy Omega (unit2) 3 hexes apart, facing each other. */

function scOff(string $id, string $label = 'officer'): array
{
    return [$id, $label, 1, 0, 0, 0];
}

/* $a / $t: officer ids for unit1 (the shooter) and unit2 (the target); $fireAt: null (no fire) or the system name the
   shots are called at ('' for none); $prep readies the game. */
function scOfficers(array $a, array $t, ?string $fireAt = null, ?callable $prep = null): callable
{
    return function () use ($a, $t, $fireAt, $prep) {
        $gd = scGame(2, [['Omega', 1, 0, 0, 0, 5], ['Omega', 2, 3, 0, 3, 5]]);
        [$shooter, $target] = $gd->ships;
        foreach ($a as $id) $shooter->enhancementOptions[] = scOff($id);
        foreach ($t as $id) $target->enhancementOptions[] = scOff($id);
        if ($prep) $prep($gd, $target);
        if ($fireAt !== null) {
            $called = $fireAt !== '' ? scSystem($target, $fireAt)->id : -1;
            foreach ($shooter->systems as $w) {
                if (!($w instanceof Weapon) || $w instanceof RammingAttack || $w->isDestroyed()) continue;
                if (!Mathlib::isInArc(0, $w->startArc, $w->endArc)) continue;
                scFire($gd, $shooter, $w, $target, $w->firingMode, $called);
            }
        }
        return $gd;
    };
}

/* Criticals from turn 1 on unit2 (repairable: a weapon's, the Reactor's, the C&C's), damage on two systems. */
$crits = function ($gd, $t) {
    scCrit($gd, $t, scSystem($t, 'Reactor'), 'OutputReduced1', 1);
    scCrit($gd, $t, scSystem($t, 'CnC'), 'CommunicationsDisrupted', 1);
};
$boxes = function ($gd, $t) {
    scDamage($gd, $t, scSystem($t, 'Reactor'), 1, false, 6);
    scDamage($gd, $t, $t->getStructureSystem(0), 1, false, 10);
};
$engineGone = function ($gd, $t) use ($crits) {
    $crits($gd, $t);
    scDamage($gd, $t, scSystem($t, 'Engine'), 1, true);
};

/* The rotation: an Antoph (gravitic) with $officer, its order sent with no plotted rows (it stands where it began). */
function scGravRotate(?string $officer, bool $twice = false): array
{
    return [
        'game' => function () use ($officer) {
            $gd = scGame(2, [['Antoph', 1, 0, 0, 0, 3], ['Omega', 2, 10, 0, 3, 0]]);
            if ($officer) $gd->ships[0]->enhancementOptions[] = scOff($officer);
            return $gd;
        },
        'orders' => function (TacGamedata $gd, DBManager $db) use ($twice) {
            $r = Officers::rotateGravitic($gd->getShipById(1), $gd, [], $db);
            if ($twice) $r = [$r, Officers::rotateGravitic($gd->getShipById(1), $gd, [], $db)];
            return $r;
        },
    ];
}

/* A Lucky Captain's Firing-phase feat armed this turn, as the load reads his OffLuck note (takeNote -> recordLuckyArm):
   on the shooter (unit1) or the target (unit2). */
function scLucky(int $unitId, string $ability, string $fireAt = ''): array
{
    $t = $unitId === 2 ? ['OFF_LUCK'] : [];
    $a = $unitId === 1 ? ['OFF_LUCK'] : [];
    return ['game' => scOfficers($a, $t, $fireAt), 'loaded' => fn(TacGamedata $gd) => $gd->getShipById($unitId)->recordLuckyArm(2, $ability)];
}

/* A Redline Pilot's flight (unit2, 6 Gamma Starfuries) ordered to dock in an Omega's Hangar (unit1, speed 5) at flight speed
   $flightSpeed (thrust 12): rollRedlineLandings in Firing (a d20 against the excess: a crash rams the carrier), the
   dock at the end of the turn. */
function scRedline(int $flightSpeed, bool $officer = true): callable
{
    return function () use ($flightSpeed, $officer) {
        $gd = scGame(2, [['Omega', 1, 0, 0, 0, 5], ['GammaStarfury', 1, 0, 0, 0, $flightSpeed, 6], ['Omega', 2, 20, 0, 3, 0]]);
        [$carrier, $flight] = $gd->ships;
        if ($officer) $flight->enhancementOptions[] = scOff('OFF_REDL');
        scNote($carrier, scSystem($carrier, 'Hangar'), 2, 2, 'hangarDockOrder', 'hangarDockOrder', json_encode([['flightId' => 2, 'count' => 6]]));
        return $gd;
    };
}

return [
    'engineer-repairs-critical' => scOfficers([], ['OFF_ENG'], null, $crits),
    'engineer-nothing-to-repair' => scOfficers([], ['OFF_ENG'], null, $boxes),
    'engineer-post-destroyed' => scOfficers([], ['OFF_ENG'], null, $engineGone),
    'scavenger-repairs-critical' => scOfficers([], ['OFF_SCAV'], null, $crits),
    'scavenger-repairs-boxes' => scOfficers([], ['OFF_SCAV'], null, $boxes),
    'helmsman-post-shot-at' => scOfficers([], ['OFF_HELM'], 'CnC'),
    'engineer-post-shot-at' => scOfficers([], ['OFF_ENG'], 'Engine', $crits),
    'technician-post-shot-at' => scOfficers([], ['OFF_TECH', 'OFF_SECU'], 'Reactor'),
    'officer-ship-destroyed' => scOfficers([], ['OFF_ENG'], '', function ($gd, $t) use ($crits) {
        $crits($gd, $t);
        scDamage($gd, $t, $t->getStructureSystem(0), 2, true);
    }),
    'shooter-laser-technician' => scOfficers(['OFF_LASR'], [], ''),
    'shooter-anticipator' => scOfficers(['OFF_ANTI'], [], ''),
    'shooter-several-officers' => scOfficers(['OFF_HELM', 'OFF_TECH', 'OFF_ELINT', 'OFF_LASR'], ['OFF_SECU'], ''),
    /* The post shot at on turn 2, the officers as the next load finds them on turn 3 (a kill note, a destroyed post). */
    'officers-next-turn' => ['game' => scOfficers([], ['OFF_HELM', 'OFF_ENG'], 'Engine', $crits), 'next' => [function (TacGamedata $gd) {
        $gd->ships[1]->enhancementOptions[] = scOff('OFF_HELM');
        $gd->ships[1]->enhancementOptions[] = scOff('OFF_ENG');
    }]],
    'lucky-reroll' => scLucky(1, 'reroll'),
    'lucky-sure-shot' => scLucky(1, 'sure', 'CnC'),
    'lucky-dodge' => scLucky(2, 'dodge'),
    'lucky-escape' => scLucky(2, 'escape', 'Reactor'),
    'redline-landing-in-tolerance' => scRedline(17),
    'redline-landing-beyond' => scRedline(22),
    'redline-landing-far-beyond' => scRedline(30),
    'no-redline-speed-gap' => scRedline(22, false),
    'graviton-rotate' => scGravRotate('OFF_GRAV'),
    'graviton-rotate-twice' => scGravRotate('OFF_GRAV', true),
    'graviton-rotate-no-officer' => scGravRotate(null),
];
