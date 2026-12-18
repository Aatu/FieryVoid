<?php declare(strict_types=1);

class MovementGamePhase implements Phase
{

    public function advance(TacGamedata $gameData, DBManager $dbManager): void
    {
        // Store slots that have at least one ship ready to prefire
        $preFiringSlots = [];

        // Load fresh gamedata (to include newly submitted moves)
        $latestgameData = $dbManager->getTacGamedata($gameData->forPlayer, $gameData->id);

        /* JUMPING OUT (JUMP_POINTS_PLAN.md Stage 4, section 2.5). Every unit whose plotted path
           ended in an open jump vortex, entered through the side the vortex faces, leaves the
           battle here: primary structure destroyed with damageclass HyperspaceJump, combat value
           snapshotted first, attached units carried out with their host.

           FIRST, before the loop below, on purpose - a unit that has left then reads isDestroyed()
           for the rest of advance(), so it gets no dummy "end" move, no post-move stealth check
           and holds no Pre-Firing slot open. The entry rule is re-checked here against the STORED
           movement; process() has already refused anything a tampered client tried to bank. */
        Movement::resolveJumpOuts($latestgameData, $dbManager);

        $serverMovedUnits = false; //set when the fallback below moves a unit itself - see the mine check after the loop

        foreach ($latestgameData->ships as $ship) {
            // Track slots that have pre-firing ships ready to shoot
            // Checked BEFORE skipping bases/mines to ensure mines with command control get a Pre-Firing Phase
            if (
                !$ship->isDestroyed() &&
                $ship->getTurnDeployed($gameData) <= $gameData->turn &&
                !$ship->isTerrain() &&
                $ship->hasSpecialAbility("PreFiring") && 
                $ship->hasPreFireWeaponsReady($latestgameData)
            ) {
                $preFiringSlots[$ship->slot] = true; // use associative key to ensure uniqueness
            }

            // Skip destroyed, terrain, or undeployed ships
            // (isDestroyed() also covers Hangar Ops $removed flights — see BaseShip::isDestroyed)
            if (
                $ship->isDestroyed() ||
                $ship->base || $ship->smallBase || $ship->mine ||
                $ship->isTerrain() ||
                ($ship->getTurnDeployed($gameData) > $gameData->turn)
            ) {
                continue;
            }

            // Units under server (non-player) control this turn — currently Uncontrolled
            // Hunter-Killers (HK Jamming, drift) — have their movement generated here
            // instead of the plain dummy "end". AutomatedMovement is the reusable seam
            // for future CPU-controlled ships. isUnderAutomatedControl short-circuits on
            // remoteControl, so ordinary ships fall straight through to the dummy "end".
            if (AutomatedMovement::isUnderAutomatedControl($ship, $latestgameData)) {
                // Normally generated in process() when the player commits this ship's ini
                // grouping; this is the fallback (e.g. nobody had a grouping to commit, or a
                // unit that became automated late). isMovementAlreadySubmitted prevents a
                // duplicate when process() already produced the move. Pass $latestgameData
                // (reloaded above to include this turn's submitted moves) so the seek's
                // findNearestEnemy scans up-to-date enemy positions rather than the stale
                // pre-phase $gameData snapshot.
                if (!$dbManager->isMovementAlreadySubmitted($gameData->id, $ship->id, $gameData->turn)) {
                    if (AutomatedMovement::generateAndSubmit($ship, $latestgameData, $dbManager)) $serverMovedUnits = true;
                }
            } else {
                // Submit a dummy "end" move so the ship has a completed movement order for this turn
                $lastMove = $ship->getLastMovement();
                $newMove = new MovementOrder(
                    null,
                    'end',
                    $lastMove->position,
                    0,
                    0,
                    $lastMove->speed,
                    $lastMove->heading,
                    $lastMove->facing,
                    false,
                    $gameData->turn,
                    0,
                    0
                );
                $dbManager->submitMovement($gameData->id, $ship->id, $gameData->turn, [$newMove]);
            }

            // Perform post-move stealth check for ships with that ability (e.g. Hyach, Torvalus)
            if ($ship->trueStealth) {
                $ship->checkStealth($latestgameData);
            }

            // Chameleon Sensor Suite: proximity and thrust-plausibility reveal checkpoints. The
            // static gate is false for every game without a disguised ship, so this costs one
            // boolean test per ship in the overwhelming majority of games.
            if (TacGamedata::$chameleonPresent) {
                $ship->checkChameleonReveal($latestgameData, 'movement');
            }

        }

        /* MINE_DETECTION_PLAN.md §1.3 (D8) - a unit the fallback above moved has had no mine check:
           process() runs one after every commit, and nothing commits these. generateAndSubmit put
           the new rows on the ship in memory as well as in the database, so $latestgameData already
           holds every path of the turn. Only when the fallback moved something - otherwise every
           path was walked at its own commit. */
        if ($serverMovedUnits && MineStealth::anyMineOnBoard($latestgameData)) {
            MineStealth::checkMovementDetection($latestgameData, $dbManager);
        }

        /* GRAVITY_WELL_PLAN.md - every unit has moved ("when all other movement is complete"): each Gravity Well now
           pulls the board towards it, before anything below reads where units ended up. After the loop above, so its
           rows follow every unit's 'end' row. One instanceof per unit in a game without a well. */
        GravityWells::resolvePull($latestgameData, $dbManager);

        /* KIRISHIAC_ORBITAL_REFITS_PLAN.md §8.4 - every unit has moved: ELINT module points spent on a
           unit that is now outside every live module's arc are lost (R9). Once per turn, before
           anything reads this turn's EW for firing. One static boolean in every game without modules. */
        if (TacGamedata::$elintModulesPresent) {
            ElintModules::validateAfterMovement($latestgameData, $dbManager);
        }

        /* OFFICERS_PLAN.md Stage 35 (user's note 2026-10-29) - every unit has moved: a flight's missiles are counted by every team with a unit
           close enough (16 hexes a ship, 12 a fighter or shuttle), its Dummy Missiles told apart at 4 - known to that team from now on. */
        FighterFlight::detectMissiles($latestgameData);

        // Update game phase to Pre-Firing
        $gameData->setPhase(5);
        $gameData->setActiveship(-1);
        $dbManager->updateGamedata($gameData);
        $dbManager->setPlayersWaitingStatusInGame($gameData->id, false);

        //Live sweeping (MINE_DETECTION_PLAN.md T16): Movement is over, and with it every unit's swept hexes.
        MineSweep::forgetGame($dbManager, $gameData->id);
        //...and every unit's movement lock (MoveLock, OFFICERS_PLAN.md Stage 31): a lock binds only its own turn's commit.
        MoveLock::forgetGame($dbManager, $gameData->id);

        // Identify slots that have no pre-firing ships
        $preFiringSlotIds = array_keys($preFiringSlots);
        $allSlotIds = array_map(fn($s) => $s->slot, $gameData->slots);
        $slotsToSkip = array_diff($allSlotIds, $preFiringSlotIds);

        // Mark slots as completed for phase 5 if:
        // - They have no deployed units
        // - They have surrendered
        // - They have no pre-firing ships
        foreach ($gameData->slots as $slot) {
            $minTurnDeploy = $gameData->getMinTurnDeployedSlot($slot->slot, $slot->depavailable);

            // Skip slot if undeployed or surrendered
            if (
                $minTurnDeploy > $gameData->turn ||
                ($slot->surrendered !== null && $slot->surrendered <= $gameData->turn)
            ) {
                $dbManager->updatePlayerSlotPhase($gameData->id, $slot->playerid, $slot->slot, 5, $gameData->turn);
                continue;
            }

            // Skip slot if it has no pre-firing ships
            if (in_array($slot->slot, $slotsToSkip, true)) {
                $dbManager->updatePlayerSlotPhase($gameData->id, $slot->playerid, $slot->slot, 5, $gameData->turn);
                $dbManager->setPlayerWaitingStatus($slot->playerid, $gameData->id, true); //Set waiting to prevent game highlighting in lobby               
            }
        }
    }

	/*//old version - before changes - in case of need of rollback
    public function process_bak(TacGamedata $gameData, DBManager $dbManager, Array $ships)
    {
        foreach ($gameData->getMyActiveShips() as $ship) {
            $turn = $ship->getLastTurnMoved();
            if ($turn >= $gameData->turn) {
                throw new Exception("The ship has already moved");
            }
        }

        $activeShips = $gameData->getMyActiveShips();
        foreach ($ships as $ship) {
            $found = false;
            foreach ($activeShips as $activeShip) {
                if ($ship->id === $activeShip->id) {
                    $found = true;
                }
            }

            if (!$found) {
                continue;
            }
            
            //TODO: Validate movement: Make sure that all ships of current player have moved and the moves are legal
			$dbManager->submitMovement($gameData->id, $ship->id, $gameData->turn, $ship->movement);			
		}		

        if ($gameData->rules->hasRule("processMovement")) {
            return $gameData->rules->callRule("processMovement", [$gameData, $dbManager, $ships]);
        } else {
            return $this->setNextActiveShip($gameData, $dbManager);
        }
    }
    */

	public function process(TacGamedata $gameData, DBManager $dbManager, Array $ships): bool|array|null
	{
		/* ⚠️⚠️ WHICH SHIPS SUBMITTED A MOVE, NOT WHICH SHIPS ARE IN THE PAYLOAD - and the difference
		   is a real bug (game 4351, WALKERS_OF_SIGMA_PLAN.md §3.14e). ajaxInterface sends an entry
		   for EVERY ship the player owns, and for an ATTACHED one it deliberately sends an EMPTY
		   movement list (the client refuses to plot a move for a unit riding a host). So a bare
		   "is this id in the payload" test reads a rider as having moved itself, and the mirror
		   below is skipped - leaving it on its preturn `sync` row at the host's START hex while the
		   host sails away. It never showed up on breaching pods because a pod and its host belong
		   to DIFFERENT players and so are never in one submission; the Traveler and its Waymarker
		   are the first attached pair on the SAME side.
		   An attached ship with a NON-empty list is detaching, which is the case the skip exists
		   for, and that still reads true here. */
		$submittedShipIds = array();
		foreach ($ships as $s) if (!empty($s->movement)) $submittedShipIds[$s->id] = true;

		/* MINE_DETECTION_PLAN.md §1.4.4 - the hexes the live sweep has made FINAL for each unit this
		   turn. A unit's commit must pass through them, in order, or the sweep could be taken back. */
		$sweptHexes = MineSweep::getFinalHexesForCommit($dbManager, $gameData->id, $gameData->turn);

		/* MoveLock (OFFICERS_PLAN.md Stage 31) - each unit's moves this turn up to an order it can no longer take back (an Expert
		   Graviton Controller's rotation, the server's die). A unit's commit must begin with them. */
		$moveLocks = MoveLock::forTurn($dbManager, $gameData->id, $gameData->turn);

		$activeShips = $gameData->getMyActiveShips();
		foreach ($ships as $ship) {
			foreach ($activeShips as $activeShip) {
				if ($activeShip->id === $ship->id) {
					// Units under server (non-player) control this turn — Uncontrolled
					// Hunter-Killers — ignore any player-submitted movement and instead
					// generate their move HERE, when the player commits the movement phase for
					// this ship's ini grouping. This makes the drift visible to opponents who
					// plot afterward (instead of deferring to advance() at phase end). Guarded on
					// isMovementAlreadySubmitted so a re-submit / advance() fallback can't duplicate.
					// Cheap-guarded on remoteControl inside isUnderAutomatedControl.
					if (AutomatedMovement::isUnderAutomatedControl($activeShip, $gameData)) {
						if (!$dbManager->isMovementAlreadySubmitted($gameData->id, $activeShip->id, $gameData->turn)) {
							AutomatedMovement::generateAndSubmit($activeShip, $gameData, $dbManager);
						}
						break;
					}

					/* LIVE SWEEPING (MINE_DETECTION_PLAN.md §1.4.4): checked on the movement exactly as
					   submitted, before any validator below can reshape it. The start hex comes from the
					   AUTHORITATIVE ship - its stored movement is still intact at this point - because
					   the POST carries this turn's rows only. A path that skips or reorders a swept hex
					   is refused outright: the client never lets it be plotted, so this is a second tab
					   that is out of step, or a tampered client. */
					if (isset($sweptHexes[$activeShip->id])) {
						$sweepStart = $activeShip->getLastTurnMovement($gameData->turn);
						if (!$sweepStart || !MineSweep::pathKeepsFinalHexes($sweptHexes[$activeShip->id], Movement::toOffset($sweepStart->position), $ship->movement, $gameData->turn)) {
							throw new Exception("A unit's movement no longer passes through the hexes it has already swept for mines. Reload the game and plot it again.");
						}
					}

					/* MOVEMENT LOCK (MoveLock): likewise on the movement as submitted - the locked rows first, unchanged, or the commit is
					   refused (the client never lets them be taken back). Then a lock-type row the server did not write is dropped. */
					$moveLock = $moveLocks[$activeShip->id] ?? null;
					if ($moveLock !== null && !MoveLock::keepsLock($moveLock, $ship->movement, $gameData->turn)) {
						throw new Exception("A unit's movement no longer begins with the moves it can no longer take back. Reload the game and plot it again.");
					}
					$ship->movement = MoveLock::dropUnlocked($ship->movement, $moveLock, $gameData->turn);

					// Authoritative server-side thrust validation. The client normally
					// blocks committing an underpaid maneuver, but a tampered/buggy client
					// can POST one anyway (the server otherwise trusts submitted movement
					// wholesale). Drop any illegal maneuver (and its now-invalid downstream
					// moves) before persisting. We validate the SUBMITTED moves against the
					// AUTHORITATIVE ship (correct system/damage state, incl. destroyed
					// thrusters): temporarily point the active ship at the submitted
					// movement so orientation-dependent checks (pivots) see the plotted
					// path, run the validator, then keep only the sanitised result.
					$activeShipMovementBackup = $activeShip->movement;

					// EXTENDED TURNS (EXTENDED_TURNS_PLAN.md §2.3) - FIRST, on the movement exactly as
					// the client submitted it, so validateThrustPayment then judges payment on what
					// survives (T12). The stored movement is passed alongside because the turn being
					// completed was begun LAST turn, and the POST carries this turn only.
					$ship->movement = Movement::validateExtendedTurn($activeShip, $ship->movement, $activeShipMovementBackup, $gameData->turn);

					$activeShip->movement = $ship->movement;
					$ship->movement = Movement::validateThrustPayment($activeShip, $gameData->turn);
					$activeShip->movement = $activeShipMovementBackup;

					// JUMP OUT (JUMP_POINTS_PLAN.md Stage 4): the entry rule is enforced here too,
					// not only when the phase resolves, so a tampered client cannot bank an order
					// the plotted path never earned. The AUTHORITATIVE ship's stored movement is
					// passed alongside the submitted moves because the POST carries this turn only
					// and a unit already sitting in the vortex hex is judged on the step that put
					// it there, however many turns back.
					$ship->movement = Movement::validateJumpOutSubmission($ship->movement, $activeShipMovementBackup, $gameData);

					// OFFICERS_PLAN.md Stage 28 - an Expert Warrior's charge row: one, while he may charge, before the first step,
					// at an enemy unit. Judged on the AUTHORITATIVE ship (the POST-side one has no officers).
					if (TacGamedata::$officersPresent) $ship->movement = Officers::validateCharge($activeShip, $ship->movement, $gameData);

					// OFFICERS_PLAN.md Stage 32 - a Redline Pilot's afterburner row: one, while he serves, as the flight's first order; and a flight
					// cooling its engines after one may not manoeuvre - such a commit is refused. Judged on the AUTHORITATIVE flight, rows and all.
					if ($activeShip instanceof FighterFlight) $ship->movement = Officers::validateRedline($activeShip, $ship->movement, $gameData);

					// ORDER_VALIDATION_PLAN.md Stage 7b - the unit's own rules JUDGE every row a commit stores (allowed there, the row
					// the page would build, paid for), on the AUTHORITATIVE unit (its stored movement: the backup restored above). Last
					// of the validators, so it judges what is stored and what the rest of this request reads.
					$ship->movement = Movement::judgeMovement($activeShip, $ship->movement, $gameData);

					// Check for detachment move in the submitted orders
					$detachedMove = false;
					foreach ($ship->movement as $move) {
						if ($move->type === 'detach') {
							$detachedMove = true;
							break;
						}
					}

					// If we are detaching, ALWAYS allow submission (overwriting any mirrored parent movement)
					$isSubmitted = $dbManager->isMovementAlreadySubmitted($gameData->id, $ship->id, $gameData->turn);
					if ($detachedMove || !$isSubmitted) {
						if ($detachedMove && $isSubmitted) {
							// Clear existing mirrored movement to prevent duplicates/conflicts
							$dbManager->deleteMovement($gameData->id, $ship->id, $gameData->turn);
						}

						$dbManager->submitMovement($gameData->id, $ship->id, $gameData->turn, $ship->movement);
					
						// Create detached note if the ship submitted a 'detach' move
						$isAttached = !empty($ship->attached) || !empty($activeShip->attached);
						if($isAttached && $detachedMove) {                        
							$hostId = key($ship->attached) ?: key($activeShip->attached);
							$targetShip = $gameData->getShipById($hostId);
							if ($targetShip) {
								$cnc = $targetShip->getSystemByName("CnC");
								if ($cnc) {
									$cnc->addIndividualNote(new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$targetShip->id,$cnc->id,"Detached","Detached",$ship->id . "=>Detach"));
									$cnc->saveIndividualNotes($dbManager);

                                    if(!$ship instanceof FighterFlight){ //Grapple ships, need to unset their $hostShipId
                                        foreach($ship->systems as $claw){
                                            if($claw->name == "GrapplingClaw"){
										        $claw->hostShipId = -1;                                                
                                                $clawNote = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$claw->id,"ClawDetached","ClawDetached",-2);											
										        Manager::insertIndividualNote($clawNote);	                                            
                                            }
                                        }
                                    }		

									// Clear attachment in memory to prevent mirroring during this process call
									// Clear on both the submitted ship and the gameData representation to ensure JSON response is correct
									unset($ship->attached[$hostId]);
									unset($activeShip->attached[$hostId]);
									unset($targetShip->hasAttached[$ship->id]);
									unset($ship->attachedFacing[$hostId]);
									unset($activeShip->attachedFacing[$hostId]);
									unset($targetShip->hasAttachedFacing[$ship->id]);
								}
							}
						}
					}
					
					// Update in-memory movement data so that subsequent checks (like mine detection) use the actual new position	
					$activeShip->movement = $ship->movement;
				}
			}
		}

		// Duplicating parent ship movements for attached ships
		foreach($ships as $ship) {
			$activeShip = $gameData->getShipById($ship->id);
			if ($activeShip && !empty($activeShip->hasAttached)) {
				foreach ($activeShip->hasAttached as $attachedShooterId => $location) {
					$attachedShip = $gameData->getShipById($attachedShooterId);
					if ($attachedShip && !$attachedShip->isDestroyed() && isset($attachedShip->attached[$activeShip->id])) {
						// Skip if the attached ship is also submitting a move of its OWN (e.g. detaching) -
						// see the note on $submittedShipIds: an empty list is not a move.
						if (!isset($submittedShipIds[$attachedShip->id]) && !$dbManager->isMovementAlreadySubmitted($gameData->id, $attachedShip->id, $gameData->turn)) {
							$attachedMoves = array();
							// Prefer the precise entry-side offset recorded at attach time; fall back to
							// the location-derived offset for in-progress games attached before this change.
							$locOffset = isset($attachedShip->attachedFacing[$activeShip->id])
								? $attachedShip->attachedFacing[$activeShip->id]
								: Movement::getAttachedFacingOffset($location);

							// When the parent ship is rolled, breaching pods as FighterFlight 
							// units cannot roll themselves, so we adjust their absolute 
							// facing by 180 degrees (+3) instead.
							$facingOffset = $locOffset;
							if ($attachedShip instanceof FighterFlight && Movement::isRolled($activeShip, $gameData->turn)) {
								$facingOffset = ($facingOffset + 3) % 6;
							}

							foreach ($ship->movement as $move) {
								$moveObj = new MovementOrder(
									-1, // New entry
									'attached',
									new OffsetCoordinate($move->position),
									$move->xOffset,
									$move->yOffset,
									$move->speed,
									$move->heading,
									($move->facing + $facingOffset) % 6,
									$move->preturn,
									$move->turn,
									$activeShip->id,
									$move->at_initiative
								);
								$moveObj->requiredThrust = $move->requiredThrust;
								$moveObj->assignedThrust = $move->assignedThrust;
								$attachedMoves[] = $moveObj;
							}
							$dbManager->submitMovement($gameData->id, $attachedShip->id, $gameData->turn, $attachedMoves);
							$attachedShip->movement = $attachedMoves;
						}
					}
				}
			}
		}

        if($gameData->areMinesPresent){ //There are mines in the game, check if any have been detected.
            $fullGamedata = $dbManager->getTacGamedata($gameData->forPlayer, $gameData->id);

            /* MINE_DETECTION_PLAN.md §1.1 (Stage 1) - EVERY HEX COUNTS. Each unit is tested from every
               hex it has been in this turn, and only this FRESH load can say where those were: it has
               the moves stored a moment ago AND every unit's earlier rows, which is where the walk
               starts. ⚠️ BEFORE the hydration below, which cuts the ships' movement down to this
               turn's rows. The mines' check used to run on $gameData after that hydration, so it only
               ever saw where each unit ended up. */
            MineStealth::checkMovementDetection($fullGamedata, $dbManager);

            // --- HYDRATE MOVEMENT RECORDS ---
            // During the interval between phase changes, empty movement instructions or single
            // newly-created instructions might be stored as `stdClass` objects or associative arrays.
            // We MUST hydrate them into full MovementOrder and OffsetCoordinate objects before
            // Mine detection or other backend systems loop through getHexPos().
            //$gameData->ships = $fullGamedata->ships;

            foreach ($fullGamedata->ships as $gdShip) {                 
                if($gdShip instanceof Terrain) continue;
                if($gdShip instanceof Mine) continue;
                if($gdShip->isDestroyed()) continue;

                $hydratedMovements = [];
                if (is_array($gdShip->movement) && !empty($gdShip->movement)) {
                    foreach ($gdShip->movement as $move) {
                        if($move->turn == $gameData->turn){ //Only hydrate this turn.
                        
                            if (is_object($move) && !($move instanceof MovementOrder)) {
                                // Decoded as stdClass
                                $posX = isset($move->position->x) ? clone $move->position->x : (isset($move->position['x']) ? $move->position['x'] : 0);
                                $posY = isset($move->position->y) ? clone $move->position->y : (isset($move->position['y']) ? $move->position['y'] : 0);
                                
                                $hydratedMovements[] = new MovementOrder(
                                    $move->id ?? -1,
                                    $move->type ?? '',
                                    new OffsetCoordinate($posX, $posY),
                                    $move->xOffset ?? 0,
                                    $move->yOffset ?? 0,
                                    $move->speed ?? 0,
                                    $move->heading ?? 0,
                                    $move->facing ?? 0,
                                    $move->preturn ?? false,
                                    $move->turn ?? $gameData->turn,
                                    $move->value ?? 0,
                                    $move->at_initiative ?? 0
                                );
                            } elseif (is_array($move)) {
                                // Decoded as associative array
                                $posX = isset($move['position']['x']) ? clone $move['position']['x'] : (isset($move['position']->x) ? $move['position']->x : 0);
                                $posY = isset($move['position']['y']) ? clone $move['position']['y'] : (isset($move['position']->y) ? $move['position']->y : 0);

                                $hydratedMovements[] = new MovementOrder(
                                    $move['id'] ?? -1,
                                    $move['type'] ?? '',
                                    new OffsetCoordinate($posX, $posY),
                                    $move['xOffset'] ?? 0,
                                    $move['yOffset'] ?? 0,
                                    $move['speed'] ?? 0,
                                    $move['heading'] ?? 0,
                                    $move['facing'] ?? 0,
                                    $move['preturn'] ?? false,
                                    $move['turn'] ?? $gameData->turn,
                                    $move['value'] ?? 0,
                                    $move['at_initiative'] ?? 0
                                );
                            } else {
                                // Already a MovementOrder object
                                $hydratedMovements[] = $move;
                            }
                        }
                    }    
                } else {
                    $lastMove = $gdShip->getLastMovement();
                    if ($lastMove) {                       
                        $hydratedMovements[] = new MovementOrder(-1, 'start', $lastMove->position, 0, 0, $lastMove->speed, $lastMove->heading, $lastMove->facing, false, $gameData->turn, 0, 0);
                    }
                }
                
                if(!empty($hydratedMovements)){
                    $gdShip->movement = $hydratedMovements;
                }else{ //No moves, hydrate with last known movement from previous turn
                    $lastMove = $gdShip->getLastMovement();
                    if ($lastMove) {                       
                        $hydratedMovements[] = new MovementOrder(-1, 'start', $lastMove->position, 0, 0, $lastMove->speed, $lastMove->heading, $lastMove->facing, false, $gameData->turn, 0, 0);
                    }
                    $gdShip->movement = $hydratedMovements; // Fix: Actually apply the generated dummy array back to the ship!  DK 26.3.26
                }    
                
                // Re-sync the hydrated array back to the matching $activeShips proxy so
                // memory references stay aligned for the remainder of the phase.
                foreach ($activeShips as $activeShip) {
                    if ($gdShip->id === $activeShip->id) {
                        $activeShip->movement = $hydratedMovements;
                    }
                }
            }
        }

		//Added August 2024 for Mindrider Contraction.       
		foreach ($ships as $ship){ //generate system-specific information if necessary    
			$ship->generateIndividualNotes($gameData, $dbManager);
		}		

		foreach ($ships as $ship){ //save system-specific information if necessary (separate loop - generate for all, THEN save for all!         
			$ship->saveIndividualNotes($dbManager);
		} 
		
        if ($gameData->rules->hasRule("processMovement")) {
            return $gameData->rules->callRule("processMovement", [$gameData, $dbManager, $ships]);
        } else {
            return $this->setNextActiveShip($gameData, $dbManager);
        }
    }

    //Public rather than private since Aug 2026: Manager::handOverMovementActivation calls it to
    //pass the activation on when the player holding it surrenders mid-phase.
    public function setNextActiveShip(TacGamedata $gameData, DBManager $dbManager): bool {
        $next = false;
        $nextship = null;
        $firstship = null;
        foreach ($gameData->ships as $ship){
            /* Whether this is the ship we are handing over FROM is decided independently of the
               eligibility guards below, because the holder of the activation can itself have
               become ineligible: a fleet whose player surrenders mid-phase starts reading as
               undeployed (BaseShip::getTurnDeployed returns 999). Skipping the marker in that
               case made the walk fall off the end of the list and advance() the entire Movement
               Phase, cutting every remaining player's movement short. Ordering within the loop
               body is otherwise unchanged - the marker is still set AFTER the successor test, so
               a ship can never be handed the activation it already holds. */
            $isCurrent = ($ship->id == $gameData->activeship);

            $eligible = !$ship->isTerrain()     //Ignore terrain like asteroids.
                && !$ship->mine                 //Ignore mines
                && $ship->getTurnDeployed($gameData) <= $gameData->turn;

            if ($eligible) {
                if ($firstship == null)
                    $firstship = $ship;

                //isDestroyed() also covers Hangar Ops $removed flights — see BaseShip::isDestroyed
                if ($next && !$ship->isDestroyed() && !$ship->unavailable){
                    $nextship = $ship;
                    break;
                }
            }

            if ($isCurrent)
                $next = true;
        }

        if ($nextship){
            $gameData->setActiveship($nextship->id);
            $dbManager->updateGamedata($gameData);
            $dbManager->setPlayersWaitingStatusInGame($gameData->id, true);
            $dbManager->setPlayerWaitingStatus($nextship->userid, $gameData->id, false);
        }else{
          $this->advance($gameData, $dbManager);
        }

        return true;
    }
}