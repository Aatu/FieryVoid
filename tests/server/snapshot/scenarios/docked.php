<?php
/* Docked units (HangarOps): a Gamma Starfury flight (unit2) docked in an Omega's Hangar (unit1), its 'hangarUsage'
   note loaded as the carrier's Hangar keeps it, the racks' missiles spent, a reload pool (HANG_ORD) bought. Hangar::criticalPhaseEffects ->
   HangarOps::serviceDockedFlights -> FighterMissileRack::whileDocked reloads a flight that has been docked a full
   turn and not one that docked this turn; over two turns the reload comes on the second. A carrier destroyed with
   the flight inside (processCarrierDestructionEscapes). The other whileDocked reloads: a breaching pod's spent
   Marines (Marines::whileDocked) and a High Templar's empty AmmoMagazine with an AMMO_FB load bought
   (AmmoMagazine::whileDocked). A Scribe docked in a Traveler's Docking Bay ('bayShipsDocked' note), damaged and with a
   critical from an earlier turn, repaired by the Traveler's SelfRepair (gatherDockedUnitRepairs, then
   HangarOps::runDockedShipsSelfRepair), and one docked this turn. */

function scDocked(int $turn, int $dockedTurn, int $missiles = 0, bool $carrierDies = false, int $pool = 20,
    string $class = 'GammaStarfury', ?callable $prep = null): TacGamedata
{
    $gd = scGame($turn, [['Omega', 1, 0, 0, 0, 0], [$class, 1, 0, 0, 0, 0], ['Omega', 2, 12, 0, 3, 0]]);
    [$carrier, $flight] = $gd->ships;
    $hangar = scSystem($carrier, 'Hangar');
    if ($pool) $carrier->enhancementOptions[] = ['HANG_ORD', 'Hangar ordnance', $pool, 0, 0, 0]; //the reload pool bought
    $entry = ['phpclass' => 'GammaStarfury', 'name' => $flight->name, 'flightSize' => count($flight->systems),
        'hangarType' => 'fighters', 'dockedTurn' => $dockedTurn, 'dockedFlightId' => $flight->id];
    scNote($carrier, $hangar, $dockedTurn, 4, 'hangarUsage', 'hangarUsage', json_encode([$entry]));
    $flight->removed = true;
    foreach ($flight->systems as $fighter) {
        foreach ($fighter->systems as $s) if ($s instanceof FighterMissileRack) foreach (array_keys($s->missileArray) as $mode) $s->setAmmo($mode, $missiles);
    }
    if ($carrierDies) scDamage($gd, $carrier, $carrier->getStructureSystem(0), $turn, true);
    if ($prep) $prep($gd, $flight);
    return $gd;
}

/* A Scribe (unit2) docked on $dockedTurn in a Traveler's (unit1) Docking Bay, the game at turn 3: its structure and
   C&C damaged on turn 1, a Communications Disrupted critical on the C&C from turn 1. */
function scBayShip(int $dockedTurn): TacGamedata
{
    $gd = scGame(3, [['Traveler', 1, 0, 0, 0, 0], ['Scribe', 1, 0, 0, 0, 0], ['Omega', 2, 12, 0, 3, 0]]);
    [$traveler, $scribe] = $gd->ships;
    $bay = null;
    foreach ($traveler->systems as $s) if (!empty($s->isDockingBay)) $bay = $s;
    $entry = ['shipId' => $scribe->id, 'phpclass' => 'Scribe', 'boxes' => 1, 'dockTurn' => $dockedTurn];
    scNote($traveler, $bay, $dockedTurn, 4, 'bayShipsDocked', 'bayShipsDocked', json_encode([$entry]));
    $scribe->removed = true;
    $scribe->removedTurn = $dockedTurn;
    scDamage($gd, $scribe, $scribe->getStructureSystem(0), 1, false, 4);
    $cnc = scSystem($scribe, 'CnC');
    scDamage($gd, $scribe, $cnc, 1, false, 2);
    scCrit($gd, $scribe, $cnc, 'CommunicationsDisrupted', 1);
    return $gd;
}

/* Spent marines; $pool marines bought for the carrier's reload pool (MAR_CONT). */
$emptyMarines = fn(int $pool) => function ($gd, $pod) use ($pool) {
    if ($pool) $gd->ships[0]->enhancementOptions[] = ['MAR_CONT', 'Marine contingent', $pool, 0, 0, 0];
    foreach (scFlightMarines($pod) as $m) $m->ammunition = 0;
};
/* An AMMO_FB load of 2 bought; the rounds spent once the load has filled the magazine. */
$buyMissiles = fn($gd, $flight) => $flight->enhancementOptions[] = ['AMMO_FB', 'Basic Fighter Missile', 2, 0, 0, 0];
$spendMissiles = function ($gd) {
    foreach (scAllSystems($gd->getShipById(2)) as $s) if ($s instanceof AmmoMagazine) foreach (array_keys($s->ammoCountArray) as $k) $s->ammoCountArray[$k] = 0;
};

return [
    'docked-full-turn-reload' => fn() => scDocked(3, 2),
    'docked-this-turn-no-reload' => fn() => scDocked(3, 3),
    'docked-no-reload-pool' => fn() => scDocked(3, 2, 0, false, 0),
    'docked-racks-full' => fn() => scDocked(3, 2, 99),
    /* Turn 2 docks (no reload), turn 3 reloads. The pool and the missiles are not notes: put back as the
       enhancement and ammunition rows load them (unchanged on turn 2). */
    'docked-two-turns' => ['game' => fn() => scDocked(2, 2), 'next' => [function (TacGamedata $gd) {
        [$carrier, $flight] = $gd->ships;
        $carrier->enhancementOptions[] = ['HANG_ORD', 'Hangar ordnance', 20, 0, 0, 0];
        $flight->removed = true;
        foreach ($flight->systems as $fighter) foreach ($fighter->systems as $s) if ($s instanceof FighterMissileRack) $s->setAmmo(1, 0);
    }]],
    'carrier-destroyed-flight-inside' => fn() => scDocked(3, 2, 0, true),
    'docked-marines-reload' => fn() => scDocked(3, 2, 0, false, 0, 'breachingpodhyach', $emptyMarines(4)),
    'docked-marines-no-pool' => fn() => scDocked(3, 2, 0, false, 0, 'breachingpodhyach', $emptyMarines(0)),
    'docked-magazine-reload' => ['loaded' => $spendMissiles, 'game' => fn() => scDocked(3, 2, 0, false, 20, 'HighTemplarAM', $buyMissiles)],
    'docked-magazine-no-pool' => ['loaded' => $spendMissiles, 'game' => fn() => scDocked(3, 2, 0, false, 0, 'HighTemplarAM', $buyMissiles)],
    'bay-ship-self-repair' => fn() => scBayShip(2),
    'bay-ship-docked-this-turn' => fn() => scBayShip(3),
];
