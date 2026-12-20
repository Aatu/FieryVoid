<?php declare(strict_types=1);
/*custom weapons - from StarWars universe (to keep them separate)
*/

/*
	StarWars Ray Shield: does not affect profile
	protects vs all weapoon classes except Matter, Ballistic and SW Ion
	doubly effective vs Raking weapons (to simulate longer burst)
*/
class SWRayShield extends Shield implements DefensiveSystem{
    public ?string $name = "swrayshield";
    public int|string|null $displayName = "Ray Shield";
    public ?string $iconPath = "shield.png";
    public int|bool $boostable = true; //$this->boostEfficiency and $this->maxBoostLevel in __construct() 
    public int|array $baseOutput = 0; //base output, before boost
	
	
 	protected array $possibleCriticals = array( //different than usual B5Wars shield
            16=>"OutputReduced1",
            23=>array("OutputReduced1", "OutputReduced1")
	);
	
    function __construct(int $armour, int $maxhealth, int $powerReq, int $shieldFactor, int $startArc, int $endArc){
        // shieldfactor is handled as output.
        parent::__construct($armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc);
	$this->baseOutput = $shieldFactor;
	$this->boostEfficiency = $powerReq;
	$this->maxBoostLevel = min(2,$shieldFactor); //maximum of +2 effect, costs $powerReq each - but can't more than double shield!
    }
	
    public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
        parent::onConstructed($ship, $turn, $phase);
		$this->tohitPenalty = 0;
		$this->damagePenalty = $this->getOutput();
    }
	
    public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{ //no defensive hit chance change
            return 0;
    }
    private function checkIsFighterUnderShield(BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon): bool{ //no flying under SW shield
        return false;
    }
	
    public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
        if($this->isDestroyed($turn-1) || $this->isOfflineOnTurn()) return 0; //destroyed shield gives no protection
        $output = $this->output + $this->getBoostLevel($turn);
		//Ballistic, Matter, SWIon - passes through!
		//if($weapon->weaponClass == 'Ballistic' || $weapon->weaponClass == 'Matter' || $weapon->weaponClass == 'SWIon' || $weapon->weaponClass == 'Ramming') $output = 0;
		//BALANCE CHANGE - Matter weapons are affected at half efficiency (important vs eg. Orieni and Belt Alliance)
		$output += $this->outputMod; //outputMod itself is negative!
		if($weapon->weaponClass == 'Ballistic' || $weapon->weaponClass == 'SWIon' || $weapon->weaponClass == 'Ramming') $output = 0;
		if($weapon->weaponClass == 'Matter') $output = ceil($output/2);
		if( ($weapon->damageType == 'Raking') && !($this->unit instanceof FighterFlight) ) $output = 2*$output;//Raking - double effect! Feb 2022 - but not vs fighters (due to rule "Raking vs fighters is resolved as Standard)
		$output=max(0,$output); //no less than 0!
        return $output;
    }
	
    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		//$this->output = $this->baseOutput + $this->getBoostLevel($turn); //handled in front end
		$this->data["Basic Strength"] = $this->baseOutput;    
		/* standard shield text is misleading!	
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		*/
		$this->data["Special"] = "Reduces damage from incoming shots by its rating, but does not lower profile. Cannot be flown under.";
		$this->data["Special"] .= "<br>No protection against Ramming, Ballistic or StarWars Ion damage.";
		if (!($this->unit instanceof FighterFlight)) $this->data["Special"] .= "<br>Double effect against Raking weapons."; //Raking vs Fighters should be resolved as Standard
		$this->data["Special"] .= "<br>Half effect (round up) against Matter weapons (game balance, irrelevant in-universe).";
		$this->data["Special"] .= "<br>Can be boosted.";
	}
	  
        private function getBoostLevel(int|float|null $turn): int{
            $boostLevel = 0;
            foreach ($this->power as $i){
                    if ($i->turn != $turn) continue;
                    if ($i->type == 2){
                            $boostLevel += $i->amount;
                    }
            }
            return $boostLevel;
        }
	
} //endof class SWRayShield



class SWFtrBallisticLauncher extends FighterMissileRack //this is generic launcher, which needs separate ammo
{
    public int|float|null $loadingtime = 1;
    public int|float $rangeMod = 0;
    public int|string|null $firingMode = 1;
    public int|float|array $maxAmount = 0;
    public int $priority = 5;
    public array $firingModes = array( 1 => "Spread");  
        //public $animationExplosionScale = 0.25;
	
    
	public string $damageType = 'Pulse'; 
    	public string $weaponClass = "Ballistic"; 
	public bool $noPrimaryHits = true; //cannot hit PRIMARY from outer table
	
	protected int $useDie = 2; //die used for base number of hits
	public int|float $maxpulses = 0;
	
    
    public function setSystemDataWindow(int|float|null $turn): void{
	parent::setSystemDataWindow($turn);
	    $this->data["Special"] = 'Spread mode: 0..1 +1/'. $this->grouping."%, max. ".$this->maxpulses." missiles.";
		$this->data["Special"] .= '<br>Minimum of 1 missile.';
		$this->data["Special"] .= '<br>Cannot penetrate to PRIMARY when hitting outer section.';
    }
	
    function __construct(int|float $maxAmount, int|float $startArc, int|float $endArc, int|float $nrOfShots){
	//number of barrels influences FC, too! +1/2 vs fighters, +1/3 vs ships
	if($this->fireControl[0]!==null) $this->fireControl[0] += floor($nrOfShots/2);
	if($this->fireControl[1]!==null) $this->fireControl[1] += floor($nrOfShots/3);
	if($this->fireControl[2]!==null) $this->fireControl[2] += floor($nrOfShots/3);
	    
        parent::__construct($maxAmount, $startArc, $endArc);
	    
        $Torp = new SWFtrProtonTorpedo($startArc, $endArc,  $nrOfShots, $this->fireControl);
        $this->missileArray = array( 1 => $Torp );
        $this->maxAmount = $maxAmount;
	    //Pulse mode data
	$this->maxpulses = $nrOfShots;
	$this->defaultShots = $nrOfShots;
	//$this->intercept = $nrOfShots; //each weapon needs to calculate this by itself!
	$this->grouping = 35-5*$nrOfShots; //more launchers means better grouping! 
	$this->grouping = max(10,$this->grouping); //but no better than +1 per 10!
    }	
	
	
	//needed as this is not based on Pulse class
        protected function getPulses(int|float|null $turn): int|float
        {
            return Dice::d($this->useDie);
        }
	
	//needed as this is not based on Pulse class
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	
    
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn); //$this->useDie usually
		$pulses -= 1;
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses); //no more than maxpulses
		$pulses=max($pulses,1); //no less than 1
		return $pulses;
	}
	
	
} /*end of SWFtrBallisticLauncher*/



class SWFtrMissile extends MissileFB //generic class; this is AMMO for SWFtrProtonTorpedoLauncher
{
    public int $priority = 5;
	public string $damageType = 'Pulse'; 
    	public string $weaponClass = "Ballistic"; 
	
	
    function __construct(int|float $startArc, int|float $endArc, int|float $noOfLaunchers, ?array $fireControl = null){
	//number of linked launchers affects price!
		$this->cost = ceil($this->cost * ($noOfLaunchers+1) *0.5); //first missile at full price, further ones at 50%! - equals to adding one launcher and discounting them all at 50%
        parent::__construct($startArc, $endArc, $fireControl);
    }
	
    public function getDamage(?FireOrder $fireOrder = null): int|float{        return $this->warheadDamage;   }
    public function setMinDamage(): void{     $this->minDamage = $this->warheadDamage;      }
    public function setMaxDamage(): void{     $this->maxDamage = $this->warheadDamage;      }              
}//end of SWFtrMissile




class SWDirectWeapon extends Pulse{
    /*StarWars weapon - extension of Pulse mode!*/
    public int|float|null $shots = 1;
    public array $firingModes = array( 1 => "Burst");  
	
	//for Pulse mode
	protected int $useDie = 2; //die used for base number of hits
 
    public string $damageType = "Pulse"; //and this should remain!
    public string $weaponClass = "Particle"; //and may be easily overridden
   
	//animation for fighter laser - bigger guns need to change scale :)
	public string $animation = "bolt";
        public array $animationColor = array(225, 0, 0); //I aim at bright red here... Blue for Ion, green for Blasters
        //public $animationExplosionScale = 0.15; //will be set dynamically anyway!
	
	protected int|float $damagebonus = 0;
	protected array $damagebonusArray = array();
    
	function __construct(int|float $armour, int $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc, int|float $nrOfShots){
		$this->maxpulses = $nrOfShots;
		$this->defaultShots = $nrOfShots;
		//$this->intercept = $nrOfShots; //each weapon needs to calculate this by itself!
		$this->grouping = 35-5*$nrOfShots; //more guns means better grouping!
		$this->grouping = max(10,$this->grouping); //but no better than +1 per 10!
		
		//maxhealth and powerReq affected by number of barrels - received is for single -gun mount!
		//size: +25% for each additional gun (was 40% originally, but triple/quad mounts were a bit too large then)
		//power: +65% for each additional gun 
		$maxhealth += $maxhealth*0.25*($nrOfShots-1);
		$powerReq += $powerReq*0.65*($nrOfShots-1);
		$maxhealth = ceil($maxhealth);
		$powerReq = ceil($powerReq);
		
		
		//number of barrels influences FC, too! +1/2 vs fighters, +1/3 vs ships
		if($this->fireControl[0]!==null) $this->fireControl[0] += floor($nrOfShots/2);
		if($this->fireControl[1]!==null) $this->fireControl[1] += floor($nrOfShots/3);
		if($this->fireControl[2]!==null) $this->fireControl[2] += floor($nrOfShots/3);
		
		//let's dynamically set scale depending on damage! - or actuallly not, as default constructor does this
		//$avgDmg = ($this->minDamage+$this->maxDamage) /2;
		//$this->animationExplosionScale = $this->dynamicScale($avgDmg);
		//$this->animationExplosionScale = $this->dynamicScale(0); //average damage will be calculated appropriately
						
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}    
	
        public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Burst mode: 0..1 +1/'. $this->grouping."%, max. ".$this->maxpulses." pulses";
			$this->data["Special"] .= '<br>Minimum of 1 pulse.';
			$this->data["Special"] .= '<br>Alternate firing mode: Salvo: single shot with increased damage but lowered FC (all weapons in battery fire together instead of sequentially).';
        }	
    
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn); //$this->useDie usually
		$pulses -= 1;
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses); //no more than maxpulses
		$pulses=max($pulses,1); //no less than 1
		return $pulses;
	}
	
	/*derives concentrate salvo mode from data of weapon; damage functions must be prepared to consider it!
	  to be called in create function where needed
	  AFTER calling parent::__construct! (else variables like maxpulses may be not yet filled correctly
	*/
	public function addSalvoMode(): void{		
		if($this->defaultShots <2) return; //no point
		$this->firingModes[2] = 'Salvo';
		$this->animationExplosionScaleArray = array(1=>$this->animationExplosionScale, 2=>$this->animationExplosionScale); //will be recalculated in a moment anyway!
		$this->maxpulsesArray = array(1=>$this->maxpulses, 2=>1);
		$this->defaultShotsArray = array(1=>$this->defaultShots, 2=>1);
		$new = min(10,$this->priority+1);//system doesn't accept more than 10 for now
		$this->priorityArray = array(1=>$this->priority, 2=>$new);
		$fc1 = $this->fireControl;
		$fc2 = array($fc1[0]-4, $fc1[1]-2, $fc1[2]-1); //FC of salvo mode: worse (much worse vs fighters)
		$this->fireControlArray = array(1=>$fc1, 2=>$fc2);
		//damage bonus: at least +1 per extra gun (+2 for second gun), but otherwise percentage based
		$damagebonusMin = 2;
		$damagebonusPerc = 20; //percentage: +20% for first gun, +10% for each one after that; counted from average damage
		if($this->defaultShots > 2) {
			$damagebonusMin += $this->defaultShots - 2;//+1 for each barrel after second
			$damagebonusPerc += 10*($this->defaultShots-2);//+10% for each barrel after second
		}
		$avgDmg = ($this->minDamage+$this->maxDamage) /2;
		$damagebonusEffect = $this->damagebonus + max($damagebonusMin,ceil($avgDmg*$damagebonusPerc/100));
		$this->damagebonusArray = array(1=>$this->damagebonus, 2=>$damagebonusEffect);
		
		foreach($this->firingModes as $i=>$modeName){ //recalculating min and max damage - taking into account new firing mode!	    
			$this->changeFiringMode($i);
			$this->setMinDamage(); $this->minDamageArray[$i] = $this->minDamage;
			$this->setMaxDamage(); $this->maxDamageArray[$i] = $this->maxDamage;	
			if (!isset($this->priorityAFArray[$i])){ //if AF priority for this mode is not set - do set it!
				$this->priorityAF = 0; //so setPriorityAF works correctly
				$this->setPriorityAF(); 
				$this->priorityAFArray[$i] = $this->priorityAF;
			}			
			//visual scaling recalculation!
			//$avgDmg = ($this->minDamage+$this->maxDamage) /2;
			//$this->animationExplosionScaleArray[$i] = $this->dynamicScale($avgDmg);
			$this->animationExplosionScaleArray[$i] = $this->dynamicScale(0); //average damage will be calculated appropriately	
		}				
		
		$this->changeFiringMode(1); //reset mode to basic
		
	}
	
	//these will ned to be overridden for each particular weapon! (taking into accunt salvo mode if eligible)
	//public function getDamage($fireOrder){        return ??;   }
	//public function setMinDamage(){     $this->minDamage = 1+$this->damagebonus ;      }
	//public function setMaxDamage(){     $this->maxDamage = 6+$this->damagebonus ;      }
	
	public function changeFiringMode(int|string|null $newMode): void{ //do modify elements not present in usual weapons
		parent::changeFiringMode($newMode);
		if(isset($this->damagebonusArray[$newMode])) $this->damagebonus = $this->damagebonusArray[$newMode];
	}

} //end of class SWDirectWeapon



class SWBallisticWeapon extends Torpedo{
    /*StarWars weapon - extension of Pulse mode!*/
    public array $firingModes = array( 1 => "Spread");  
    public int $priority = 6;
	
	public ?string $iconPath = "starwars/photonTorpedo.png"; //to be changed!

    protected int $useDie = 2; //die used for base number of hits
 
    public string $damageType = "Pulse"; //and this should remain!
    public string $weaponClass = "Ballistic"; //and may be easily overridden
	public bool $noPrimaryHits = true; //cannot hit PRIMARY from outer table
	public int|float $maxpulses = 0;  
	
   
	//animation for capital concussion missile - others need to change things
        public string $animation = "torpedo";
        public array $animationColor = array(90, 170, 190);
		
	
	function __construct(int|float $armour, int $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc, int|float $nrOfShots){
		$this->maxpulses = $nrOfShots;
		$this->defaultShots = $nrOfShots;
		//$this->intercept = $nrOfShots; //each weapon needs to calculate this by itself!
		$this->grouping = 35-5*$nrOfShots; //more launchers means better grouping! let's give them better grouping than direct fire...
		$this->grouping = max(10,$this->grouping); //but no better than +1 per 8!
		
		//maxhealth and powerReq affected by number of barrels - received is for single -gun mount!
		//let size advance quicker than for energy weapons (on account of magazines), and power lower
		//size: +40% for each additional gun (was 55% originally, but this was reduced when direct fire weapons size was reduced)
		//power: +35% for each additional gun 
		$maxhealth += $maxhealth*0.40*($nrOfShots-1);
		$powerReq += $powerReq*0.35*($nrOfShots-1);
		$maxhealth = ceil($maxhealth);
		$powerReq = ceil($powerReq);
		//number of barrels influences FC, too! +1/2 vs fighters, +1/3 vs ships
		if($this->fireControl[0]!==null) $this->fireControl[0] += floor($nrOfShots/2);
		if($this->fireControl[1]!==null) $this->fireControl[1] += floor($nrOfShots/3);
		if($this->fireControl[2]!==null) $this->fireControl[2] += floor($nrOfShots/3);
				
		//let's dynamically set scale depending on damage!
		$avgDmg = ($this->minDamage+$this->maxDamage) /2;
		$this->animationExplosionScale = $this->dynamicScale($avgDmg);
		
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}    
	
	
        public function setSystemDataWindow(int|float|null $turn): void{
	    $this->data["Special"] = 'Spread mode: 0..1 +1/'. $this->grouping."%, max. ".$this->maxpulses." missiles";
		$this->data["Special"] .= '<br>Minimum of 1 missile.';
		$this->data["Special"] .= '<br>Cannot penetrate to PRIMARY when hitting outer section.';
		$this->data["Special"] .= '<br>Benefits from offensive EW.';
            parent::setSystemDataWindow($turn);
        }
	
	
	//needed as this is not based on Pulse class
        protected function getPulses(int|float|null $turn): int|float
        {
            return Dice::d($this->useDie);
        }
	
	//needed as this is not based on Pulse class
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	    
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn); //$this->useDie usually
		$pulses -= 1;
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses); //no more than maxpulses
		$pulses=max($pulses,1); //no less than 1
		return $pulses;
	}
	
	//these will ned to be overridden for each particular weapon!
	//public function getDamage($fireOrder){        return ??;   }
	//public function setMinDamage(){     $this->minDamage = 1+$this->damagebonus ;      }
	//public function setMaxDamage(){     $this->maxDamage = 6+$this->damagebonus ;      }

} //end of class SWBallisticWeapon




/*base class for StarWars Ion weapons*/
/*compared to SW Lasers: a bit better range, but poor FC and damage (and possible RoF as well)*/
class SWIon extends SWDirectWeapon{
    public ?string $name = "swion";
    public int $priority = 10; //Ions usually fire last, to take advantage of induced criticals
 
    public string $weaponClass = "SWIon"; //weapon class
	  
    public array $animationColor =  array( 80, 150, 250); //scale is derived from damage
	
	
    public function setSystemDataWindow(int|float|null $turn): void{
      parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
      $this->data["Special"] .= "Damage may cause power shortages.";      
      $this->data["Special"] .= "<br>Increased chance of critical on systems damaged."; 
    }
	
	function dynamicScale(int|float $avgDmg, int|float $multiplier = 1): int|float{ //Ion damage is small compared to weapon size - that's because of non-damaging effects involved; derive scale from larger damage yield - one that would be expected from comparable Laser weapon!
		return parent::dynamicScale($avgDmg,max(1.75,$multiplier)); //multiplier of no less than 1.75 
	}
	
    protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ //make vulnerable to next critical
	if ($system->advancedArmor) return;
//	if ($system->hardAdvancedArmor) return; //no additional effect on Hardened Advanced Armor - GTS
      $dmg = $damage - $armour;
      if($dmg<=0) return; //no damage was actually done
      SWIonHandler::addDamage($ship, $system, $dmg);//possibly cause power shortage
      if($system->isDestroyed()) return; //destroyed system - vulnerability to critical is irrelevant
      if($system instanceof Structure) return; //structure does not suffer critical hits anyway

      while($dmg>0){
	      $dmg--;
	      $system->critRollMod++;
      }
    }

} //end of class SWIon



/*static class to handle accumulating Ion damage*/
class SWIonHandler{
	private static $accumulatedIonDmg = array();
	//private static $power = 1.4; //effect magnitude from hit: damage ^power
	private static $free = 2; //this much damage doesn't cause anything
	private static $threshold = 6; //this much damage (after $free) causes power shortage
	private static $turn = 0; //turn for which data is held

	
	public static function addDamage(?BaseShip $targetUnit, ?ShipSystem $targetSystem, int|float $dmgInflicted): void{
		if($dmgInflicted<1) return;//no point if no damage was actually done
		if($targetSystem->advancedArmor) return;//Advanced Armor prevents additional effects
//		if ($targetSystem->hardAdvancedArmor) return; //no additional effect on Hardened Advanced Armor - GTS
		if($targetUnit instanceof FighterFlight) return;//no effect on fighters
		if ($targetUnit->isDestroyed()) return; //no point in doing anything
		$baseDmg = $dmgInflicted;//$baseDmg = $dmgInflicted+1; //boost light damage a bit (..or not)
		/* this reduction proved to be too much!
		if(($targetSystem->displayName != 'Structure') && (!($targetSystem instanceof Reactor)) ){ //half damage counts 
			$baseDmg = ceil($dmgInflicted/2);
		}
		*/
		$effect = $baseDmg;//$effect = pow($baseDmg,SWIonHandler::$power);
		$targetID = $targetUnit->id;
		$currentTurn = TacGamedata::$currentTurn;
		if(SWIonHandler::$turn != $currentTurn){
			SWIonHandler::$accumulatedIonDmg = array();//clear everything, it's not current data
			SWIonHandler::$turn = $currentTurn;
		}
		if(!isset(SWIonHandler::$accumulatedIonDmg[$targetID]))SWIonHandler::$accumulatedIonDmg[$targetID]=0;
		SWIonHandler::$accumulatedIonDmg[$targetID]+=$effect;
		$threshold = SWIonHandler::$free+SWIonHandler::$threshold;
		while(SWIonHandler::$accumulatedIonDmg[$targetID]>$threshold){
			SWIonHandler::$accumulatedIonDmg[$targetID] -= SWIonHandler::$threshold;
			//cause power shortage...
			$reactor = $targetUnit->getSystemByName("Reactor");
			if($reactor instanceof Reactor){ //just making sure!
				$crit = new OutputReduced1(-1, $targetID, $reactor->id, "OutputReduced1", $currentTurn);
				$crit->updated = true;
				$reactor->criticals[] =  $crit;
			}
		}
	}
}//endof class SWIonHandlerHandler





class SWFighterLaser extends SWDirectWeapon{
    /*StarWars fighter weapon - a Particle weapon!*/
    public ?string $name = "SWFighterLaser";
    public int|string|null $displayName = "Fighter Laser";
	
    public int $priority = 3;
    public int|float|null $loadingtime = 1;
    public int|float $rangePenalty = 2;
    public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
	protected int|float $damagebonus = 0;   
    
	function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots){
		$this->damagebonus = $damagebonus;
		$this->intercept = $nrOfShots;

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/swFighter".$nr.".png";
		
		if($damagebonus > 2) $this->priority++;
		if($damagebonus > 4) $this->priority++;		
		if($damagebonus > 6) $this->priority++;
		
		parent::__construct(0, 1, 0, $startArc, $endArc, $nrOfShots);
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }

} //end of class SWFighterLaser




class SWFighterIon extends SWIon{
    /*StarWars fighter Ion weapon*/
    public ?string $name = "SWFighterIon";
    public int|string|null $displayName = "Fighter Ion Cannon";	  
	  

    public int|float|null $loadingtime = 1;
    public int|float $rangePenalty = 1.5; //poor FC, but good range compared to Lasers! Perhaps lower rate of fire, too - but that would not be noticeable on fighter weapons (maybe in damage)
    public array $fireControl = array(-3, -1, -1); // fighters, <mediums, <capitals

    public bool $exclusive = false; //can be always overridden in particular fighter!
    public bool $isLinked = true; //indicates that this is linked weapon
    public int $priority = 10;	//always at the end of the queue, due to extra dropot effect
    protected int|float $damagebonus = 0;     	
	
	function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots){
		$this->damagebonus = $damagebonus;
		$this->intercept = 0;
		
		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsIonFtr".$nr.".png";
			
		parent::__construct(0, 1, 0, $startArc, $endArc, $nrOfShots);
		$this->addSalvoMode();
	}    	  
    
    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(4)+$this->damagebonus;   }
    public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
    public function setMaxDamage(): void{     $this->maxDamage = 4+$this->damagebonus ;      }
	
} //end of class SWFighterIon
    



class SWFtrProtonTorpedoLauncher extends SWFtrBallisticLauncher //this is launcher, which needs separate ammo
{
	//proton torpedo launcher for fighters
    public ?string $name = "SWFtrProtonTorpedo";
    public string $missileClass = "Torpedo";
    public int|string|null $displayName = "Fighter Proton Torpedo";

    public int|float|null $loadingtime = 1;
    public int|float $rangeMod = 0;
    public int|string|null $firingMode = 1;
    public int|float|array $maxAmount = 0;
    public int $priority = 5;
    public array $fireControl = array(-4, -1, 0); // fighters, <mediums, <capitals 
	
    function __construct(int $maxAmount, int $startArc, int $endArc, int $noOfShots){
	//appropriate icon (number of barrels)...
	$nr = min(4, $noOfShots); //images are not unlimited
	$this->iconPath = "starwars/mjsLightProton".$nr.".png";
	    
        parent::__construct($maxAmount, $startArc, $endArc, $noOfShots);
        $Torp = new SWFtrProtonTorpedo($startArc, $endArc, $noOfShots, $this->fireControl);
        $this->missileArray = array( 1 => $Torp );
        $this->maxAmount = $maxAmount;
    }
	
} //end of SWFtrProtonTorpedoLauncher




class SWFtrProtonTorpedo extends SWFtrMissile //this is AMMO for SWFtrProtonTorpedoLauncher
{
    public ?string $name = "SWFtrProtonTorpedo";
    public string $missileClass = "FtrTorpedo";
    public int|string|null $displayName = "Fighter Proton Torpedo";
    public int|float $cost = 6;
    public int $warheadDamage = 11;
    public $amount = 0;
    public int|float $range = 8;
    public int $distanceRange = 16;
    public int|float $hitChanceMod = 0;
    public int $priority = 2;
	public string $damageType = 'Pulse'; 
    	public string $weaponClass = "Ballistic"; 
	
    function __construct(int|float $startArc, int|float $endArc, int|float $noOfShots, ?array $fireControl = null){
        parent::__construct($startArc, $endArc, $noOfShots, $fireControl);
    }
	
    public function getDamage(?FireOrder $fireOrder = null): int{        return $this->warheadDamage;   }
    public function setMinDamage(): void{     $this->minDamage = $this->warheadDamage;      }
    public function setMaxDamage(): void{     $this->maxDamage = $this->warheadDamage;      }              
}//end of SWFtrProtonTorpedo



class SWFtrConcMissileLauncher extends SWFtrBallisticLauncher //this is launcher, which needs separate ammo
{
    public ?string $name = "SWFtrConcMissileLauncher";
    public string $missileClass = "FtrMissile";
    public int|string|null $displayName = "Fighter Concussion Missile";
    public int|float|null $loadingtime = 1;
    public int|float $rangeMod = 0;
    public int|string|null $firingMode = 1;
    public int|float|array $maxAmount = 0;
    public int $priority = 3; //that's really light missile
    public array $fireControl = array(2, 1, 0); // fighters, <mediums, <capitals 
        //public $animationExplosionScale = 0.15;
	
    function __construct(int $maxAmount, int $startArc, int $endArc, int $noOfShots){
	//appropriate icon (number of barrels)...
	$nr = min(4, $noOfShots); //images are not unlimited
	$this->iconPath = "starwars/mjsLightConcussion".$nr.".png";
	    
        parent::__construct($maxAmount, $startArc, $endArc, $noOfShots);
        $Torp = new SWFtrConcMissile($startArc, $endArc, $noOfShots, $this->fireControl);
        $this->missileArray = array( 1 => $Torp );
        $this->maxAmount = $maxAmount;
    }
	
} //end of SWFtrConcMissileLauncher
class SWFtrConcMissile extends SWFtrMissile //this is AMMO for SWFtrConcMissileLauncher
{
    public ?string $name = "SWFtrConcMissile";
    public string $missileClass = "FtrMissile";
    public int|string|null $displayName = "Fighter Concussion Missile";
    public int|float $cost = 2;
    public int $warheadDamage = 6;
    public $amount = 0;
    public int|float $range = 6;
    public int $distanceRange = 18;
    public int|float $hitChanceMod = 0;
    public int $priority = 2;
	public string $damageType = 'Pulse'; 
    	public string $weaponClass = "Ballistic"; 
        //public $animationExplosionScale = 0.15;
	
    function __construct(int|float $startArc, int|float $endArc, int|float $noOfShots, ?array $fireControl = null){
        parent::__construct($startArc, $endArc, $noOfShots, $fireControl);
    }
	
    public function getDamage(?FireOrder $fireOrder = null): int{        return $this->warheadDamage;   }
    public function setMinDamage(): void{     $this->minDamage = $this->warheadDamage;      }
    public function setMaxDamage(): void{     $this->maxDamage = $this->warheadDamage;      }              
}//end of SWFtrConcMissile






class SWLightLaser extends SWDirectWeapon{
    /*StarWars lightest ship-mounted laser - essentially fighter weapon on ship housing!
      optimized for antifighter action (and interception)
    */
    /*d6+2 damage as a single gun
      2 structure, 0.5 power usage as a single gun
    */
    public ?string $name = "SWLightLaser";
    public int|string|null $displayName = "Light Laser";
	
    public int $priority = 3;
    public int|float|null $loadingtime = 1;
    public int|float $rangePenalty = 2;
    public array $fireControl = array(4, 2, 1); // fighters, <mediums, <capitals
   
    
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = $nrOfShots;

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/swFighter".$nr.".png";
		
		parent::__construct($armor, 2, 0.5, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(6)+2 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 3+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 8+$this->damagebonus ;      }

} //end of class SWLightLaser



class SWMediumLaser extends SWDirectWeapon{
    /*StarWars standard ship-mounted laser - an universal (if still very light) weapon
    */
    public ?string $name = "SWMediumLaser";
    public int|string|null $displayName = "Medium Laser";
	
    public int $priority = 3;
    public int|float|null $loadingtime = 1;
    public int|float $rangePenalty = 1.5; // 3 per 2 hexes
    public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals
       
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = floor($nrOfShots*0.9); //this gives distinctly worse interception than light laser

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsLaserMedium".$nr.".png";
		
		parent::__construct($armor, 3, 0.7, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(6)+4 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 5 +$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 10 +$this->damagebonus ;      }

} //end of class SWMediumLaser



class SWHeavyLaser extends SWDirectWeapon{
    /*StarWars heaviest ship-mounted laser - for heavier work turbolasers are preferred
    */
    public ?string $name = "SWHeavyLaser";
    public int|string|null $displayName = "Heavy Laser";
	
    public int $priority = 4;
    public int|float|null $loadingtime = 2;
    public int|float $rangePenalty = 1; 
    public array $fireControl = array(1, 2, 3); // fighters, <mediums, <capitals
    
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = floor($nrOfShots*0.5); //this gives very poor interception, but still interception is possible

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsLaserHvy".$nr.".png";
		
		parent::__construct($armor, 4, 1.1, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(8)+4 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 5 +$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 12 +$this->damagebonus ;      }

} //end of class SWHeavyLaser




class SWMediumLaserAF extends SWDirectWeapon{
    /*StarWars anti-fighter medium laser - for Lancer mainly
    */
    public ?string $name = "SWMediumLaserAF";
    public int|string|null $displayName = "AF Medium Laser";
	
    public int $priority = 3;
    public int|float|null $loadingtime = 1;
    public int|float $rangePenalty = 1.5; // 3 per 2 hexes
    public array $fireControl = array(6, 2, 0); // fighters, <mediums, <capitals
      
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = floor($nrOfShots*1); //this gives distinctly worse interception than light laser

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsLaserMedium".$nr.".png";
		
		parent::__construct($armor, 3, 0.7, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(6)+4 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 5 +$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 10 +$this->damagebonus ;      }

} //end of class SWMediumLaser






class SWLightTLaser extends SWDirectWeapon{
    /*StarWars lightest turbolaser - roughly comparable to heavy laser, but more dependable vs ships and longer ranged than lasers (but doing less raw damage)
    */
    public ?string $name = "SWLightTLaser";
    public int|string|null $displayName = "Light Turbolaser";
	
    public int $priority = 4;
    public int|float|null $loadingtime = 2;
    //public $rangePenalty = 1; //21.07.2022: changed to -2/3hexes as per Wolfgang's request
	public int|float $rangePenalty = 0.66;
    //public $fireControl = array(-1, 2, 3); // fighters, <mediums, <capitals
	public array $fireControl = array(-2, 2, 3); // AF FC cut down when range was increased
	public array $animationColor = array(245, 0, 0); //let's make it brighter than regular lasers :)
	
	
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = 0;

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsTLaserLight".$nr.".png";
		
		parent::__construct($armor, 4, 1.1, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(6)+6 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 7+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 12+$this->damagebonus ;      }

} //end of class SWLightTLaser



class SWMediumTLaser extends SWDirectWeapon{
    /*StarWars standard turbolaser - relaively good-ranged antiship weapon
    */
    public ?string $name = "SWMediumTLaser";
    public int|string|null $displayName = "Medium Turbolaser";
	
    public int $priority = 4;
    public int|float|null $loadingtime = 2;
    public int|float $rangePenalty = 0.5;
    public array $fireControl = array(-3, 1, 3); // fighters, <mediums, <capitals
	public array $animationColor = array(245, 0, 0); //let's make it brighter than regular lasers :)
	
    
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = 0;

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsTLaserMedium".$nr.".png";
		
		parent::__construct($armor, 5, 2, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(8)+6 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 7+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 14+$this->damagebonus ;      }

} //end of class SWMediumTLaser




class SWHeavyTLaser extends SWDirectWeapon{
    /*StarWars heavy turbolaser - excellent if slow-firing andiship weapon
    */
    public ?string $name = "SWHeavyTLaser";
    public int|string|null $displayName = "Heavy Turbolaser";
	
    public int $priority = 5;
    public int|float|null $loadingtime = 3;
    public int|float $rangePenalty = 0.33;
    public array $fireControl = array(-6, 0, 3); // fighters, <mediums, <capitals
	public array $animationColor = array(245, 0, 0); //let's make it brighter than regular lasers :)   
    
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = 0;

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsTLaserHvy".$nr.".png";
		
		parent::__construct($armor, 6, 4, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(6,2)+7 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 9+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 19+$this->damagebonus ;      }

} //end of class SWHeavyTLaser





class SWHeavyTLaserBattery extends SWDirectWeapon{
    /*StarWars heavy turbolaser - excellent if slow-firing andiship weapon
    */
    public ?string $name = "SWHeavyTLaserBattery";
    public int|string|null $displayName = "Heavy Turbolaser Battery";
	
    public int $priority = 6;
    public int|float|null $loadingtime = 4;
    public int|float $rangePenalty = 0.25;
    public array $fireControl = array(-8, -1, 3); // fighters, <mediums, <capitals
	public array $animationColor = array(245, 0, 0); //let's make it brighter than regular lasers :)   
    
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = 0;

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/newTLaserHvy".$nr.".png";

		parent::__construct($armor, 7, 4, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(10,2)+7 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 9+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 27+$this->damagebonus ;      }

} //end of class SWHeavyTLaserBattery






class SWLightLaserE extends SWLightLaser{
    public ?string $name = "SWLightLaserE";
    public int|string|null $displayName = "Light Laser (Early)";
	
    public int $priority = 3;
    public int|float|null $loadingtime = 1;
    public int|float $rangePenalty = 2;
    public array $fireControl = array(3, 2, 1); // fighters, <mediums, <capitals

	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(6)+1 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 2+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 7+$this->damagebonus ;      }
} //end of class SWLightLaserE
class SWMediumLaserE extends SWMediumLaser{
    /*StarWars standard ship-mounted laser - an universal (if still very light) weapon
    */
    public ?string $name = "SWMediumLaserE";
    public int|string|null $displayName = "Medium Laser (Early)";
	
    public int $priority = 3;
    public int|float|null $loadingtime = 1;
    public int|float $rangePenalty = 1.5; // 3 per 2 hexes
    public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(8)+2 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 3 +$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 10 +$this->damagebonus ;      }
} //end of class SWMediumLaserE
class SWHeavyLaserE extends SWHeavyLaser{
    public ?string $name = "SWHeavyLaserE";
    public int|string|null $displayName = "Heavy Laser (Early)";
	
    public int $priority = 4;
    public int|float|null $loadingtime = 2;
    public int|float $rangePenalty = 1; 
    public array $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals

	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(8)+3 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 4 +$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 11 +$this->damagebonus ;      }
} //end of class SWHeavyLaserE
class SWLightTLaserE extends SWLightTLaser{
    public ?string $name = "SWLightTLaserE";
    public int|string|null $displayName = "Light Turbolaser (Early)";
	
    public int $priority = 4;
    public int|float|null $loadingtime = 2;
    public int|float $rangePenalty = 1;
    public array $fireControl = array(-2, 2, 3); // fighters, <mediums, <capitals
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(6)+5 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 6+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 11+$this->damagebonus ;      }
} //end of class SWLightTLaserE
class SWMediumTLaserE extends SWMediumTLaser{
    public ?string $name = "SWMediumTLaserE";
    public int|string|null $displayName = "Medium Turbolaser (Early)";
	
    public int $priority = 4;
    public int|float|null $loadingtime = 3;
    public int|float $rangePenalty = 0.6;
    public array $fireControl = array(-4, 1, 3); // fighters, <mediums, <capitals    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(8)+6 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 7+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 14+$this->damagebonus ;      }
} //end of class SWMediumTLaser
class SWHeavyTLaserE extends SWHeavyTLaser{
    public ?string $name = "SWHeavyTLaserE";
    public int|string|null $displayName = "Heavy Turbolaser (Early)";
	
    public int $priority = 5;
    public int|float|null $loadingtime = 4;
    public int|float $rangePenalty = 0.4;
    public array $fireControl = array(-7, 0, 3); // fighters, <mediums, <capitals
   
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(6,2)+7 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 9+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 19+$this->damagebonus ;      }
} //end of class SWHeavyTLaserE


																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																																											


class SWLightIon extends SWIon{
    /*StarWars lightest shipborne ion cannon - equivalent of appropriate TURBOLaser (less damage and FC and RoF, more range)
    */
    public ?string $name = "SWLightIon";
    public int|string|null $displayName = "Light Ion Cannon";
	
    public int $priority = 10;
    public int|float|null $loadingtime = 2;
    public int|float $rangePenalty = 0.75; //-3/4 hexes
    public array $fireControl = array(-4, 1, 2); // fighters, <mediums, <capitals
   	
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = 0;

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsIonLight".$nr.".png";
		
		parent::__construct($armor, 4, 1.1, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(4)+4 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 5+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 8+$this->damagebonus ;      }

} //end of class SWLightTIon



class SWMediumIon extends SWIon{
    /*StarWars standard shipborne ion cannon - equivalent of appropriate TURBOLaser (less damage and FC and RoF, more range)
    */
    public ?string $name = "SWMediumIon";
    public int|string|null $displayName = "Medium Ion Cannon";
	
    public int $priority = 10;
    public int|float|null $loadingtime = 3;
    public int|float $rangePenalty = 0.33; //-1/3 hexes
    public array $fireControl = array(-6, 0, 2); // fighters, <mediums, <capitals
       
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = 0;

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsIonMedium".$nr.".png";
		
		parent::__construct($armor, 5, 2, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(5)+5 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 6+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 10+$this->damagebonus ;      }

} //end of class SWMediumTIon




class SWHeavyIon extends SWIon{
    /*StarWars heaviest shipborne ion cannon - equivalent of appropriate TURBOLaser (less damage and FC and RoF, more range)
    */
    public ?string $name = "SWHeavyIon";
    public int|string|null $displayName = "Heavy Ion Cannon";
	
    public int $priority = 10;
    public int|float|null $loadingtime = 4;
    public int|float $rangePenalty = 0.25; //-1/4 hexes!
    public array $fireControl = array(null, -1, 1); // fighters, <mediums, <capitals
	
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = 0;

		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsIonHvy".$nr.".png";
		
		parent::__construct($armor, 6, 4, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		$this->addSalvoMode();
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(4,2)+5 +$this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = 7+$this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 15+$this->damagebonus ;      }

} //end of class SWHeavyIon


/*shipborne concussion missile launcher - implemented as torpedo
   can use EW, no seeking head
*/
class SWCapitalConcussion extends SWBallisticWeapon{
        public ?string $name = "SWCapitalConcussion";
        public int|string|null $displayName = "Capital Concussion Missile";
        public int|float $range = 16;
	public int $distanceRange = 24;
        public int|float|null $loadingtime = 3;
        
        public array $fireControl = array(-6, -1, 0); // fighters, <mediums, <capitals 

	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsCapConcussion".$nr.".png";
		
		parent::__construct($armor, 6, 0.4, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
	}    
        
        public function getDamage(?FireOrder $fireOrder): int{        return 15;   }
        public function setMinDamage(): void{     $this->minDamage = 15;      }
        public function setMaxDamage(): void{     $this->maxDamage = 15 ;     }
    
}//endof class SWCapitalConcussion


/*shipborne proton torpedo launcher - implemented as torpedo
   can use EW, no seeking head
*/
class SWCapitalProton extends SWBallisticWeapon{
        public ?string $name = "SWCapitalProton";
        public int|string|null $displayName = "Capital Proton Torpedo";
        public int|float $range = 20;
	public int $distanceRange = 30;
        public int|float|null $loadingtime = 3;
        
        public array $fireControl = array(-8, 0, 1); // fighters, <mediums, <capitals 

        public array $animationColor = array(150, 190, 230);
	
	
	function __construct(int $armor, int $startArc, int $endArc, int $noOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		//appropriate icon (number of barrels)...
		$nr = min(4, $noOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsCapProton".$nr.".png";
		
		parent::__construct($armor, 7, 0.4, $startArc, $endArc, $noOfShots); //maxhealth and powerReq for single gun mount!
	}    
        
        public function getDamage(?FireOrder $fireOrder): int{        return 18;   }
        public function setMinDamage(): void{     $this->minDamage = 18;      }
        public function setMaxDamage(): void{     $this->maxDamage = 18 ;     }
    
}//endof class SWCapitalProton


/*shipborne concussion missile launcher (fighter-sized) - implemented as torpedo
   can use EW, no seeking head
*/
class SWAntifighterConcussion extends SWBallisticWeapon{
        public ?string $name = "SWAntifighterConcussion";
        public int|string|null $displayName = "Antifighter Missile";
        public int|float $range = 9; //better than fighter-launched version - assume shipborne sensors can hand-off to the missile at greater range
	public int $distanceRange = 18;
        public int|float|null $loadingtime = 1;
	public int $priority = 3;
	
        public array $fireControl = array(2, 1, 0); // fighters, <mediums, <capitals 

	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsLightConcussion".$nr.".png";
		
		parent::__construct($armor, 3, 0.1, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
	}    
        
        public function getDamage(?FireOrder $fireOrder): int{        return 6;   }
        public function setMinDamage(): void{     $this->minDamage = 6;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6 ;     }
    
}//endof class SWCapitalConcussion



class SWTractorBeam extends SWDirectWeapon{
    /*StarWars Tractor Beam 
    */
    /*weapon that does no damage, but limits targets' maneuvrability next turn ('target held by tractor beam')
    */
    public ?string $name = "SWTractorBeam";
    public int|string|null $displayName = "Tractor Beam";
	
    public int $priority = 10; //let's fire last
    public int|float|null $loadingtime = 1;
    public int|float $rangePenalty = 1;
    public int|float $intercept = 0;
    public array $fireControl = array(null, 2, 4); // can't fire at fighters, incompatible with crit behavior!
   
	//let's animate this as a very wide beam...
	public string $animation = "laser";
        public array $animationColor = array(55, 55, 55);
        public int|float $animationExplosionScale = 0.8; //make animation really large!

	 public bool $uninterceptable = true;
	
 	protected array $possibleCriticals = array( //no point in damage reduced crit
            14=>"ReducedRange"
	);
	
    public function setSystemDataWindow(int|float|null $turn): void{
      parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
      $this->data["Special"] .= "Does no damage, but holds target next turn";      
      $this->data["Special"] .= " limiting its maneuvering options"; 
      $this->data["Special"] .= " (-1 thrust and -20 Initiative next turn).";  
      $this->data["Special"] .= "Uninterceptable.";    
    }	
    
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		$this->intercept = 0;
		$this->iconPath = "tractorBeam.png";
		
		parent::__construct($armor, 6, 4, $startArc, $endArc, $nrOfShots); //maxhealth and powerReq for single gun mount!
		//$this->addSalvoMode(); //no salvo mode for Tractor!
	}    
	
	protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ //target is held critical on PRIMARY Structure!
		//marked to C&C
		$CnC = $ship->getSystemByName("CnC");
		if($CnC){
			$crit = new swtargetheld(-1, $ship->id, $CnC->id, 'swtargetheld', $gamedata->turn); 
			$crit->updated = true;
		    $CnC->criticals[] =  $crit;
		}
	}
	
	public function getDamage(?FireOrder $fireOrder): int{ return  0;   }
	public function setMinDamage(): void{   $this->minDamage =  0 ;      }
	public function setMaxDamage(): void{   $this->maxDamage =  0 ;      }
} //end of class SWTractorBeam




class SWFighterASLaserR extends SWDirectWeapon{
    /*StarWars fighter weapon - a Particle weapon!
		This is B-Wing Prototype's antiship weapon (Raking!)
	*/
    public ?string $name = "SWFighterASLaserR";
    public int|string|null $displayName = "Antiship Laser Prototype";
	
    public int $priority = 6; //very large fighter weapon all right!
    public int|float|null $loadingtime = 3;
    public int|float $rangePenalty = 1.5;//-3 per 2 hexes
    public array $fireControl = array(-4, 0, 0); // fighters, <mediums, <capitals
    public int|float $intercept = 0;

	protected int|float $damagebonus = 0;
	protected int|float $damagedice = 0;

   
	public string $damageType = 'Raking'; //consistent with on-screen longer burst
    public string $weaponClass = "Particle"; 
    
	function __construct(int $startArc, int $endArc, int $damagedice = 3, int $damagebonus = 12){
		$this->damagedice = max(1,$damagedice);
		$this->damagebonus = $damagebonus;
		$this->intercept = 0;

		$this->iconPath = "starwars/mjsLaserHvy1.png"; //it's a large weapon
		
		parent::__construct(0, 1, 0, $startArc, $endArc, 1);
		//$this->addSalvoMode(); //no salvo mode
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6,$this->damagedice) + $this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = $this->damagedice + $this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 6 * $this->damagedice + $this->damagebonus ;      }

} //end of class SWFighterLaserR




class SWFighterASLaser extends SWDirectWeapon{
    /*StarWars fighter weapon - a Particle weapon!
		This is B-Wing's antiship weapon
	*/
    public ?string $name = "SWFighterASLaser";
    public int|string|null $displayName = "Antiship Laser";
	
    public int $priority = 6; //very large fighter weapon all right!
    public int|float|null $loadingtime = 2;
    public int|float $rangePenalty = 1.5;//-3 per 2 hexes
    public array $fireControl = array(-4, 0, 0); // fighters, <mediums, <capitals
    public int|float $intercept = 0;

	protected int|float $damagebonus = 0;
	protected int|float $damagedice = 0;

   
	public string $damageType = 'Standard'; //consistent with on-screen longer burst
    public string $weaponClass = "Particle"; 
    
	function __construct(int $startArc, int $endArc, int $damagedice = 2, int $damagebonus = 4){
		$this->damagedice = max(1,$damagedice);
		$this->damagebonus = $damagebonus;
		$this->intercept = 0;

		$this->iconPath = "starwars/mjsLaserHvy1.png"; //it's a large weapon
		
		
		parent::__construct(0, 1, 0, $startArc, $endArc, 1);
		//$this->addSalvoMode(); //no salvo mode
	}    
	
	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6,$this->damagedice) + $this->damagebonus;   }
	public function setMinDamage(): void{     $this->minDamage = $this->damagedice + $this->damagebonus ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 6 * $this->damagedice + $this->damagebonus ;      }

} //end of class SWFighterLaser



?>
