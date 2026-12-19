<?php
/* Docked units (HangarOps): a Gamma Starfury flight (unit2) docked in an Omega's Hangar (unit1), its 'hangarUsage'
   note loaded as the carrier's Hangar keeps it, the racks' missiles spent, a reload pool (HANG_ORD) bought. Hangar::criticalPhaseEffects ->
   HangarOps::serviceDockedFlights -> FighterMissileRack::whileDocked reloads a flight that has been docked a full
   turn and not one that docked this turn; over two turns the reload comes on the second. A carrier destroyed with
   the flight inside (processCarrierDestructionEscapes). */

function scDocked(int $turn, int $dockedTurn, int $missiles = 0, bool $carrierDies = false, int $pool = 20): TacGamedata
{
    $gd = scGame($turn, [['Omega', 1, 0, 0, 0, 0], ['GammaStarfury', 1, 0, 0, 0, 0], ['Omega', 2, 12, 0, 3, 0]]);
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
    return $gd;
}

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
];
