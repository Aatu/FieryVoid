<?php declare(strict_types=1);
	class EW{

		/* ORDER_VALIDATION_PLAN.md Stage 3 switch. true (the default, D4) = an illegal Initial Orders EW allocation
		   REFUSES the whole submission, with a message naming the unit and the rule (D1). false = LOG-ONLY. */
		public static $enforceEwValidation = true;

		/* The EW functions only an ELINT may use - the page offers each only with isElint (shipTooltipInitialOrdersMenu),
		   and they are ElintModules' list too. */
		const ELINT_ONLY = array('SOEW', 'SDEW', 'BDEW', 'DIST', 'JAM', 'Detect Stealth');

		/* ORDER_VALIDATION_PLAN.md STAGE 3 - EW LEGALITY. Called by InitialOrdersGamePhase::process with the POST-side
		   ship and the gamedata RELOADED after this submission's power rows were written (so a boosted scanner counts).

		   The checks were once here and were switched off: the budget in 2019 ("ship enhancements are NOT taken into
		   account" - the POST-side ship has none) and DIST's multiple of 3 in 2024 (a Mindrider buys it 4 at a time).
		   Both now read the AUTHORITATIVE unit and know the Mindrider step - see ewProblems.

		   A flight is not judged: EW::clampFlightEw owns flight EW and has already run. A unit whose EW the rules do not
		   model (ewUnmodelled) is allowed and logged. Otherwise every problem is logged; when enforcing, the first one
		   refuses the submission (D1): a plain Exception rolls back Manager::submitForPlayer's transaction, and
		   Debug::clientMessage hands its text to the player as it stands. */
		public static function validateEW(BaseShip $ship, TacGamedata $gamedata): bool{
			if ($ship instanceof FighterFlight) return true;

			$real = $gamedata->getShipById((int)$ship->id);
			if ($real === null) return true; //not a unit of this game: Stage 1 has already given it owner -1

			$userid = (int)$gamedata->forPlayer;
			$unmodelled = self::ewUnmodelled($real, (int)$gamedata->turn);
			if ($unmodelled !== null) {
				OrderGuard::log('ew', false, $gamedata, $userid, $ship->id, 'unmodelled (' . $unmodelled . ') - allowed');
				return true;
			}

			$problems = self::ewProblems($real, is_array($ship->EW) ? $ship->EW : array(), (int)$gamedata->turn);
			foreach ($problems as $problem) {
				OrderGuard::log('ew', self::$enforceEwValidation, $gamedata, $userid, $ship->id, $problem);
			}

			if (!empty($problems) && self::$enforceEwValidation) {
				throw new Exception('Orders refused: ' . OrderGuard::unitLabel($real) . ' - EW ' . $problems[0] . '.');
			}

			return true;
		}

		/* Why the EW rules below cannot judge this unit, or null when they can.
		   - Kirishiac ELINT Sensor Modules: a second EW pool beside the scanner (ew.getEwLeftFor).
		   - a Jealous ELINT array (Triad): an ELINT only on a turn it is designated, which this same submission may do. */
		public static function ewUnmodelled(BaseShip $real, int $turn): ?string{
			if (!empty($real->getElintModules())) return 'Kirishiac ELINT modules';
			foreach ($real->systems as $system) {
				if (method_exists($system, 'isJealousElint') && $system->isJealousElint()) return 'Jealous ELINT';
			}
			return null;
		}

		/* The page's EW rules (ew.js), on this turn's rows of a ship, against the REAL unit. One reason per broken rule:
		   - no row is negative (one would buy budget for the others);
		   - their sum is within EWDecider::points - the page's own budget (ew.getScannerOutput): every non-DEW row plus
		     any EW-boosted system's boost must fit, and DEW is the remainder (getEWLeft / convertUnusedToDEW);
		   - SOEW, SDEW, BDEW, DIST, JAM and Detect Stealth only on an ELINT;
		   - DIST in whole steps: 3 points, 4 for a ConstrainedEW (Mindrider) ELINT (AssignOEW / assignEW, 3 + mod);
		   - at most one row per type and target (the page raises the row it has - getEntryByTargetAndType).
		   An EW Detector's held-back points need nothing here: holding back stays within the budget, and the late rows
		   are written by submitLateEw under its own budget. */
		public static function ewProblems(BaseShip $real, array $entries, int $turn): array{
			$problems = array();
			$sum = 0;
			$seen = array();
			$distStep = $real->hasSpecialAbility('ConstrainedEW') ? 4 : 3;
			$elint = $real->isElint();

			foreach ($entries as $entry) {
				if ((int)$entry->turn !== (int)$turn) continue;

				$type = (string)$entry->type;
				$label = preg_replace('/[^A-Za-z0-9 _-]/', '', substr($type, 0, 24));
				$amount = (int)$entry->amount;
				$target = (int)$entry->targetid;

				if ($amount < 0) $problems[] = $label . ' has a negative amount';
				$sum += $amount;

				if (in_array($type, self::ELINT_ONLY, true) && !$elint) $problems[] = $label . ' needs an ELINT ship';
				if ($type === 'DIST' && $amount % $distStep !== 0) $problems[] = 'DIST must be bought ' . $distStep . ' points at a time';

				$key = $type . '|' . $target;
				if (isset($seen[$key])) $problems[] = 'more than one ' . $label . ' row' . ($target !== -1 ? ' on unit ' . $target : '');
				$seen[$key] = true;
			}

			$points = EWDecider::points($real, (int)$turn);
			if ($sum > $points) array_unshift($problems, 'over budget: ' . $sum . ' of ' . $points . ' points');

			return $problems;
		}
		
		public static function getScannerOutput(BaseShip $ship, int|float|null $turn): int|float{
		
            if ($ship->isDisabled())
                return 0;
            
			$output = 0;
			foreach ($ship->systems as $system){
			
				if ($system->outputType == "EW"){
					$output += $system->getOutput($turn);
				}
			}
            		$CnC = $ship->getSystemByName("CnC");
			if ($CnC && $CnC->hasCritical("RestrictedEW"))
				$output -= 2*$CnC->hasCritical("RestrictedEW");
			//"-1 Sensors" (tmpsensordown, a oneturn crit on the C&C): one EW point each, as the page's ew.getScannerOutput
			//and the bot's EWDecider::points have always taken it - the server never did (user, 2026-11-16).
			if ($CnC) $output -= $CnC->hasCritical("tmpsensordown");
//GTS 13Jan22
            		$BSGHybrid = $ship->getSystemByName("BSGHybrid");
			if ($BSGHybrid && $BSGHybrid->hasCritical("SensorLoss"))
				$output -= 3*$BSGHybrid->hasCritical("SensorLoss");	

			/* WALKERS OF SIGMA-957 - the Energy Draining Field's total-EW drain used to be
			   subtracted here off an EdfEwDrain critical parked on the CnC. It now rides the
			   SCANNER and is applied inside Scanner::getOutput(), so the loop above already
			   has it - and, unlike this version, so does the client (ew.js sums the same
			   getOutput over the EW systems; it never looked at the CnC). See the comment on
			   Scanner::getOutput. */

			
			    if ($output < 0)
				$output = 0;
            
			return $output;
				
		}
        
		/* ==========================================================================================
		   WALKERS OF SIGMA-957 - MAPMAKER ELECTRONIC WARFARE (WALKERS_OF_SIGMA_PLAN.md 3.11, Stage 12)
		   Client mirror: ew.getFlightEwCapacity / ew.getFlightEwLeft in public/client/ew.js.
		   ⚠️ MIRROR SET - a change to any one of these is a change to its twin.

		   ⭐⭐ WHY THIS IS NOT A BRANCH INSIDE getScannerOutput(), which is where the plan first put it.
		   getScannerOutput() has three other callers and each of them would have inherited a meaning it
		   was never asked for: getUnspentEw() would let the EW Detector's saved point be drawn out of a
		   flight's OEW pool AND would count its "Detect Mines" entries (bought with Offensive Bonus,
		   not with EW) as spending it; the Chameleon plausibility ceiling is about hulls; and
		   JumpEngine::rollExitDeviation reads it as a SENSOR RATING, so a Mapmaker's jump-point exit
		   scatter would silently change the day Stage 13 gives it a Jump Engine. A separate function
		   with one caller has none of that reach, and the gate stays exactly one property read.
		   ========================================================================================== */

		/* THE POOL, or 0 for every flight in the game but MapmakerProbes - and 0 for every SHIP, which
		   is deliberate: a ship's pool is its scanner output and is asked for elsewhere. */
		public static function getFlightEwCapacity(BaseShip $ship): int{
			if (!($ship instanceof FighterFlight)) return 0;

			return max(0, (int)$ship->ewCapacity);
		}

		/* WHAT IS LEFT OF IT. Counts OEW rows only, mirroring the ship-side rule that DEW is the
		   REMAINDER rather than an allocation (which is what makes convertUnusedToDEW idempotent).
		   ⚠️ "Detect Mines" rows are NOT counted. They come out of the flight's Offensive Bonus, which
		   is the other pool - see FighterFlight::$ewCapacity. */
		public static function getFlightEwLeft(BaseShip $ship, int|float|null $turn): int{
			$capacity = self::getFlightEwCapacity($ship);
			if ($capacity <= 0) return 0;

			$used = 0;
			foreach ($ship->EW as $entry){
				if ($entry->turn != $turn) continue;
				if ($entry->type !== "OEW") continue;
				$used += (int)$entry->amount;
			}

			return $capacity - $used;
		}

		/* ⭐ THE ONLY THING STANDING BETWEEN A TAMPERED CLIENT AND UNLIMITED FIGHTER OEW (3.11 item 6).
		   EW::validateEW() returns true unconditionally - the ship-side budget check was disabled years
		   ago for Constrained ELINT hulls - so a flight-only clamp here is the whole of the server's
		   enforcement. Called from InitialOrdersGamePhase::process immediately before submitEW(), on the
		   POST-side ship, so what is clamped is what gets written.

		   ⚠️ IT RUNS ON EVERY FLIGHT, NOT ONLY ON THE ONES WITH A POOL, and that is the point: an
		   ORDINARY flight's capacity is 0, so every OEW/DEW row it carries is dropped. Gating on
		   ewCapacity > 0 would have left the tamper hole open for exactly the 99% of flights that
		   should never have had a row in the first place. A flight's EW array holds at most a couple of
		   entries, so the loop is cheaper than the property read the plan budgeted for.

		   ⚠️ POSTED ORDER IS SPEND ORDER, and it favours OEW by construction: the client pushes each
		   OEW row as the player creates it and appends the DEW remainder last, at commit. So an
		   over-budget array loses its DEW first, which is the same answer the client's own arithmetic
		   would have given.

		   ⚠️ EVERY OTHER TYPE IS LEFT ALONE. "Detect Mines" is the flight's Offensive Bonus being spent
		   and has nothing to do with this pool; touching it here would break every ordinary flight's
		   mine detection. */
		/* ⭐ WALKERS_OF_SIGMA_PLAN.md 3.14f (Stage 19, user ruling 2026-09-12) - A SHIP RIDING A
		   DOCKING BAY IS OUT OF THE ACTIVE EW GAME, BOTH WAYS.

		   "Waymarkers should also not use EW on transition Docking/Launching turns, nor should
		   ships have the opportunity to use any targeted EW on it."

		   ⚠️ IT KEEPS ITS DEW (user ruling, same day). Only ACTIVE allocations stop; unspent points
		   still fall into DEW the way they do for every ship, so a riding Waymarker is no easier to
		   hit than usual. What it loses is the ability to spend, and what its enemies lose is the
		   lock - after which they take the ordinary no-lock range penalty, which is the engine's
		   standing rule and is deliberately untouched.

		   ⚠️⚠️ $ship IS THE POST-SIDE COPY AND HAS NO NOTES, so $ship->attached is EMPTY on it
		   (arch_post_side_ship_reconstruction). Every predicate here is asked of $gamedata, the
		   RELOADED authoritative gamedata - which is also why this takes one and clampFlightEw,
		   its neighbour, does not.

		   Runs beside clampFlightEw for the same reason that one exists: EW::validateEW() returns
		   true unconditionally, so a submission is otherwise trusted wholesale. The client refuses
		   the allocation and hides the buttons; this is what makes it a rule. */
		public static function stripDockingRiderEw(BaseShip $ship, TacGamedata $gamedata, int|float|null $turn): void{
			if (!$gamedata) return;

			$riders = self::collectDockingRiderIds($gamedata);
			if (empty($riders)) return;                       //empty in every game with no Docking Bay ride

			$sourceSuspended = isset($riders[(int)$ship->id]);
			$kept = array();

			foreach ($ship->EW as $entry){
				if ($entry->turn != $turn)        { $kept[] = $entry; continue; }
				if ($entry->type === 'DEW')       { $kept[] = $entry; continue; }   //the rider keeps its DEW
				if ($sourceSuspended) continue;                                     //spends nothing else
				if (isset($riders[(int)$entry->targetid])) continue;                //and nothing is spent AT one
				$kept[] = $entry;
			}

			$ship->EW = $kept;
		}

		/* Every unit currently riding a Docking Bay, as a SET of ids. Collected once per submitting
		 * ship rather than asked per EW row, and empty in every game that has no Docking Bay in it -
		 * the isDockingBay test rejects the whole fleet before anything else happens. */
		private static function collectDockingRiderIds(TacGamedata $gamedata): array{
			$ids = array();
			foreach ($gamedata->ships as $carrier){
				if (!is_array($carrier->systems)) continue;
				foreach ($carrier->systems as $bay){
					if (empty($bay->isDockingBay) || empty($bay->shipsAttaching)) continue;
					foreach ($bay->shipsAttaching as $entry){
						$id = (int)($entry['shipId'] ?? 0);
						if ($id > 0) $ids[$id] = true;
					}
				}
			}
			return $ids;
		}

		public static function clampFlightEw(BaseShip $ship, int|float|null $turn): void{
			if (!($ship instanceof FighterFlight)) return;

			$remaining = self::getFlightEwCapacity($ship);
			$kept = array();

			foreach ($ship->EW as $entry){
				if ($entry->turn != $turn){ $kept[] = $entry; continue; }
				if ($entry->type !== "OEW" && $entry->type !== "DEW"){ $kept[] = $entry; continue; }

				$allowed = min(max(0, (int)$entry->amount), $remaining);
				if ($allowed <= 0) continue;                 //dropped entirely - no zero rows in tac_ew

				$entry->amount = $allowed;
				$remaining -= $allowed;
				$kept[] = $entry;
			}

			$ship->EW = $kept;
		}

    /* $ballistic (Stage 20 of OFFICERS_PLAN.md): the blanket against a ballistic weapon, which an Expert ELINT Officer's ELINT
       divides by 3, not 4 (Officers::ballisticBlanket) - Weapon::calculateHitBase passes its own flag; anything else asks for the
       ordinary blanket. ⚠️ MIRROR PAIR with ew.getSupportedBDEW (JS). */
    public static function getBlanketDEW(TacGamedata $gamedata, BaseShip $target, bool $ballistic = false): int|float
        {
            $FDEW = 0;
            $officers = $ballistic && TacGamedata::$officersPresent;
            foreach ($gamedata->ships as $ship)
            {
                if ( ($ship->team == $target->team)
					&& $ship->isElint()
                    && Mathlib::getDistanceHex($target, $ship) <= Officers::elintRange($ship, 20) //an Expert ELINT Officer's 25 (Stage 20)
				){
					//Kirishiac ELINT modules: only what the modules whose arc holds this friendly pay (refits plan R10)
                    $blanket = empty($ship->getElintModules()) ? $ship->getBlanketDEW($gamedata->turn) : ElintModules::areaPointsReaching($ship, $target, 'BDEW', $gamedata);
                    if ($officers) $blanket = Officers::ballisticBlanket($ship, $blanket); //counted in the quarters taken below
                    /* Mindrider ships have less efficient ELINT abilities - DK 19.07.24: a fifth from a ConstrainedEW ELINT, a quarter
                       from any other. The ELINT's own ability, per ELINT, as ew.getSupportedBDEW asks it (until 2026-10-20 this was
                       asked of the TARGET, once, after the loop - user request). */
                    $fdew = $blanket * ($ship->hasSpecialAbility("ConstrainedEW") ? 0.2 : 0.25);
                    if ( $fdew > $FDEW ) $FDEW = $fdew;
                }
            }

			//if(($target->jammerMissile) && $FDEW < 2) $FDEW = 2; //Jammer Missiles provide 2 BDEW to all ships in range, but not in combination with normal BDEW!
			if(isset(AmmoMissileJ::$alreadyJammed[$target->id]) && $FDEW < 2) $FDEW = 2; //Jammer Missiles provide 2 BDEW to all ships in range, but not in combination with normal BDEW!            
				            
            return $FDEW;
        }
        
        public static function getSupportedOEW(TacGamedata $gamedata, BaseShip $ship, BaseShip $target): int|float
        {
			$jammerValue = $target->getSpecialAbilityValue("Jammer", array("shooter" => $ship, "target" => $target));
			if ($jammerValue>0) {
				return 0; //no lock-on on supported ship negates SOEW, if any
			}
			/*replaced by code above
			if ( ($ship->faction != $target->faction) && (!$ship->hasSpecialAbility("AdvancedSensors")) ){
					$jammer = $target->getSystemByName("jammer");
				if($jammer != null && $jammer->getOutput()> 0 ){ // Jammer protected ships cannot be targetten for SOEW
				return 0;
				}
			}
			*/
			
            $amount = 0;
            foreach ($gamedata->ships as $elint)
            {
                if ($elint->id === $ship->id) 
                    continue;
                
                if (!$elint->isElint())
                    continue;
                
                $range = Officers::elintRange($elint, 30); //an Expert ELINT Officer's 38 (Stage 20)
                if (Mathlib::getDistanceHex( $target, $elint ) > $range) 
                    continue;
                
                if (Mathlib::getDistanceHex( $ship, $elint ) > $range) 
                    continue;

                if (!$elint->getEWbyType("SOEW", $gamedata->turn, $ship)) 
                    continue;

                $jammerValue = $target->getSpecialAbilityValue("Jammer", array("shooter" => $elint, "target" => $target));
				if ($jammerValue>0) {
					//return 40; //No sure why we returned 40, seems like an error - DK Nov 2025
					continue; //no lock-on negates SOEW, if any
				}                

                //Check line of sight between ELINT and target/shooter
                $elintPos = $elint->getHexPos();
                $shooterPos = $ship->getHexPos();
                $targetPos = $target->getHexPos();                

                $losBlockedTarget  = $elint->isLoSBlocked($elintPos, $targetPos, $gamedata); //Defaults false e.g. line of sight NOT blocked.
                if($losBlockedTarget) continue; //Line of sight blocked to one of the relevant units, skip.         

                $losBlockedShooter  = $elint->isLoSBlocked($elintPos, $shooterPos, $gamedata); //Defaults false e.g. line of sight NOT blocked.
                if($losBlockedShooter) continue; //Line of sight blocked to one of the relevant units, skip.                                       

				if($elint->hasSpecialAbility("ConstrainedEW")){//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.
				    $foew = $elint->getEWByType("OEW", $gamedata->turn, $target) * 0.33;
				    $foew = round($foew * 3) / 3;		
				}else{
          	      $foew = $elint->getEWByType("OEW", $gamedata->turn, $target) * 0.5;
				}
								
				$dist = EW::getDistruptionEW($gamedata, $elint); //account for ElInt being disrupted
				$foew = $foew-$dist;		
				
                if ($foew > $amount) $amount = $foew;
            }

            if($ship instanceof FighterFlight){
                // Fighter flights only receive half the benefit of OEW
                // Kitchensink rules page 191
                return ($amount * 0.5);
            }else{
                return $amount;
            }
        }

        public static function getSupportedDEW(TacGamedata $gamedata, BaseShip $ship): int|float
        {
            $amount = 0;
            foreach ($gamedata->ships as $elint)
            {
                if ($elint->id === $ship->id)
                    continue;
                
				/* faction should not affect it!
                if($elint->faction != $ship->faction)
                    continue;
                */
		    
                if (!$elint->isElint())
                    continue;
                
                if (Mathlib::getDistanceHex( $ship, $elint ) > Officers::elintRange($elint, 50)) //an Expert ELINT Officer's 63 (Stage 20)
                    continue;

                if($elint->hasSpecialAbility("ConstrainedEW")){//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.
               		$fdew = $elint->getEWByType("SDEW", $gamedata->turn, $ship)*0.33;
				    $fdew = round($fdew * 3) / 3;	               				
				}else{
              	  $fdew = $elint->getEWByType("SDEW", $gamedata->turn, $ship)*0.5;
				}

                if ($fdew > $amount)
                $amount = $fdew;
            }

            return $amount;
        }

      
        public static function getDistruptionEW(?TacGamedata $gamedata, BaseShip $ship): int|float
        {
            $num = $ship->getOEWTargetNum($gamedata->turn);
            $amount = 0;

            foreach ($gamedata->ships as $elint)
            {
                if ($elint->id === $ship->id) continue;
                
                if (!$elint->isElint()) continue;
                
                if (Mathlib::getDistanceHex( $ship, $elint ) > Officers::elintRange($elint, 30)) continue; //an Expert ELINT Officer's 38 (Stage 20)

                $elintPos = $elint->getHexPos();
                $shipPos = $ship->getHexPos();

                $losBlocked  = $elint->isLoSBlocked($elintPos, $shipPos, $gamedata); //Defaults false e.g. line of sight NOT blocked.
                if($losBlocked) continue; //Line of sight blocked to one of the relevant units, skip.                  

                if($elint->hasSpecialAbility("ConstrainedEW")){//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.
                    $fdew = $elint->getEWByType("DIST", $gamedata->turn, $ship) / 4 ;
                }else{
                    $fdew = $elint->getEWByType("DIST", $gamedata->turn, $ship) / 3 ;//NOT *0.25;
                }

                //if (fdew > amount)
                $amount += $fdew;
            }
            //Both returns sit AFTER the loop: every ELINT in range contributes. (From 2024-08 to 2026-09 a
            //misplaced brace put them inside it, so the first ELINT found - either team - decided the result
            //and a ConstrainedEW ELINT never counted. The client twin, ew.getDistruptionEW, was always right.)
            if ($num > 0) return $amount/$num;
            return 0; //NOT $amount;
        }
		/* ============================================================================================
		   WALKERS OF SIGMA-957 - EW DETECTOR (WALKERS_OF_SIGMA_PLAN.md 3.8, Stage 10A)
		   Client mirror: ew.collectEwDetectors / ew.savedEwAllowanceFromDetectors /
		   ew.countEwDetectorsCovering / ew.getSavedEwAllowance in public/client/ew.js.
		   ⚠️ MIRROR SET - a change to any one of the four below is a change to its twin.

		   ⭐ WHY THE CLIENT MIRRORS THIS AT ALL, when every other EW sweep in this file is
		   server-only. The rule is "in range BOTH BEFORE AND AFTER movement", and the after-movement
		   position is a PLOTTED, UNCOMMITTED one - the server has not been told about it and by
		   definition cannot be, because the whole point of the allowance is that the player spends it
		   at the end of the Movement segment on the strength of where they ended up. So the client
		   needs the answer live, against positions only it knows. The server keeps the authoritative
		   copy for validation (Stage 10B) and for anything that has to reason about the allowance
		   after the fact.
		   ============================================================================================ */

		/* Every EW DETECTOR on the board that is currently doing its job, as flat tuples
		   (team, position, range). Collected ONCE and handed to the per-ship question below, so a
		   fleet-wide loop costs one sweep rather than one per ship.

		   ⚠️ THE SYSTEM SWEEP COMES FIRST AND EVERY OTHER QUESTION IS DEFERRED BEHIND IT, exactly as
		   TacGamedata::setEdfHexes() records: in all but a handful of games NOTHING is an EWDetector,
		   and `instanceof` is the cheapest question available - getHexPos(), isDestroyed() and
		   isReinforcement() are not, and none is worth asking of a ship that carries no detector. */
		public static function collectEwDetectors(TacGamedata $gamedata, int|float|null $turn = null): array{
			if ($turn === null) $turn = $gamedata->turn;

			$detectors = array();

			foreach ($gamedata->ships as $ship){
				$systems = array();
				foreach ($ship->systems as $system){
					if ($system instanceof EWDetector) $systems[] = $system;
				}
				if (empty($systems)) continue;

				$team = isset($ship->team) ? (int)$ship->team : null;
				if ($team === null) continue;

				/* ⭐ "DOCKED SHIPS WITH EW DETECTORS STILL CONTRIBUTE THEIR SAVED EW TO SHIPS WITHIN
				   20 HEXES" (user ruling 2026-09-12, WALKERS_OF_SIGMA_PLAN.md 3.14d). The shared
				   reader with setEdfHexes - destroyed, in hyperspace, never placed and not-arrived-
				   yet all still exclude a unit, and a STOWED one now detects from its CARRIER'S hex.
				   Sharing the reader is the point: the two sweeps had four identical exclusions
				   written out twice, and this rule had to reach both of them.
				   ⚠️ Range is still measured from the CARRIER, so a Waymarker that docks pulls its
				   20-hex bubble along with the Traveler - which is the rule, and also why the stowed
				   unit's own stale movement row must never be used. */
				$position = HangarOps::projectionOriginFor($ship, $gamedata);
				if (!$position) continue;                 //not on the board, or no position yet (lobby)

				foreach ($systems as $system){
					$range = (int)$system->getDetectorRange($turn);   //0 for destroyed or unpowered
					if ($range <= 0) continue;

					$detectors[] = array('team' => $team, 'pos' => $position, 'range' => $range);
				}
			}

			return $detectors;
		}

		/* The rules' degrading ladder, and the ONLY place it is written on the server.
		   "The first four EW Detectors allow the fleet to save 1 point of EW each. EW Detectors
		   number 5-8 allow the fleet to save 1/2 of a point each. All additional EW detectors allow
		   only 1/4 of a point each. Round down fractions of 1/4 and 1/2 and round up fractions of
		   3/4."

		   ⭐ COUNTED IN QUARTERS, AS INTEGERS, START TO FINISH. Every term of the ladder is a
		   multiple of 1/4, so the whole rule is exact in integer arithmetic - and integer arithmetic
		   is the only kind that can be PROMISED identical in PHP and JavaScript. A float version
		   would work today and drift the first time somebody added a third bracket.

		   And the rounding rule is one expression: down at 1/4 and 1/2, up at 3/4, is
		   floor(x + 1/4) - i.e. (quarters + 1) intdiv 4. Worked through:
		     1 -> 4q -> 1      4 -> 16q -> 4      5 -> 18q -> 4      8 -> 24q -> 6
		     9 -> 25q -> 6    10 -> 26q -> 6     11 -> 27q -> 7     12 -> 28q -> 7   */
		public static function savedEwAllowanceFromDetectors(int $count): int{
			$count = (int)$count;
			if ($count <= 0) return 0;

			$full     = min($count, 4);                    //detectors 1-4: a whole point each
			$halves   = min(max($count - 4, 0), 4);        //detectors 5-8: half a point each
			$quarters = max($count - 8, 0);                //detectors 9+ : a quarter each

			$totalQuarters = (4 * $full) + (2 * $halves) + $quarters;

			return (int)floor(($totalQuarters + 1) / 4);
		}

		/* How many of $detectors cover $position for $team. Split out from the ship question below
		   because the rule asks it TWICE of the same unit - once at Initial Orders and once at the
		   end of Movement - and the second position is not one a BaseShip can be asked for. */
		public static function countEwDetectorsCovering(?array $detectors, int $team, OffsetCoordinate $position): int{
			if (empty($detectors) || $position === null) return 0;

			$team = (int)$team;
			$count = 0;

			foreach ($detectors as $detector){
				if ((int)$detector['team'] !== $team) continue;
				if (Mathlib::getDistanceHex($detector['pos'], $position) > $detector['range']) continue;
				$count++;
			}

			return $count;
		}


		/* =================== STAGE 10B - THE POOL, THE WINDOW AND THE WRITE ======================
		   Everything below is Stage 10B (WALKERS_OF_SIGMA_PLAN.md 3.8). The four functions above
		   answer "how many points do the DETECTORS offer this unit"; these answer "how many may it
		   actually save, when may it spend them, and how is that spend written down".
		   ========================================================================================= */

		/* THE UNSPENT POOL - the only pool a saved point may be drawn from (user ruling 2026-09-09):
		   "If a ship spends all their EW on non-DEW EW types, then they are unable to save a point of
		   EW ... DEW is the only pool of unspent EW that saved EW can be drawn from in
		   Pre-Firing/Firing."

		   ⚠️ TWO SOURCES, AND THE ORDER MATTERS. A committed DEW ROW is authoritative: it is what
		   getDEW() hands the defensive maths, and the client wrote it with getEWLeft(), which also
		   subtracts EW-boosted system boosts that nothing on the server re-derives. So when a row
		   exists it wins. There is no row during Initial Orders - convertUnusedToDEW writes it at
		   the moment of commit - hence the derived fallback, which is the same subtraction the
		   client's getEWLeft() performs.
		   ⚠️ The fallback is for READING only. submitLateEw() refuses to spend without a real row,
		   because a spend has to be DEBITED somewhere and there is nothing to debit. */
		public static function getUnspentEw(BaseShip $ship, int|float|null $turn): int{
			foreach ($ship->EW as $entry){
				if ($entry->turn != $turn) continue;
				if ($entry->type !== "DEW") continue;
				return max(0, (int)$entry->amount);      //committed row - authoritative
			}

			/* Stage 12: a FLIGHT's unspent EW is its flight pool, never getScannerOutput() - which
			   returns 0 for a flight here and, if it ever stopped doing so, would be answering about
			   the mine-detection allowance instead. ⚠️ MIRROR PAIR with ew.getUnspentEwLive (JS). */
			if ($ship instanceof FighterFlight) return max(0, self::getFlightEwLeft($ship, $turn));

			$output = (int)self::getScannerOutput($ship, $turn);
			return max(0, $output - (int)$ship->getAllEWExceptDEW($turn));
		}

		/* Does this ship hold a committed DEW row for the turn? Distinguishes "no row yet" from
		   "a row that reads 0", which getDEW() cannot - and the two mean opposite things to
		   submitLateEw(). */
		public static function hasCommittedDewRow(BaseShip $ship, int|float|null $turn): bool{
			foreach ($ship->EW as $entry){
				if ($entry->turn == $turn && $entry->type === "DEW") return true;
			}
			return false;
		}

		/* THE LADDER AT THIS SHIP'S POSITION, before the pool clamp. Split out from
		   getSavedEwAllowance() below so the two questions stay separable: this one is what the
		   DETECTORS offer, that one is what the ship can actually take up.

		   ⚠️ THIS IS THE "BEFORE MOVEMENT" HALF when asked during Initial Orders, and the "after
		   movement" half when asked during Pre-Firing or Firing - the same function, because the
		   ship's position IS the answer and it has moved in between. That is the whole of
		   "if a vessel declares that it is saving an EW point but ends its movement step out of
		   range of the EW Detector, the point is lost": nothing declares, and the recomputation at
		   the spending phase is the loss. */
		public static function getDetectorAllowance(TacGamedata $gamedata, BaseShip $ship, ?array $detectors = null, int|float|null $turn = null): int|float{
			if ($turn === null) $turn = $gamedata->turn;
			if ($detectors === null) $detectors = self::collectEwDetectors($gamedata, $turn);
			/* OFFICERS_PLAN.md Stage 3 - an EXPERT SCANNER aboard is the detectors' rule carried by the
			   ship itself ("the same mechanically as an EW Detector"): one more point, ON TOP of the
			   ladder (user ruling 2026-10-10), and wherever the ship is - he needs no detector on the
			   board, so the empty-board exit must not skip his ship. */
			$officer = TacGamedata::$officersPresent ? Officers::savedEwBonus($ship, $turn) : 0;
			if (empty($detectors) && $officer === 0) return 0;

			/* ⭐ FLIGHTS ARE IN (user ruling 2026-09-10: "the effect applies to all Walker units").
			   No test for one is needed and none is wanted: the ladder is a question about POSITION, and
			   getSavedEwAllowance() then clamps it by what the unit actually has left to hold back. An
			   ordinary flight has no EW pool at all, so that clamp answers 0 for it without this
			   function ever having to know what a flight is - which is why the Mapmaker is the only
			   flight in the game this reaches. */
			if ($ship->isDestroyed()) return 0;
			if ($ship->isReinforcement()) return 0;
			if (!isset($ship->team)) return 0;

			$position = $ship->getHexPos();
			if (!$position) return 0;

			$count = self::countEwDetectorsCovering($detectors, (int)$ship->team, $position);

			return self::savedEwAllowanceFromDetectors($count) + $officer;
		}

		/* HOW MANY EW POINTS THIS SHIP MAY ACTUALLY HOLD BACK - the ladder, clamped by the unspent
		   pool. This is the number the ship window shows and the number submitLateEw() budgets to.
		   ⚠️ MIRROR PAIR with ew.getSavedEwAllowance (JS). */
		public static function getSavedEwAllowance(TacGamedata $gamedata, BaseShip $ship, ?array $detectors = null, int|float|null $turn = null): int|float{
			if ($turn === null) $turn = $gamedata->turn;

			$allowance = self::getDetectorAllowance($gamedata, $ship, $detectors, $turn);
			if ($allowance <= 0) return 0;

			return min($allowance, self::getUnspentEw($ship, $turn));
		}

		/* WHEN A SAVED POINT MAY BE SPENT (user ruling 2026-09-09): "'End of movement' in FV is
		   essentially the start of Pre-Firing phase (if there is one) or start of Firing phase. If we
		   restrict the late EW allocation to these phases and don't worry too much about the Movement
		   phase for now that's fine."

		   5 is Pre-Firing and 3 is Firing (PhaseFactory). BOTH, sharing ONE budget - a fleet whose
		   Initial Orders skipped straight to Firing (nothing to activate) never sees phase 5 at all,
		   so gating on 5 alone would silently deny the allowance in exactly the games where a player
		   has fewest units left. ⚠️ MIRROR PAIR with ew.isLateEwPhase (JS). */
		public static function isLateEwPhase(?int $phase): bool{
			return ((int)$phase === 5 || (int)$phase === 3);
		}

		/* THE LATE WRITE. Called from PreFiringGamePhase::process and FireGamePhase::process with the
		   ships rebuilt from the player's POST.

		   ⚠️⚠️ ADDITIVE ONLY, AND THAT IS ENFORCED BY THE SHAPE OF THE DIFF, not by a check. Only
		   POSITIVE deltas against the stored rows are ever written, so a POST that has REMOVED or
		   REDUCED an Initial Orders allocation changes nothing at all - the stored row stands. The
		   one row this touches downwards is the ship's own DEW, which is not an allocation but the
		   unspent remainder the saved point is defined to come out of.

		   ⚠️ AN EXISTING ROW IS UPDATED, NEVER DUPLICATED. Adding a point to an OEW the ship already
		   holds on that target has to raise that row: getEWbyType() and getDEW() return the FIRST
		   matching row and would ignore a second, while getOEW() SUMS - so a duplicate row would be
		   counted by the shooting maths and not by the interface, or the reverse.

		   ⚠️ IDEMPOTENT BY CONSTRUCTION. A second submission in the same phase diffs the posted array
		   against rows that now already contain it, finds nothing, and writes nothing.

		   ⚠️ THE BUDGET IS RE-DERIVED SERVER-SIDE, from a fresh gamedata load - never from the POST.
		   A POST-side ship carries whatever movement the client sent, so its getHexPos() is
		   client-controlled, and its EW array is the thing being validated. */
		public static function submitLateEw(TacGamedata $gameData, DBManager $dbManager, Array $ships): void{
			if (!self::isLateEwPhase($gameData->phase)) return;

			/* ⭐ $gameData IS ALREADY THE AUTHORITATIVE SERVER-SIDE LOAD, so this reloads nothing.
			   Manager::submitGamedata builds it with DBManager::getTacGamedata and hands the SAME
			   object to process(); only $ships is POST-side. Nothing earlier in either phase's
			   process() touches EW or a unit's position (a Fire-phase combat pivot changes facing,
			   not the hex), so it is current for both questions asked of it here - and the player
			   cannot have submitted this phase already, because Manager::submitGamedata throws on
			   hasAlreadySubmitted() before ever reaching us.
			   ⚠️ InitialOrdersGamePhase::process DOES re-load before EW::validateEW, and that is not
			   an inconsistency: it has written power and notes earlier in the same method and needs
			   to see them. We have written nothing.

			   The two guards below are the cheap exits for the 99% of games with no EW Detector in
			   them - one pass over the posted ships, then one over the loaded ones. */
			$turn = $gameData->turn;

			$anyOwn = false;
			foreach ($ships as $ship){
				if ($ship->userid == $gameData->forPlayer){ $anyOwn = true; break; }
			}
			if (!$anyOwn) return;

			$detectors = self::collectEwDetectors($gameData, $turn);
			//an Expert Scanner needs no detector on the board (Stage 3 of OFFICERS_PLAN.md)
			if (empty($detectors) && !TacGamedata::$officersPresent) return;

			foreach ($ships as $postShip){
				if ($postShip->userid != $gameData->forPlayer) continue;

				$serverShip = $gameData->getShipById($postShip->id);
				if (!$serverShip) continue;
				if ($serverShip->isDestroyed()) continue;

				/* No committed DEW row means there is nothing to debit the spend from - see
				   getUnspentEw(). A flight never gets one (convertUnusedToDEW returns early on a
				   flight), which is also the right answer: the rule is about ships. */
				if (!self::hasCommittedDewRow($serverShip, $turn)) continue;

				$budget = self::getSavedEwAllowance($gameData, $serverShip, $detectors, $turn);
				if ($budget <= 0) continue;

				$spent = 0;
				$moduleShip = !empty($serverShip->getElintModules());
				foreach (self::diffLateEw($serverShip, $postShip, $turn) as $delta){
					/* KIRISHIAC_ORBITAL_REFITS_PLAN.md §8.2: late points come out of DEW - SCANNER
					   points - and a module ship's scanner may not pay for an ELINT function (R8). */
					if ($moduleShip && ElintModules::isModuleOnlyType($delta['type'])) continue;
					/* ALL OR NOTHING PER ENTRY, deliberately. A Disruption allocation is 3 points
					   (4 for ConstrainedEW) and means nothing at 1 or 2, so a budget that cannot
					   take the whole entry takes none of it rather than writing a fragment. */
					if ($delta['amount'] > ($budget - $spent)) continue;

					if ($delta['exists']){
						$dbManager->adjustEwAmount($gameData->id, $serverShip->id, $turn,
						                           $delta['type'], $delta['targetid'], $delta['amount']);
					}else{
						$dbManager->insertEwEntry($gameData->id, $serverShip->id, $turn,
						                          $delta['type'], $delta['amount'], $delta['targetid']);
					}

					$spent += $delta['amount'];
				}

				if ($spent > 0){
					$dbManager->adjustEwAmount($gameData->id, $serverShip->id, $turn, "DEW", -1, -$spent);
				}
			}
		}

		/* What the POST is asking to ADD, as (type, targetid, amount, exists) tuples in the posted
		   array's own order - which is the order the player created them in, and therefore the order
		   a clamped budget should honour.

		   DEW is skipped on both sides: it is the pool, not an allocation, and submitLateEw() debits
		   it itself rather than believing whatever the client sent. */
		public static function diffLateEw(BaseShip $serverShip, BaseShip $postShip, int|float|null $turn): array{
			$stored = array();
			foreach ($serverShip->EW as $entry){
				if ($entry->turn != $turn) continue;
				if ($entry->type === "DEW") continue;
				$key = $entry->type . '|' . (int)$entry->targetid;
				if (!isset($stored[$key])) $stored[$key] = (int)$entry->amount;   //FIRST row wins, as getEWbyType does
			}

			$deltas = array();
			$seen = array();
			foreach ($postShip->EW as $entry){
				if ($entry->turn != $turn) continue;
				if ($entry->type === "DEW") continue;
				if ($entry->type === "") continue;

				$key = $entry->type . '|' . (int)$entry->targetid;
				if (isset($seen[$key])) continue;    //a duplicated posted entry cannot buy a second delta
				$seen[$key] = true;

				$was = isset($stored[$key]) ? $stored[$key] : 0;
				$now = (int)$entry->amount;
				if ($now <= $was) continue;          //removed, reduced or unchanged - never written

				$deltas[] = array(
					'type'     => $entry->type,
					'targetid' => (int)$entry->targetid,
					'amount'   => $now - $was,
					'exists'   => isset($stored[$key]),
				);
			}

			return $deltas;
		}

	}
