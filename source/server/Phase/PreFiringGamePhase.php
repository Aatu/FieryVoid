<?php declare(strict_types=1);

class PreFiringGamePhase implements Phase
{
    public function advance(TacGamedata $gameData, DBManager $dbManager): void
    {
        $dbManager->updateGamedata($gameData);

        $servergamedata = $dbManager->getTacGamedata($gameData->forPlayer, $gameData->id);
        Firing::preparePreFiring($servergamedata); //Calculate base hit first / Ramming Attack systems checks for collisions and skindancing
        Firing::firePreFiringWeapons($servergamedata);


		foreach ($servergamedata->ships as $currShip){ //generate system-specific information if necessary
			$currShip->generateIndividualNotes($servergamedata, $dbManager);
		}		
		foreach ($servergamedata->ships as $currShip){ //save system-specific information if necessary (separate loop - generate for all, THEN save for all!
			$currShip->saveIndividualNotes($dbManager);
		}
		

        $dbManager->submitFireorders($servergamedata->id, $servergamedata->getNewFireOrders(), $servergamedata->turn, 5); //Picks up any new firing orders from beforePreFiringOrderResolution()
        $dbManager->updateFireOrders($servergamedata->getUpdatedFireOrders());

        $dbManager->submitDamages($servergamedata->id, $servergamedata->turn, $servergamedata->getNewDamages());
        //Criticals raised while resolving this phase - by damage (eg. MissileLost, a fighter shedding a
        //missile to a collision) or otherwise - were silently dropped before. Only new ones are written, as
        //in the Fire Phase; the damage-driven critical ROLLS still happen once, in the Fire Phase.
        $dbManager->submitCriticals($servergamedata->id, $servergamedata->getUpdatedCriticals(), $servergamedata->turn);

        $gameData->setPhase(3);
        $gameData->setActiveship(-1);
        $dbManager->updateGamedata($gameData);
        $dbManager->setPlayersWaitingStatusInGame($gameData->id, false);

        foreach($gameData->slots as $slot){
            $minTurnDeploy = $gameData->getMinTurnDeployedSlot($slot->slot, $slot->depavailable);
            if($minTurnDeploy > $gameData->turn || ($slot->surrendered !== null && $slot->surrendered <= $gameData->turn)){ //Slot has no units deployed or has surrendered.
                $dbManager->updatePlayerSlotPhase($gameData->id, $slot->playerid, $slot->slot, 3, $gameData->turn);
            }     
        }        
         
    }

    public function process(TacGamedata $gameData, DBManager $dbManager, Array $ships): bool
    {
        foreach ($ships as $ship){
            if ($ship->userid != $gameData->forPlayer)
                continue;

            if ($ship->isDestroyed())
                continue;

            /* //We are not moving Combat Pivot to Pre-Firing yet.
            if (Movement::validateMovement($gameData, $ship)){
                if (count($ship->movement)>0)
                    $dbManager->submitMovement($gameData->id, $ship->id, $gameData->turn, $ship->movement);
            }
            */

            if (Firing::validateFireOrders($ship->getAllFireOrders(), $gameData)){
                $dbManager->submitFireorders($gameData->id, $ship->getAllFireOrders(), $gameData->turn, $gameData->phase);
            }
            //Not boosting in Pre-Firing...yet
            /*
            $powers = array();
            //Can now boost Fighter Systems, so look for this.
            if($ship instanceof FighterFlight){                
                foreach($ship->systems as $ftr) foreach($ftr->systems as $ftrsys){                   
                    if (is_array($ftrsys->boostOtherPhases) && in_array($gameData->phase, $ftrsys->boostOtherPhases)) {  //Prevent duplication                   
                        if (!empty($ftrsys->power)) {                            
                            // Peel off the last entry so we can save it later
                            $lastPower = array_pop($ftrsys->power);

                            // Remove any power entries saved during Initial Orders
                            $ftrsys->removePowerEntriesForTurn($gameData);

                            // Put the last entry back if you still want it in $system->power
                            $ftrsys->power[] = $lastPower;
                        }
                        $powers = array_merge($powers, $ftrsys->power);
                        $ftrsys->doIndividualNotesTransferGD($gameData);                           
                    }                 
                }
            }else{
                foreach ($ship->systems as $system){
                    if (is_array($system->boostOtherPhases) && in_array($gameData->phase, $system->boostOtherPhases)) {  //Prevent duplication
                        if (!empty($system->power)) {
                            // Peel off the last entry so we can save it later
                            $lastPower = array_pop($system->power);

                            // Remove any power entries saved during Initial Orders
                            $system->removePowerEntriesForTurn($gameData);

                            // Put the last entry back if you still want it in $system->power
                            $system->power[] = $lastPower;
                        }
                        $powers = array_merge($powers, $system->power);
                        $system->doIndividualNotesTransferGD($gameData);                      
                    }                   
                }
            }
                                    
            $dbManager->submitPower($gameData->id, $gameData->turn, $powers);
            */
        }		

        /* WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.8, Stage 10B) - EW points an EW Detector
           let this fleet hold back from Initial Orders, spent now. OUTSIDE the per-ship loop above
           because it re-derives the budget SERVER-side and collects the fleet's detectors ONCE for
           the whole POST rather than once per ship. It reloads nothing - $gameData already IS the
           authoritative load - and returns without touching the database at all in any game with no
           EW Detector in it. */
        EW::submitLateEw($gameData, $dbManager, $ships);

        $dbManager->updatePlayerStatus($gameData->id, $gameData->forPlayer, $gameData->phase, $gameData->turn);
        $dbManager->setPlayerWaitingStatus($gameData->forPlayer, $gameData->id, true);
        
        return true;
    }
}
