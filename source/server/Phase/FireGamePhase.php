<?php declare(strict_types=1);

class FireGamePhase implements Phase
{
    public function advance(TacGamedata $gameData, DBManager $dbManager): void
    {
        //print("start end");

        $gameData->setPhase(4);
        $gameData->setActiveship(-1);

        $dbManager->updateGamedata($gameData);

        $servergamedata = $dbManager->getTacGamedata($gameData->forPlayer, $gameData->id);
        Firing::prepareFiring($servergamedata, $dbManager); //Marcin Sawicki, October 2017: new approach: calculate base hit chance first!
        Firing::automateIntercept($servergamedata);
        //$dbManager is threaded through so createFailedAttachRamOrders can persist each
        //auto-ram FireOrder immediately (real DB id) before it resolves - see that method.
        Firing::fireWeapons($servergamedata, $dbManager);
        Criticals::setCriticals($servergamedata);

        // JUMP_POINTS_PLAN.md Stage 5: end of turn, after Firing, is when a jump vortex closes -
        // which is what makes one declared closed still usable for the whole of the turn it closes
        // on (plan section 2.3). AFTER setCriticals, deliberately: the jump-failure roll lives in
        // JumpEngine::criticalPhaseEffects and a ship it has just destroyed must read as destroyed
        // here, so its vortex closes with it. The sweep writes its closure notes straight to the
        // DB (Manager::insertIndividualNote) rather than through the generate/save loops below,
        // because it is recording something that has happened, not generating per-ship state.
        JumpEngine::closeExpiredVortices($servergamedata);

        // REINFORCEMENTS_PLAN.md Stage 6/8: every unit riding a jump point EXIT that will still be
        // open next turn is stamped with an arrival turn of turn+1 here, and every unit riding one
        // that will not gets its berth refunded.
        //
        // THE DOORWAY ITSELF NO LONGER FORMS HERE - it forms at the end of INITIAL ORDERS, where
        // the deviation is rolled and the declaration is moved to the hex it landed on, so both
        // players can see where the exit will actually be for the whole of the turn it forms on
        // (user ruling 2026-08-29, plan section 2.3). Only the manifest half stayed behind.
        //
        // ⚠️ AND IT HAD TO STAY BEHIND. This sweep asks "will this doorway still be there NEXT
        // turn", and closeExpiredVortices above is what decides it: a gate on the last turn of its
        // programmed hold, and a ship's one-shot exit on its arrival turn, both close there. Asked
        // an instant earlier the answer is yes in both cases, which would stamp a wave for a turn
        // its doorway does not exist on. See JumpEngine::stampExitManifests.
        //
        // HYPERSPACE_IMPROVEMENTS_PLAN.md STAGE H6 - the wave these arrival turns bring no longer gets a
        // Deployment phase to walk through its doorway in: JumpEngine::placeArrivingReinforcements
        // places, docks or sends back every one of them at the start of next turn, from
        // Manager::changeTurn, and the slot loop below no longer grants a phase for them.
        JumpEngine::stampExitManifests($servergamedata, $dbManager);


		foreach ($servergamedata->ships as $currShip){ //generate system-specific information if necessary
			$currShip->generateIndividualNotes($servergamedata, $dbManager);
		}		
		foreach ($servergamedata->ships as $currShip){ //save system-specific information if necessary (separate loop - generate for all, THEN save for all!
			$currShip->saveIndividualNotes($dbManager);
		}

        // Chameleon Sensor Suite: firing is where the array gets shot out, and a destroyed array
        // breaks the deception PERMANENTLY. Catching it here rather than at the next turn's
        // checkpoint matters because the owner may self-repair it in between - without this the
        // disguise would quietly come back.
        if (TacGamedata::$chameleonPresent) {
            foreach ($servergamedata->ships as $currShip) {
                $currShip->checkChameleonReveal($servergamedata, 'firing');
            }
        }



        //OFFICERS_PLAN.md Stage 25: every Expert Political Officer's speech this turn, told in the combat log once firing has resolved
        Officers::speechLog($servergamedata);
        //Stage 34: and every Expert War Leader ability used this turn - his taunt, anticipation, wrath or center of glory
        Officers::warLeaderLog($servergamedata);
        //Stage 35: and every Expert Analyst's cargo scan this turn - the only scan told (user ruling 2026-10-29)
        Officers::analystLog($servergamedata);
        //Stage 37: and every Lucky Captain's Initial Orders feat that has no line yet - his EW set last, his best initiative
        Officers::luckyOrdersLog($servergamedata);

        $newFireOrders = $servergamedata->getNewFireOrders();
        $dbManager->submitFireorders($servergamedata->id, $newFireOrders, $servergamedata->turn, 3);
        //EM_STORM_PLAN.md: the storm just rolled for next turn logs under next turn, which the line above skips
        if (TacGamedata::$emStormPresent) EMStorm::submitNextTurnLog($servergamedata, $dbManager);
        $dbManager->updateFireOrders($servergamedata->getUpdatedFireOrders());

        // Copy new fire orders to the local $gameData object so subsequent loading calculations can access them
        // Restricted to Mine units as automatic interceptions on normal ships do not have multi-turn reloads.
        foreach ($newFireOrders as $fireOrder) {
            $ship = $gameData->getShipById($fireOrder->shooterid);
            if ($ship instanceof Mine && $ship->mineType == 'DEW') {
                $weapon = $ship->getSystemById($fireOrder->weaponid);
                if ($weapon) {
                    $weapon->setFireOrder($fireOrder);
                }
            }
        }

        $dbManager->submitDamages($servergamedata->id, $servergamedata->turn, $servergamedata->getNewDamages());

        // submit criticals
        $dbManager->submitCriticals($servergamedata->id,  $servergamedata->getUpdatedCriticals(), $servergamedata->turn);
		
        $dbManager->setPlayersWaitingStatusInGame($servergamedata->id, false);

       $playersSkipped = [];

       //Checks for late-deploying slots to see if next phases skipped - DK 
       foreach($gameData->slots as $slot){   
            if (!isset($playersSkipped[$slot->playerid])) {
                $playersSkipped[$slot->playerid] = true; // Assume skipped initially
            }

            $doDeployment = $servergamedata->checkDeploymentPhaseForPlayer($slot->playerid);

            /* Reinforcements pick their ENTRY HEX the turn before they arrive, so the Deployment
               phase is granted on the slot's placement turn (depavailable-1), not its arrival
               turn. The committed hexes then show to everyone as blue "Jump Point" markers for
               the whole of that turn - see BaseShip::getTurnPlaced.

               Raw depavailable deliberately, NOT getMinTurnPlacedSlot: that clamps to turn 1 when
               the slot also holds a base/OSAT/Terrain, which is right for forcing their manual
               turn-1 placement but would swallow the SAME slot's late arrivals and strand them
               off-board for good. The old code used raw depavailable here for the same reason. */
            $placeTurn = ($slot->depavailable > 1) ? $slot->depavailable-1 : $slot->depavailable;
            $needsPhase = ($placeTurn == $gameData->turn+1);

            /* Legacy games mid-flight: a slot whose placement turn already rolled past under the
               OLD arrival-turn rule would never be granted a Deployment phase again and its ships
               would be stranded off-board for good. Fall back to the old arrival-turn phase when
               nothing in the slot has been placed yet. */
            if (!$needsPhase && $slot->depavailable == $gameData->turn+1
                && !$servergamedata->slotHasPlacedShips($slot->slot)) $needsPhase = true;

            /* ⭐ HYPERSPACE_IMPROVEMENTS_PLAN.md STAGE H6c - NO CLAUSE FOR A WAVE ARRIVING THROUGH A JUMP
               POINT. Stage 7 granted DEPLOYMENT: REINFORCEMENTS here for it (hasReinforcementsArriving);
               the phase had nothing left to decide once speed and "start in hangar" moved into the Jump
               Manifest, and the server now places the wave itself at the start of next turn
               (JumpEngine::placeArrivingReinforcements, from Manager::changeTurn). A slot that ALSO has
               a real placement next turn still gets its phase from the clauses above - and the arrival
               is already on the board by then (DeploymentGamePhase::validateDeployment skips it). */

            /* ⭐ H6 follow-up (user ruling 2026-09-19) - THE ONE EXCEPTION: a Hyach arrival with its
               Specialists still to choose. They are chosen only in a Deployment phase, and the Initial
               Orders ones must be usable on the arrival turn - see TacGamedata::hasArrivingSpecialistChoices.
               The unit is already placed when the phase opens; the phase is only for the choice. */
            if (!$needsPhase && $servergamedata->hasArrivingSpecialistChoices($slot->slot, $gameData->turn+1)) {
                $needsPhase = true;
            }

            if ($needsPhase || $doDeployment){
                //Slot places (or pre-orders) next turn, ensure that database know it completed this Firing Phase
                $dbManager->updatePlayerSlotPhase($gameData->id, $slot->playerid, $slot->slot, 3, $gameData->turn);   
                $playersSkipped[$slot->playerid] = false; // Mark player as NOT skipped             
            } else {
                //If not deploying next turn, set slot to skip that phase.  Manager::changeTurn always tries to create new Deplyment Phase.
                $dbManager->updatePlayerSlotPhase($gameData->id, $slot->playerid, $slot->slot, -1, $gameData->turn+1);                
            }        
        } 

        // Update waiting status for fully skipped players
        foreach ($playersSkipped as $playerid => $isSkipped) {
            if ($isSkipped) {
                 $dbManager->setPlayerWaitingStatus($playerid, $gameData->id, true);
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

            if (Movement::validateMovement($gameData, $ship)){
                if (count($ship->movement)>0) {
                    $dbManager->submitMovement($gameData->id, $ship->id, $gameData->turn, $ship->movement);
                    /* ...and onto the LOADED copy too: the fire orders below are judged on it (ORDER_VALIDATION_PLAN.md
                       Stage 6 - Firing::fireArcRangeNotes reads the shooter's facing from its last row), and a combat
                       pivot or an Expert Anticipator's turn made this phase is in this POST, not in that load - so a
                       shot into the arc it opened was refused as off its arc (found 2026-12-06, TACTICAL_AI_PLAN G4a).
                       Only what submitMovement writes: validateMovement has left this turn's new rows alone, and a
                       preturn row is skipped there. */
                    $loaded = $gameData->getShipById($ship->id);
                    if ($loaded && $loaded !== $ship) {
                        foreach ($ship->movement as $move) {
                            if (!$move->preturn) $loaded->setMovement($move);
                        }
                    }
                }
            }

            if (Firing::validateFireOrders($ship->getAllFireOrders(), $gameData)){
                $dbManager->submitFireorders($gameData->id, $ship->getAllFireOrders(), $gameData->turn, $gameData->phase);
            }

            /* WALKERS_OF_SIGMA_PLAN.md 3.3 - per-system DECLARATIONS made in the Fire phase, which
               have to outlive this POST: advance() re-loads gamedata from the database, so anything
               left on these POST-side objects is gone by the time prepareFiring runs. The Wide-Beam
               Lightning Array's toggle is the only one today.

               ⚠️⚠️ A NARROW HOOK, NOT the generic generateIndividualNotes sweep the other phases
               run. That sweep has never run in the Fire phase, and 34 of the ~80 overrides in the
               codebase carry no phase guard at all (one has an explicit `case 3`) - switching it on
               here would wake every one of them in a phase they have never seen. ShipSystem's
               version of this hook does nothing, so every other system in the game is unaffected by
               construction. See ShipSystem::saveFirePhaseDeclaration.

               Inside the own-ship guard above, so a POST can only ever declare for its own units. */
            foreach ($ship->systems as $system){
                $system->saveFirePhaseDeclaration($gameData, $dbManager);
            }
            $ship->saveIndividualNotes($dbManager);
            /*//Attempted segment when boosting in other phases was allowed
            $powers = array();
            //Can now bosot Fighter Systems, so look for this.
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
            
            //Sadly we have to add a quick process here to catch things like ships that have used their Specialists in Phase 3, otherwise notes aren't created before firing.
            $ship->generateAdditionalNotes($gameData, $dbManager);            
        }		

        /* WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.8, Stage 10B) - EW points an EW Detector
           let this fleet hold back from Initial Orders, spent now. The SAME budget as the Pre-Firing
           window, not a second one: submitLateEw diffs the POST against what is already stored, so
           points spent in phase 5 are stored rows here and only the remainder is still spendable.
           Both phases are open because a turn whose Initial Orders had nothing to activate skips
           phase 5 entirely (InitialOrdersGamePhase::advance) and would otherwise lose the allowance.
           OUTSIDE the per-ship loop: the fleet's detectors are collected once for the whole POST
           rather than once per ship. It reloads nothing - $gameData already IS the authoritative
           load - and never touches the database in a game with no EW Detector in it. */
        EW::submitLateEw($gameData, $dbManager, $ships);

        $dbManager->updatePlayerStatus($gameData->id, $gameData->forPlayer, $gameData->phase, $gameData->turn);
        $dbManager->setPlayerWaitingStatus($gameData->forPlayer, $gameData->id, true);
        
        return true;
    }
}
