<?php declare(strict_types=1);
	class Fighter extends ShipSystem{
		public ?int $flightid = null;
		public ?int $location = 0;
		public ?int $id = null;
		public $armour;
		public int|float|null $maxhealth = null;
		public ?int $powerReq = null;
		public $output;
		public ?string $name = null;
		public int|string|null $displayName = null;
		public array $damage = array();
		public int|float $outputMod = 0;
		public int|bool $boostable = false;
		public $power = array();
		public array $data = array();
		public array $critData = array();
		public bool $fighter = true;
		public array $systems = array();
		protected ?ShipSystem $adaptiveArmorController = null; //Adaptive Armor Controller object (if present) - would be individual one for every fighter

		//Hangar Ops Stage 17: transient per-turn gate for FighterMissileRack::whileDocked.
		//Stamped to the current turn when one of this fighter's legacy ballistic
		//launchers restocks, read by sibling launchers' whileDocked to early-return
		//(enforces 1 missile per fighter per turn). Not persisted — fresh objects
		//each turn-load have this null, which is the desired reset behaviour.
		public ?int $missileRackReloadedTurn = null;
		//Stage 17 ext: parallel transient gate for Marines::whileDocked.
		//Stamped when a Marines weapon on this fighter restocks, read by
		//sibling Marines weapons to enforce 1 marine per fighter per turn.
		//Same reset-on-load semantics as missileRackReloadedTurn.
		public ?int $marinesReloadedTurn = null;

		//HK Jamming: replay-deterministic disruption roll. On the live Fire Phase
		//advance HkJamming rolls a d20 once per flight and persists it as a
		//hkJammingRoll note on this (sample) fighter; on a replay re-run
		//onIndividualNotesLoaded reads it back into jammingLoadedTurn/Value so the
		//table result reproduces exactly. Only systems[1] (the sample fighter) of a
		//remoteControl flight ever carries these.
		public int $jammingLoadedTurn  = 0;
		public int $jammingLoadedValue = 0;


		public array $possibleCriticals = array();

		/* ⭐ Pre-battle criticals offerable on a FIGHTER. A flight has no hit chart of its
		   own - $possibleCriticals above is empty and a fighter is destroyed rather than
		   critted in play - so without this list the lobby's editor had nothing at all to
		   offer a flight (user request 2026-08-08). See ShipSystem::$preBattleCriticals.

		   ⚠️ EVERY ENTRY IS VERIFIED to be read in a FLIGHT context. A flight has no C&C,
		   so the ship-wide criticals do nothing on one - PenaltyToHit was briefly listed
		   here and is the cautionary example: weapon.php's read of it sits inside
		   `if (!($shooter instanceof FighterFlight) ...)`, so authoring it on a flight
		   stored a wound the engine never looks at. The entries here are read off the
		   SAMPLE fighter (ordinal 1) by ShipClasses::getIniModifier:
		     ReducedIniative        -10 initiative, permanent  (stacks per crit)
		   ⚠️ Ordinal 1 ONLY, which is exactly why the lobby's flight editor writes
		   criticals to every ordinal at once (battleDamage.REF_FLIGHT) rather than per
		   craft.

		   The other three the same branch reads are deliberately absent: Uncontrolled is
		   on PreBattleDamage::$denyList (a Hunter-Killer control marker, not a wound), and
		   ReducedIniativeOneTurn / tmpinidown are one-turn effects - storable, but they
		   would be a turn-1-only initiative nudge on a flight that has not launched yet.
		   Add either if that turns out to be wanted; both pass isValidCriticalType.

		   Before adding to this list, prove the engine reads the critical for a flight:
		   `grep -rn 'hasCritical("Foo"' source/server` and check the receiver is the
		   fighter or the flight, not a C&C / thruster / weapon. */
		protected array $preBattleCriticals = array(
			'ReducedIniative', 'tmpsensordown',);

			
		public array $criticals = array();
		
		
		function __construct(?string $name, array $armour, int $maxhealth, ?int $flight){
			parent::__construct($armour, $maxhealth, 0, 0 );

                    $this->name = $name;
                    $this->flightid = $flight;


		}

		/* HK Jamming: read back this turn's persisted disruption roll (if any) so a
		 * replay scrub reproduces the table result exactly — setCriticals re-runs and
		 * Dice::d is non-deterministic. Mirrors HangarOps' railCritRoll/inadequateRoll
		 * read-back. Then defer to the base hook (which clears individualNotes). */
		/* JUMP_POINTS_PLAN.md Stage 6 - the combat value this FLIGHT had when it left through a
		   jump point. Third member of the preJumpValue/getCVBeforeJump family, after JumpEngine
		   (ships that have a drive) and Structure (ships that do not): a flight has neither, so
		   Movement::applyJumpOut hangs the note on the SAMPLE fighter instead and the flight
		   delegates to it (FighterFlight::getCVBeforeJump).

		   Private, like the other two: nothing here reaches the client (BaseShip already sends the
		   finished combatValue) and a public property would be written into every fighter of every
		   static blueprint. */
		private int|float|string|null $preJumpValue = 0;

		public function getCVBeforeJump(): int|float|string|null{
			return $this->preJumpValue;
		}

		/* RAMMING PROW (Enhancements RAM_PROW; KS rules, user rulings 2026-11-01) - fitted per craft, from the first craft
		   on, by setEnhancementsFighter. "The armor rating of the fighter's front is increased by 2 points" (getArmourBase:
		   a flight reads its armour off ONE craft, getLocations, so the bonus cannot go into $armour itself); every weapon is
		   held straight ahead and fires at -2, and none of its ballistic weapons may be used (Weapon::fitRamProw) - but the
		   Ramming Attack and the Kirishiac Warrior's own rams are rams, not weapons fire, and keep their arcs and their aim;
		   and its ramming factor is +50%, round up, "this includes the extra points of armor" - when the craft rams, or is
		   rammed through its front (ramProwFactor). PROTECTED for $crewQuality's reason: a public default would put a dead
		   key on every craft of every static blueprint. */
		const RAM_PROW_ARMOUR = 2;
		protected bool $ramProw = false;

		public function fitRamProw(): void{
			$this->ramProw = true;
			foreach ($this->systems as $system){
				if (!($system instanceof Weapon)) continue;
				if ($system->isRammingAttack || $system instanceof GlancingRam || $system instanceof WarriorRam) continue;
				$system->fitRamProw();
			}
		}

		public function hasRamProw(): bool{
			return $this->ramProw;
		}

		//a flight's FRONT hit section (FighterFlight::getLocations) - where the prow is
		public static function isProwSection($loc): bool{
			return is_array($loc) && $loc["min"] == 330 && $loc["max"] == 30;
		}

		//"the fighter must be the one doing the ramming, or else be rammed through its forward section"
		public static function isRammedHeadOn($flight, ?BaseShip $rammer): bool{
			return ($flight instanceof FighterFlight) && ($rammer !== null) && self::isProwSection($flight->doGetHitSection($rammer));
		}

		//a prowed craft's ramming factor from its unprowed one: the prow's armour counts, and +50% (round up) when it rams or is rammed head-on
		public static function ramProwFactor($factor, bool $headOn){
			$factor += self::RAM_PROW_ARMOUR;
			return $headOn ? (int)ceil($factor * 3 / 2) : $factor;
		}

		/* HK Jamming: read back this turn's persisted disruption roll (if any) so a
		 * replay scrub reproduces the table result exactly — setCriticals re-runs and
		 * Dice::d is non-deterministic. Mirrors HangarOps' railCritRoll/inadequateRoll
		 * read-back. Then defer to the base hook (which clears individualNotes). */
		public function onIndividualNotesLoaded(TacGamedata $gamedata): void{
			foreach ($this->individualNotes as $note){
				if ($note->notekey === 'hkJammingRoll' && $note->turn == $gamedata->turn){
					$decoded = json_decode($note->notevalue, true);
					if (is_array($decoded) && isset($decoded['roll'])){
						$this->jammingLoadedTurn  = (int)$gamedata->turn;
						$this->jammingLoadedValue = (int)$decoded['roll'];
					}
				}
				if ($note->notekey === 'jumped') $this->preJumpValue = $note->notevalue;
			}
			parent::onIndividualNotesLoaded($gamedata);
		}

		public function stripForJson(): stdClass {
			$strippedSystem = parent::stripForJson();

			$strippedSystem->fighter = true;
			$strippedSystem->location = $this->location;
			$strippedSystem->flightid = $this->flightid;
			//$strippedSystem->systems = $this->systems; 	

			//Improved version that sends stripForJson for fighter systems, not whole systems			
			$strippedSystem->systems = array_map( function($system) {
				$stripped = $system->stripForJson();

				// List of properties to copy if present (required for Replay/UI/Custom Systems)
				$properties = array(
					'fireOrders', //For replay
					'weapon', //For replay
				);

				foreach($properties as $prop){
					if(isset($system->$prop)){
						$stripped->$prop = $system->$prop;
					}
				}

				return $stripped;
			}, $this->systems); 					

			return $strippedSystem;
		}
        
        public function getSpecialAbilityList(array $list): array
        {
            if ($this->isDestroyed())
                return $list;
            
            foreach ($this->systems as $system)
            {
                if ($system instanceof SpecialAbility)
                {
                    foreach ($system->specialAbilities as $effect)
                    {
                        if (!isset($list[$effect]))
                        {
                            $list[$effect] = $system->id;
                        }
                    }
                }
            }
            return $list;
        }
        
		public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{ //redefinition - fighter needs to call this from its own subsystems!
			foreach($this->systems as $ftrSubsystem){
				$ftrSubsystem->criticalPhaseEffects($ship, $gamedata); //hook for Critical phase effects
			}
		}
		
		public function getAdaptiveArmorController(): ?ShipSystem{
			/*this doesn't work for some reason; need to look for AA controller among systems... OTOH a particular fighter doesn't have all that many systems!
			return $this->adaptiveArmorController;*/
			foreach ($this->systems as $fs) {
                if ($fs instanceof AdaptiveArmorController) return $fs;
            }
			return null;
		}
		public function createAdaptiveArmorController(int $AAtotal, int $AApertype, int $AApreallocated): ?ShipSystem{ //$AAtotal, $AApertype, $AApreallocated
			$this->adaptiveArmorController = new AdaptiveArmorController($AAtotal, $AApertype, $AApreallocated); 
			return $this->getAdaptiveArmorController();
		}
		
        public function getSystemById(?int $id): ?ShipSystem{
            foreach ($this->systems as $system){
                if ($system->id == $id){
                    return $system;
                }
            }
            return null;
        }
        
        public function isDisengaged(int|float|bool|null $turn): ?bool{
            if ($this->hasCritical("DisengagedFighter", $turn))
				return true;
        return null; }

        /* Hangar Ops Stage 9.1: parallel to isDisengaged but for fighters
         * that left the flight by entering a hangar (partial dock or
         * partial-launch split). Same "permanent until relaunch" lifetime
         * but distinct so the flight window can render DOCKED separately
         * from DISENGAGED, and the replay audit trail isn't ambiguous.
         */
        public function isDocked(int|float|bool|null $turn): ?bool{
            if ($this->hasCritical("DockedFighter", $turn))
				return true;
        return null; }

        /* Hangar Ops Stage 21.7: left this (docked) flight via a partial launch —
         * now on its own "- Split" row. Gone from this flight, like docked/disengaged. */
        public function isSplitLaunched(int|float|bool|null $turn): ?bool{
            if ($this->hasCritical("SplitLaunchedFighter", $turn))
				return true;
        return null; }

        public function isDestroyed(int|float|bool|null $turn = false): bool{
            if ($this->isDisengaged($turn))
                return true;
            if ($this->isDocked($turn))
                return true;
            if ($this->isSplitLaunched($turn))
                return true;

            return parent::isDestroyed();
        }
		
	public function addFrontSystem(ShipSystem $system): void{
			$this->addSystem($system, 1);
        }

        public function addAftSystem(ShipSystem $system): void{
		$this->addSystem($system, 2);
        }
		
		
	protected function addSystem(ShipSystem $system, int $loc): void{
            $system->location = $loc;
		$system->setParentFighter($this);
		$this->systems[] = $system;
        }

public function setSystemDataWindow(int|float|null $turn): void{
    parent::setSystemDataWindow($turn);			
    foreach ($this->systems as $system){
        $system->setSystemDataWindow($turn);	
    }
}
		
		public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
			parent::onConstructed($ship, $turn, $phase);	
			foreach ($this->systems as $system){
				$system->onConstructed($ship, $turn, $phase);
			}
     
		}
		

	/*function called before firing orders are resolved; weapons with special actions (like auto-fire, combination fire, etc)
		will have their special before firing logic here (like creating additional fire orders!)
		In future, other systems may have similar needs
		For fighter - it needs to call its own subsystems!
	*/
    public function beforeFiringOrderResolution(TacGamedata $gamedata): void
    {
            foreach ($this->systems as $system){
                $system->beforeFiringOrderResolution($gamedata);
            }		
    }		
		
	public function testCritical(?BaseShip $ship, ?TacGamedata $gamedata, array $crits, int|float $add = 0): array{
		$d = Dice::d(10);
		
		$bonusCrit = $this->critRollMod + $ship->critRollMod;	//one-time penalty to dropout roll
		$crits = array_values($crits); //in case some criticals were deleted!
		$flight = $gamedata->getShipById($this->flightid);
		$specialDropout = $flight->getSpecialDropout();

		if($specialDropout){ //Certain factions, like Torvalus have conditional bonuses to dropout rolls! - DK Oct 2025
			$dropOutBonus = $flight->getDropOutBonusSpecial($gamedata);	
		}else{
			$dropOutBonus = $flight->getDropOutBonus();
		}

		if (($d + $dropOutBonus + $bonusCrit) > $this->getRemainingHealth()){
			$crit = new DisengagedFighter(-1, $ship->id, $this->id, "DisengagedFighter", $gamedata->turn);
			$crit->updated = true;
			$this->criticals[] =  $crit;
			$crits[] = $crit;
		}
		return $crits;
	}
		
		
		public function isOfflineOnTurn(int|float|null $turn = null): bool{
			return false;
		}
		
		public function isOverloadingOnTurn(int|float|null $turn = null): bool{
			return false;
		}
		

    public  function getArmourBase(?BaseShip $target, BaseShip $shooter, string $dmgClass, array|OffsetCoordinate|null $pos=null): int{ //gets armor value - from indicated direction if necessary direction 
		//$pos is to be included if launch position is different than firing unit position
		if($pos==null){
			$loc = $target->doGetHitSection($shooter); //finds array with relevant data!
		}else{ //firing position indicated!
			$loc = $target->doGetHitSectionPos($pos); //finds array with relevant data!
		}

		if ($target->hasSpecialAbility("Petals")){ //Does ship have Specialists system?
			$petals = $target->getSystemByName("FtrPetals");
			if($petals->isActive()){
				if($loc["min"] == 210  && $loc["max"] == 330 || $loc["min"] == 30 && $loc["max"] == 150) //Side profiles
				$loc["armour"] -= 2;
			} 
		}

		if ($this->ramProw && self::isProwSection($loc)) $loc["armour"] += self::RAM_PROW_ARMOUR; //Ramming Prow: +2 front armour, this craft only

		return $loc["armour"];
    }
	
	public function getArmourAdaptive(?BaseShip $target, BaseShip $shooter, string $dmgClass, array|OffsetCoordinate|null $pos=null): int|string{ //gets adaptive part of armour
		$armour = 0;
		$AAController = $this->getAdaptiveArmorController(); //AA subsystem of fighter, not of fighter flight
		if($AAController){
			$armour = $AAController->getArmourValue($dmgClass);		
/*$ss = $AAController->getArmourValue($dmgClass);
throw new Exception("getArmourAdaptive (fighter)! $dmgClass $armour");		
*/
		}
		return $armour;
	}
	    
		

    public function onAdvancingGamedata(BaseShip $ship, TacGamedata $gamedata): void
    {
        foreach ($this->systems as $system)
        {
            $system->onAdvancingGamedata($ship, $gamedata);
        }
    }


    public function setInitialSystemData(?BaseShip $ship): void
    {
        foreach ($this->systems as $system)
        {
            $system->setInitialSystemData($ship);
        }
    }

    public function getRammingFactor(): int|float
    {
        $dmg = 0;
        $dmg += $this->maxhealth;
        foreach ($this->armour as $armorvalue) {
            $dmg += $armorvalue;
        }
        return $dmg;
    } //endof function getRammingFactor


    public function checkMissileLoss(?BaseShip $ship, ?TacGamedata $gamedata): void
    {
		$magazine = null;
		foreach($this->systems as $system){
			if($system->name == 'ammoMagazine'){
				$magazine = $system;
				break;
			}
		}

		if($magazine !== null){
            $bestAmmoMode = null;
            $lowestPrice = 9999;
            
            foreach($magazine->ammoCountArray as $modeName => $count){
                // Determine actual available count considering pending removals in this turn
                $availableCount = $count;
                foreach($magazine->getIndividualNotes() as $note){
                    if($note->notekey == 'AmmoUsed' && $note->notevalue == $modeName){
                        $availableCount--;
                    }
                }
                
                if($availableCount > 0){
                    $ammo = $magazine->getAmmo($modeName);
                    if($ammo){
                        $price = $ammo->getPrice($ship);
                        if($price < $lowestPrice){
                            $lowestPrice = $price;
                            $bestAmmoMode = $modeName;
                        }
                    }
                }
            }
            
            if($bestAmmoMode !== null){
                $magazine->doDrawAmmo($gamedata, $bestAmmoMode);
				$crit = new MissileLost(-1, $ship->id, $magazine->id, "MissileLost", $gamedata->turn);
				$crit->updated = true;
				$magazine->setCritical($crit); //$system->criticals[] =  $crit;	
            }
		}
    } //endof function checkMissileLoss


}

?>
