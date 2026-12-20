<?php declare(strict_types=1);

	//common  functionality of Antimatter weapons
	class AntimatterWeapon extends Weapon{   
        public string $animation = "bolt";     
		public array $animationColor = array(0, 184, 230);
        //public $projectilespeed = 10;
        //public $animationWidth = 1;
        //public $animationExplosionScale = 0.3;
        //public $trailLength = 5;
		
		public bool $doubleRangeIfNoLock = true; //if no lock-on is achieved - double the range instead of range penalty
		public bool $specialRangeCalculation = true; //to inform front end that it should use weapon-specific range penalty calculation - such a method should be present in .js!
		
		public string $damageType = "Standard";
    	public string $weaponClass = "Antimatter"; 
		public int|string|null $firingMode = "Standard";
		
		public int $rngNoPenalty = 1; //maximum range at which weapon suffers no penalty
		public array $rngNoPenaltyArray = array();
		public int $rngNormalPenalty = 2;//maximum range at which weapon suffers regular penalty
		public array $rngNormalPenaltyArray = array();
		public int $maxX = 10; //maximum value of X
		public array $maxXArray = array(); //For Antimatter shredder	
		public string $dmgEquation = '2X+5'; //to be able to automatically incorporate this into weapon description
		public array $dmgEquationArray = array(); //For AntimatterShredder	
		//effect: 
		// - for range up to $rngNoPenalty weapon suffers no penalty
		// - for ranges higher than $rngNoPenalty up to $rngNormalPenalty weapon suffers regular range penalty
		// - for ranges above $rngNormalPenalty weapon suffers double range penalty
		
		//Antimatter weapons suffer distinct versions of criticals
		protected array $possibleCriticals = array(14 => "ReducedRangeAntimatter", 19 => "ReducedDamageAntimatter", 25 => array("ReducedRangeAntimatter", "ReducedDamageAntimatter"));
		
		
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
			$this->addTag('Weapon'); //needed to properly allocate hits on Vree ships, where most of these weapons are used
        }
		
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Range brackets"] = 'No penalty up to ' . $this->rngNoPenalty . ' / Normal penalty up to ' . $this->rngNormalPenalty . ' / Double thereafter ' ;
			$this->data["X-dependent damage"] = $this->dmgEquation . ' ( max X = ' . $this->maxX . ')';
            $this->data["Special"] = "Damage depends on hit roll, denoted as 'X', and is the difference between actual and needed to-hit % divided by 5.";
			$this->data["Special"] .= "<br>Range doubled on no lock, not range penalty.";
			if ($this->linkedFiringGroup !== null) {
				$this->data["Special"] .= "<br>Mounted on " . $this->linkedFiringGroup;
				if($this->linkedFiringGroup !== null) $this->data["Special"] .= "<br>Turret weapons must fire at target within 60 degrees of each other.";	
			}			
        }
		
		public function getX(?FireOrder $fireOrder): int|float{
			$X = floor(($fireOrder->needed - $fireOrder->rolled)/5);
			$X = min($this->maxX, $X);
			//Damage Reduced: reduces X by 2 (no less than 0)			
			$X -= 2*$this->hasCritical('ReducedDamageAntimatter');//account for range reduced critical(s)
			$X = max(0, $X);		
			return $X;
		}
		
		public function calculateRangePenalty(int|float $distance): int|float{
			$distanceEffective = $distance + 3*$this->hasCritical('ReducedRangeAntimatter');//account for range reduced critical(s) - increase effective range by 3
			$rangePenalty = 0;//base penalty	
			$rangePenalty += $this->rangePenalty * max(0,$distanceEffective-$this->rngNoPenalty); //regular range penalty
			$rangePenalty += $this->rangePenalty * max(0,$distanceEffective-$this->rngNormalPenalty); //regular range penalty again (for effective double penalty)
			return $rangePenalty;
		}		
		
		//changing of Antimatter-specific attributes
		public function changeFiringMode(int|string|null $newMode): void
		{ //change parameters with mode change
			parent::changeFiringMode($newMode);
			$i = $this->firingMode;
			
			if (isset($this->rngNoPenaltyArray[$i])) $this->rngNoPenalty = $this->rngNoPenaltyArray[$i];
			if (isset($this->rngNormalPenaltyArray[$i])) $this->rngNormalPenalty = $this->rngNormalPenaltyArray[$i];
			if (isset($this->dmgEquationArray[$i])) $this->dmgEquation = $this->dmgEquationArray[$i];
			if (isset($this->maxXArray[$i])) $this->maxX = $this->maxXArray[$i];
		}//endof function changeFiringMode
		
	} //endof class AntimatterWeapon

/*converting to AntimatterWeapon class!
    class AntimatterConverter extends Weapon{ //deliberately NOT extending AntimatterWeapon class, AMConverter mostly uses regular calculations        
        public $name = "antimatterConverter";
        public $displayName = "Antimatter Converter";
        public $animation = "bolt";
		public $animationColor = array(0, 184, 230); //let's make it the same as Antimatter weapons!
        //public $animationColor = array(175, 225, 175);
        //public $projectilespeed = 10;
        //public $animationWidth = 4;
        public $animationExplosionScale = 0.75;
        //public $trailLength = 20;
        public $priority = 2; //fire early due to potential Flash damage
        public $loadingtime = 3;
        public $rangePenalty = 1;
        public $fireControl = array(-6, 4, 4); // fighters, <=mediums, <=capitals 


	    public $damageType = 'Flash'; 
    	public $weaponClass = "Antimatter"; 
	    
	public $firingModes = array( 
		1 => "Flash"
	);	    
        
        public function setSystemDataWindow($turn){
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Damage is dependent on how good a hit is - it's not randomized (actual damage done is 4X+2).<br>There is no actual maximum, with exceptional hit chance damage may be exceptional as well.";
        }
        
        function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
       	public function getDamage($fireOrder){
                return $damage = 2 + 4*floor(($fireOrder->needed - $fireOrder->rolled)/5);
            }

        public function setMinDamage(){     $this->minDamage = 2;      }
        public function setMaxDamage(){     $this->maxDamage = 82;      }
    }
*/

    class AntimatterConverter extends AntimatterWeapon{ 
        public ?string $name = "antimatterConverter";
        public int|string|null $displayName = "Antimatter Converter";
        public string $animation = "bolt";
        public int|float $animationExplosionScale = 0.75;
		
        public int $priority = 2; //fire early due to potential Flash damage
        public int|float|null $loadingtime = 3;
        public array $fireControl = array(-6, 4, 4); // fighters, <=mediums, <=capitals 
		
        public int|float $rangePenalty = 1; //-1/hex
		public int $rngNoPenalty = 0; //maximum range at which weapon suffers no penalty
		public int $rngNormalPenalty = 999;//maximum range at which weapon suffers regular penalty
		//Antimatter Converter uses regular range penalty at all ranges - which is translated to AntimatterWeapon rules as no penalty up to 0 hexes and double penalty after 999 hexes (eg. at infinity)
		
		public int $maxX = 999; //maximum value of X - UNLIMITED for this weapon
		public string $dmgEquation = '4X+2'; //to be able to automatically incorporate this into weapon description
		
		public int|float $repairPriority = 6;//heavy AM weapons get a bit higher priority - this will be relevant for allocating hits by TAG, too
		

	    public string $damageType = 'Flash'; 
    	public string $weaponClass = "Antimatter"; 
    	public int|string|null $firingMode = "Flash"; 	    
		public array $firingModes = array( 
			1 => "Flash"
		);	    
        
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
       	public function getDamage(?FireOrder $fireOrder): int|float{
			$X = $this->getX($fireOrder);
			$damage = 4*$X + 2;
			return $damage ;
		}

        public function setMinDamage(): void{     $this->minDamage = 2;      }
        public function setMaxDamage(): void{     $this->maxDamage = 82;      } //actually this isn't maximum, but game needs _something_ to use in calculations - and this is good estimation of reasonable maximum (for X = 20)
    } //endof class AntimatterConverter


class AntiprotonGun extends AntimatterWeapon{        
        public ?string $name = "AntiprotonGun";
        public int|string|null $displayName = "Antiproton Gun";
		public ?string $iconPath = "AntiprotonGun.png";
        public int $priority = 6; //X+12 easily qualifies for heavy Standard weapon
        public int|float $animationExplosionScale = 0.4;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
		
		public int|float $rangePenalty = 1; //-1/hex base penalty

		public int $rngNoPenalty = 5; //maximum range at which weapon suffers no penalty
		public int $rngNormalPenalty = 10;//maximum range at which weapon suffers regular penalty
		public int $maxX = 10; //maximum value of X
		public string $dmgEquation = 'X+12'; //to be able to automatically incorporate this into weapon description

        public array $fireControl = array(2, 3, 3); // fighters, <mediums, <capitals 
		
	
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 4;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
       	public function getDamage(?FireOrder $fireOrder): int|float{
                $X = $this->getX($fireOrder);
				$damage = $X + 12;
				return $damage ;
            }

        public function setMinDamage(): void{     $this->minDamage = 12;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22;      }
	
	} //end of AntiprotonGun

	
	class AntimatterCannon extends AntimatterWeapon{        
        public ?string $name = "AntimatterCannon";
        public int|string|null $displayName = "Antimatter Cannon";
		public ?string $iconPath = "AntimatterCannon.png";
        public string $animation = "laser";
        public int|float $animationExplosionScale = 0.5;
		public int|float $repairPriority = 6;//heavy AM weapons get a bit higher priority - this will be relevant for allocating hits by TAG, too
		
        public int $priority = 7; //that's heavy Raking hit!
		public array $priorityArray = array(1=>7, 2=>2); //heavy Raking in primary mode, Piercing in alternate mode
        public int $raking = 10;
        public int|float|null $loadingtime = 3;
		public int|float $rangePenalty = 1; //-1/hex base penalty
        public int|float $intercept = 1;
        
        public array $firingModes = array(
            1 => "Raking",
            2 => "Piercing"
        );
        
        public array $damageTypeArray = array(1=>'Raking', 2=>'Piercing');

		public int $rngNoPenalty = 10; //maximum range at which weapon suffers no penalty
		public int $rngNormalPenalty = 20;//maximum range at which weapon suffers regular penalty
		public int $maxX = 20; //maximum value of X
		public string $dmgEquation = '2X+16'; //to be able to automatically incorporate this into weapon description

        public array $fireControlArray = array( 1=>array(-2, 3, 5), 2=>array(null,-1, 1) ); // fighters, <mediums, <capitals 
		
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 9;
            if ( $powerReq == 0 ) $powerReq = 8;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
       	public function getDamage(?FireOrder $fireOrder): int|float{
                $X = $this->getX($fireOrder);
				$damage = (2* $X) + 16;
				return $damage ;
            }

        public function setMinDamage(): void{     $this->minDamage = 16;      }
        public function setMaxDamage(): void{     $this->maxDamage = 56;      }
	
	} //end of class AntimatterCannon
	
	
	class AntiprotonDefender extends AntimatterWeapon{        
        public ?string $name = "AntiprotonDefender";
        public int|string|null $displayName = "Antiproton Defender";
		public ?string $iconPath = "AntiprotonDefender.png";
        public int $priority = 5; //that's Standard Medium hit!
        public int|float $animationExplosionScale = 0.3;

        public int|float $intercept = 3;
        public int|float|null $loadingtime = 1;
		
		public int|float $rangePenalty = 1; //-1/hex base penalty

		public int $rngNoPenalty = 3; //maximum range at which weapon suffers no penalty
		public int $rngNormalPenalty = 6;//maximum range at which weapon suffers regular penalty
		public int $maxX = 10; //maximum value of X
		public string $dmgEquation = 'X+8'; //to be able to automatically incorporate this into weapon description

        public array $fireControl = array(4, 2, 2); // fighters, <mediums, <capitals 
		
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 3;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
       	public function getDamage(?FireOrder $fireOrder): int|float{
                $X = $this->getX($fireOrder);
				$damage = $X + 8;
				return $damage ;
            }

        public function setMinDamage(): void{     $this->minDamage = 8;      }
        public function setMaxDamage(): void{     $this->maxDamage = 18;      }
	
	} //end of class AntiprotonDefender


	class AntimatterTorpedo extends AntimatterWeapon{        
        public ?string $name = "AntimatterTorpedo";
        public int|string|null $displayName = "Antimatter Torpedo";
		public ?string $iconPath = "AntimatterTorpedo.png";
        public string $animation = "torpedo";
        public int|float $animationExplosionScale = 0.3;
        //public $animationColor = array(30, 170, 255);
        //public $animationExplosionScale = 0.25;
        //public $projectilespeed = 12;
        //public $animationWidth = 7;
        //public $trailLength = 7;
        public int $priority = 5;
		public int|float $repairPriority = 6;//heavy AM weapons get a bit higher priority - this will be relevant for allocating hits by TAG, too
        
        public bool $ballistic = true;
        public string $weaponClass = "Ballistic";         

        public int|float|null $loadingtime = 2;
		
		public int|float $rangePenalty = 1; //-1/hex base penalty

		public int $rngNoPenalty = 25; //maximum range at which weapon suffers no penalty
		public int $rngNormalPenalty = 50;//maximum range at which weapon suffers regular penalty
		public int $maxX = 12; //maximum value of X
		public string $dmgEquation = 'X+8'; //to be able to automatically incorporate this into weapon description

        public array $fireControl = array(-2, 2, 4); // fighters, <mediums, <capitals 
		
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 7;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
       	public function getDamage(?FireOrder $fireOrder): int|float{
                $X = $this->getX($fireOrder);
				$damage = $X + 8;
				return $damage ;
            }

        public function setMinDamage(): void{     $this->minDamage = 8;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20;      }
	
	} //end of class AntimatterTorpedo

	class LightAntiprotonGun extends LinkedWeapon{  //deliberately NOT extending AntimatterWeapon class, uses regular calculations 
		public ?string $name = "LightAntiprotonGun";
		public int|string|null $displayName = "Light Antiproton Gun";
		public string $animation = "bolt";
        	public int|float $animationExplosionScale = 0.2;
		//public $animationColor = array(0, 184, 230);
		//public $animationExplosionScale = 0.10;
		//public $projectilespeed = 12;
		//public $animationWidth = 2;
		//public $trailLength = 10;

		public int $priority = 4;

		public int|float|null $loadingtime = 1;
		public int|float|null $shots = 2;
		public int|float $defaultShots = 2;

		public int|float $rangePenalty = 2;
		public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

		public string $damageType = "Standard"; 
		public string $weaponClass = "Antimatter"; 

		function __construct(int $startArc, int $endArc, int $nrOfShots = 2){ 
			$this->shots = $nrOfShots;
			$this->defaultShots = $nrOfShots;  
            $this->intercept = $nrOfShots;	      
		
			if($nrOfShots === 1){
				$this->iconPath = "LightAntiprotonGun.png";
			}
			if($nrOfShots === 2){
				$this->iconPath = "LightAntiprotonGun2.png";
			}
		
			parent::__construct(0, 1, 0, $startArc, $endArc);
		}

		public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 2) - 1;   }
		public function setMinDamage(): void{     $this->minDamage = 1 ;      }
		public function setMaxDamage(): void{     $this->maxDamage = 11 ;      }

	}// end of class LightAntiprotonGun


	class LtAntimatterCannon extends Weapon{  //deliberately NOT extending AntimatterWeapon class uses regular calculations 
		public ?string $iconPath = "LightAntimatterCannon.png";
        public ?string $name = "LtAntimatterCannon";
        public int|string|null $displayName = "Light Antimatter Cannon";
        public string $animation = "bolt";
        public int|float $animationExplosionScale = 0.35; //this is borderline heavy weapon in its own right...               
        public int|float|null $loadingtime = 2;
		public int $priority = 6;
		public int|float|null $shots = 1;		
            
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <=mediums, <=capitals 

		public string $damageType = "Standard"; 
		public string $weaponClass = "Antimatter"; 

        function __construct(int $startArc, int $endArc, int $shots = 1){
            $this->shots = $shots;
            $this->defaultShots = $shots;
            $this->intercept = $shots;	
            
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }   

        
        public function getDamage(?FireOrder $fireOrder): int|float{        return (Dice::d(10, 1) + 4) * 2;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 28 ;      }

	}//end of class LtAntimatterCannon


	class LtAntimatterCannonUnreliable extends LtAntimatterCannon{  //deliberately NOT extending AntimatterWeapon class uses regular calculations 
		public ?string $iconPath = "LightAntimatterCannon.png";
        public ?string $name = "LtAntimatterCannonUnreliable";
        public int|string|null $displayName = "Light Antimatter Cannon (Unreliable)";
        public string $animation = "bolt";
        public int|float $animationExplosionScale = 0.35; //this is borderline heavy weapon in its own right...                
        public int|float|null $loadingtime = 2;
		public int $priority = 6;
		public int|float|null $shots = 1;		
            
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <=mediums, <=capitals 

		public string $damageType = "Standard"; 
		public string $weaponClass = "Antimatter"; 

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= 'Unreliable.  Deals 2 damage to own ship every time it fires.';
        }		

		public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
			parent::criticalPhaseEffects($ship, $gamedata);

			//Unreliable: if this cannon fired this turn, the firing shuttle (the Fighter
			//this weapon is a sub-system of) takes 2 damage, ignoring armour.
			//Runs once per fighter because Fighter::criticalPhaseEffects recurses into
			//each fighter's own weapon instance, so $this is the per-shuttle copy.

			//Only flights carry fighters; bail on anything else (and on a dead flight).
			if (!($ship instanceof FighterFlight)) return;

			//Did THIS shuttle's cannon fire this turn? getFireOrders() is per-instance,
			//so a no-fire shuttle's cannon has no order and is skipped.
			if (count($this->getFireOrders($gamedata->turn)) < 1) return;

			//Find the parent Fighter (the shuttle this cannon is mounted on).
			$shuttle = $ship->getFighterBySystem($this->id);
			if (!$shuttle) return;
			if ($shuttle->isDestroyed($gamedata->turn)) return; //already gone — nothing to damage

			//Replay-determinism guard: criticalPhaseEffects re-runs on every advance/replay.
			//If this turn's self-damage entry already exists on the shuttle, don't add a second.
			foreach ($shuttle->damage as $existing) {
				if ($existing->turn == $gamedata->turn && $existing->damageclass === "LtAntimatterUnreliable") {
					return;
				}
			}

			$remaining   = (int)$shuttle->getRemainingHealth();
			$damageCaused = min(2, max(1, $remaining)); //don't log more than it could take
			$isDestroyed  = (2 >= $remaining);

			$dmg = new DamageEntry(
				-1, $ship->id, -1, $gamedata->turn, $shuttle->id,
				$damageCaused, 0 /*armour ignored*/, 0, -1, $isDestroyed, false,
				"Unreliable cannon", "LtAntimatterUnreliable"
			);
			$dmg->updated = true;
			//Self-ram convention so the entry has a shooter/weapon: the cannon damages its own shuttle.
			$dmg->shooterid = $ship->id;
			$dmg->weaponid  = $this->id;
			$shuttle->damage[] = $dmg;
		}
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return (Dice::d(10, 1) + 4) * 2;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 28 ;      }

	}//end of class LtAntimatterCannonUnreliable	


	class AntimatterShredder extends AntimatterWeapon{        
        public ?string $name = "AntimatterShredder";
        public int|string|null $displayName = "Antimatter Shredder";
		public ?string $iconPath = "AntimatterShredder.png";
 	    public string $animation = "bolt";
        public array $animationArray = array(1=>"bolt", 2=>"laser", 3=>"laser");
        //public $projectilespeed = 7;
        //public $animationWidth = 3;
        //public $trailLength = 10;       
        //public $animationColor = array(0, 184, 230); //let's inherit from Antimatter...
        //public $animationWidth2 = 0.2;
        public int|float $animationExplosionScale = 0.35;        
        public array $animationExplosionScaleArray = array(1=>0.35, 2=>0.5, 3=>0.5); //Shredder bolt isn't quite a heavy hit... while AM Cannon definitely is!
		
		public int|float $repairPriority = 6;//heavy AM weapons get a bit higher priority - this will be relevant for allocating hits by TAG, too 
		
        public int $priority = 2; 
		public array $priorityArray = array(1=>2, 2=>7, 3=>2); //Shredder affects every unit in range, while Piercing affects all sections in its path - both should be fired very early
        public int $raking = 10;
        public int|float|null $loadingtime = 3;
		public int|float $rangePenalty = 1; //-1/hex base penalty
        public int|float $intercept = 1;        
		
		public int|string|null $firingMode = "Shredder";
        public array $firingModes = array(
            1 => "Shredder",
			2 => "Raking",
            3 => "Piercing"			
        );
		
		
		//Range Reduced on Shredder would be quite awkward OR require additional custom coding - I went for givit it only ReducedDamage critical instead
		protected array $possibleCriticals = array(14 => "ReducedDamageAntimatter", 25 => array("ReducedDamageAntimatter", "ReducedDamageAntimatter"));
		
       
        public array $damageTypeArray = array(1=> 'Standard', 2=>'Raking', 3=>'Piercing');
		
		public int $rngNoPenalty = 11; //maximum range at which weapon suffers no penalty
		public array $rngNoPenaltyArray = array(1=>11,2=>10,3=>10); //Shredder can be targeted up to 10 hexes away, but can actually reach a hex further away
		public int $rngNormalPenalty = 11;//maximum range at which weapon suffers regular penalty
		public array $rngNormalPenaltyArray = array(1=>11,2=>20,3=>20);
		public int $maxX = 10; //maximum value of X
		public array $maxXArray = array(1=>10, 2=>20, 3=>20); //maximum value of X
		public string $dmgEquation = '2X+6'; //to be able to automatically incorporate this into weapon description
		public array $dmgEquationArray = array(1=>'2X+6', 2=>'2X+16', 3=>'2X+16'); //to be able to automatically incorporate this into weapon description


        public bool $ignoreAllEW = true; //Shredder completely ignores EW (and lock-ons)
		public array $ignoreAllEWArray = array(1=>true, 2=>false, 3=>false); 
        public bool $ignoreJinking = true; //Shredder completely ignores jinking when calculating hit chance 
		public array $ignoreJinkingArray = array(1=>true, 2=>false, 3=>false); 
		
        public array $fireControlArray = array( 1=>array(0,0,0), 2=>array(-2, 3, 5), 3=>array(null,-1, 1) ); // fighters, <mediums, <capitals 
		//the Shredder mode has its own hit calculation: its 0/0/0 is never raised - no Gunsights, Gunner, Turret Officer or any other (Weapon::hasFixedFireControl)
		protected array $fixedFireControlModes = array(1);
		
		
		public int|float $range = 10;
        public array $rangeArray = array(1=>10, 2=>0, 3=>0); //range is unlimited for AMCannon, but limited for Shredder
		public bool $hextarget = true;
		public array $hextargetArray = array(1=>true, 2=>false, 3=>false);
		
		
		public int $calledShotMod = 0; //Shredder shots vs fighters are technically called shots, but shouldn't be penalized as such; other modes don't allow called shots
		
		private static $alreadyEngaged = array(); //units that were already engaged by Shredder this turn (multiple Shredders do not stack)
		/* (2026-12-05) the Fire resolution $alreadyEngaged belongs to - its game load and turn. It was never emptied: in a process that
		   resolves more than one Fire phase (self-play, harnesses) a unit engaged once was never attacked again. A live request resolves
		   one Fire phase, so it sees no difference. */
		private static $engagedFor = null; //WeakReference to that gamedata (a dropped game leaves nothing behind)
		private static $engagedTurn = null;
		
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Range brackets"] = 'Antimatter Cannon modes: No penalty up to ' . $this->rngNoPenaltyArray[2] . ' / Normal penalty up to ' . $this->rngNormalPenaltyArray[2] . ' / Double thereafter ' ;	
			$this->data["Special"] .= 'Shredder targets hex, attacking all units within 1 hex, ignores range penalty, EW and Jinking.';
			//$this->data["Special"] .= '<br>Shredder rolls to hit for each attack with no range penalty, and ignores EW and jinking.';
			$this->data["Special"] .= '<br>Fighters take 1 attack, MCVs/HCVs d3 attacks, Capitals d6, Enormous units d6+3';
			$this->data["Special"] .= '<br>Shredders are NOT cumulative. Cannot be intercepted'; //uninterceptability is due to technical reasons - with no fire order ID, interception will not be applied properly
			$this->data["Special"] .= '<br>Can also fire as an Antimatter Cannon.';
        }
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 8;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
       	public function getDamage(?FireOrder $fireOrder): int|float{
			$damage = 0;
	        $X = $this->getX($fireOrder);
			if($this->firingMode ==1){
					$damage = (2*$X) + 6; //Shredder
			}
			else{
					$damage = (2*$X) + 16;
					return $damage ; //AMCannon	
			}		
			return $damage ;
		}

        public function setMinDamage(): void{     
			switch($this->firingMode){
				case 1:
					$this->minDamage = 6; //Shredder
					break;
				default:
					$this->minDamage = 16; //AMCannon
					break;	
			}     
		}
        public function setMaxDamage(): void{    
			switch($this->firingMode){
				case 1:
					$this->maxDamage = 26; //Shredder
					break;
				default:
					$this->maxDamage = 56; //AMCannon
					break;	
			}
		}
		
		
		
		//find units in range, create attacks vs them - if this weapon is being fired in Shredder mode, that is!
		public function beforeFiringOrderResolution(TacGamedata $gamedata): void{
			//a new Fire resolution (another game load, or another turn): no unit engaged yet
			if (AntimatterShredder::$engagedFor === null || AntimatterShredder::$engagedFor->get() !== $gamedata || AntimatterShredder::$engagedTurn !== (int)$gamedata->turn) {
				AntimatterShredder::$alreadyEngaged = array();
				AntimatterShredder::$engagedFor = WeakReference::create($gamedata);
				AntimatterShredder::$engagedTurn = (int)$gamedata->turn;
			}
			$firingOrders = $this->getFireOrders($gamedata->turn);
			foreach($firingOrders as $fireOrder){
				if (($fireOrder->type == 'normal') && ($fireOrder->firingMode == 1) ) { //exists!
					//if it's targeted on unit - retarget on hex
					if ($fireOrder->targetid != -1) {
						$targetship = $gamedata->getShipById($fireOrder->targetid);
						//insert correct target coordinates: last turns' target position
						$targetPos = $targetship->getHexPos();
						$fireOrder->x = $targetPos->q;
						$fireOrder->y = $targetPos->r;
						$fireOrder->targetid = -1; //correct the error
						$fireOrder->calledid = -1; //just in case
					}			
						
					//find all units in target area, declare appropriate number of firing orders vs them...
					$shooter = $gamedata->getShipById($fireOrder->shooterid);
					$targetLocation = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
			
					$unitsInRange = $gamedata->getShipsInDistance($targetLocation, 1);
					foreach ($unitsInRange as $targetUnit) {
						//just for debugging purposes - range to target					
						$dist = mathlib::getDistanceHex($shooter, $targetUnit);
						$fireOrder->notes .= $targetUnit->phpclass . ": $dist;";		
						$fireOrder->updated = true;						
						
						if ($targetUnit === $shooter) continue; //do not target self
						if ($targetUnit->isDestroyed()) continue; //no point engaging dead ships
						if (isset(AntimatterShredder::$alreadyEngaged[$targetUnit->id])) continue; //unit already engaged
						
						$pos = $shooter->getHexPos();
						$targetPos = $targetUnit->getHexPos();						
						$loSBlocked = $this->isLoSBlocked($pos, $targetPos, $gamedata); //Returns true is LoS blocked
						if($loSBlocked) continue; //LoS Blocked						

						$relativeBearing = $shooter->getBearingOnUnit($targetUnit);
						if (mathlib::getDistance($shooter->getCoPos(), $targetUnit->getCoPos()) > 0){ //check arc only if target  is not on the same hex!
							if (!(mathlib::isInArc($relativeBearing, $this->startArc, $this->endArc))) continue; //must be in arc
						}
						AntimatterShredder::$alreadyEngaged[$targetUnit->id] = true;//mark engaged
						$this->prepareShredderOrders($shooter, $targetUnit, $gamedata, $fireOrder); //actually declare appropriate number of attacks!				
					}					
				}
			}
		} //endof function beforeFiringOrderResolution
		

		//1 attack on every fighter, d3 on MCV/HCVs, d6 on Caps, d6+3 on Enormous
		private function prepareShredderOrders(BaseShip $shooter, BaseShip $target, TacGamedata $gamedata, FireOrder $fireOrder): void{
			$numberOfAttacks = 1;
			if ($target instanceOf FighterFlight){ //fighter
				$numberOfAttacks = 1;
			} else if ($target->shipSizeClass < 3){//MCV/HCV
				$numberOfAttacks = Dice::d(3);
			} else if ($target->Enormous){ //Enormous
				$numberOfAttacks = Dice::d(6)+3;
			}else{ //Capital
				$numberOfAttacks = Dice::d(6);
			}
			
			for($i = 1; $i<=$numberOfAttacks;$i++){ //actually declare as appropriate
				if($target instanceOf FighterFlight){ //one attack against every fighter!
					foreach ($target->systems as $fighter) {
						if ($fighter == null || $fighter->isDestroyed()) {
							continue;
						}
						$newFireOrder = new FireOrder(
							-1, "normal", $shooter->id, $target->id,
							$this->id, $fighter->id, $gamedata->turn, 1, 
							0, 0, 1, 0, 0, //needed, rolled, shots, shotshit, intercepted
							0,0,$this->weaponClass,-1 //X, Y, damageclass, resolutionorder
						);		
						$newFireOrder->addToDB = true;
						$this->fireOrders[] = $newFireOrder;
					}
				}else{
					$newFireOrder = new FireOrder(
						-1, "normal", $shooter->id, $target->id,
						$this->id, -1, $gamedata->turn, 1, 
						0, 0, 1, 0, 0, //needed, rolled, shots, shotshit, intercepted
						0,0,$this->weaponClass,-1 //X, Y, damageclass, resolutionorder
					);		
					$newFireOrder->addToDB = true;
					$this->fireOrders[] = $newFireOrder;
				}
			}			
		}//endof function prepareShredderOrders

		
		public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
		{
			$this->changeFiringMode($fireOrder->firingMode);
			if($this->firingMode ==1) { //Shredder
				//against hex - it shouldn't even be resolved
				if ($fireOrder->targetid == -1) {				
					$fireOrder->needed = 0;	//just so no one tries to intercept it				
					$fireOrder->updated = true;
					$fireOrder->notes .= 'Antimatter Shredder aiming shot, not resolved.';
					return;
				} 
				//set range to 11 - so targets out of nominal range aren't missed!
				$this->range = 11;
				$this->rangeArray[1] = 11;
				$this->hextarget = false; //otherwise it won't get intercepted - temporarily make it unit-targeted!
				$this->hextargetArray[1] = false;
			} 
			//Antimatter Cannon or Shredder direct shot - default routine will do!
			parent::calculateHitBase($gamedata, $fireOrder);
		}		
			
		public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
			if(($this->firingMode == 1) && ($fireOrder->targetid == -1)) { //initial "tareting location" Shredder shot should not actually be resolved
				return;
			} else if(($this->firingMode ==1) &&($fireOrder->calledid >= 0)){ //in case of direct Shredder attack - skip it if target fighter is already destroyed!
				$target = $gamedata->getShipById($fireOrder->targetid);
				if($target instanceOf FighterFlight) { //it should be so, check is just in case
					$craft = $target->getFighterBySystem($fireOrder->calledid);
					if($craft && $craft->isDestroyed()) return;//the shot is dedicated to this one fighter, cannot be retargeted on another - skip resolution
				}
			}
			//Antimatter Cannon OR direct Shredder attack - default routine will do!
			parent::fire($gamedata, $fireOrder);
		}
	
	} //end of class AntimatterShredder
	
	
	class AntimatterWave extends AntimatterWeapon{        
        public ?string $name = "AntimatterWave";
        public int|string|null $displayName = "Antimatter Wave";
		public ?string $iconPath = "AntimatterWave.png";
        public string $animation = "ball";
        public int|float $animationExplosionScale = 0.9;
 		public int|float $repairPriority = 6;//heavy AM weapons get a bit higher priority - this will be relevant for allocating hits by TAG, too

		public int $factionAge = 4;//Ancient weapon, which sometimes has consequences!
		
        public int $priority = 2; 
        public int|float|null $loadingtime = 1;
		public int|float $rangePenalty = 0.33; //-1/hex base penalty
        
        public array $firingModes = array(
            1 => "Flash",
        );
        
		public string $damageType = "Flash"; 
	
		public int $rngNoPenalty = 0; //maximum range at which weapon suffers no penalty
		public int $rngNormalPenalty = 100;//maximum range at which weapon suffers regular penalty
		public int $maxX = 25; //maximum value of X
		public string $dmgEquation = '5X+10'; //to be able to automatically incorporate this into weapon description

        public array $fireControl = array(5, 5, 5); // fighters, <mediums, <capitals 
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 20;
            if ( $powerReq == 0 ) $powerReq = 8;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
       	public function getDamage(?FireOrder $fireOrder): int|float{
                $X = $this->getX($fireOrder);
				$damage = (5* $X) + 10;
				return $damage ;
            }

        public function setMinDamage(): void{     $this->minDamage = 15;      }
        public function setMaxDamage(): void{     $this->maxDamage = 135;      }
	
	} //end of class AntimatterWave	
	
	
	class AntimatterSlicer extends AntimatterWeapon{        
        public ?string $name = "AntimatterSlicer";
        public int|string|null $displayName = "Antimatter Slicer";
		public ?string $iconPath = "AntimatterSlicer.png";
        public string $animation = "laser";
        public int|float $animationExplosionScale = 0.5;
		public int|float $repairPriority = 6;//heavy AM weapons get a bit higher priority - this will be relevant for allocating hits by TAG, too

		public int $factionAge = 4;//Ancient weapon, which sometimes has consequences!
		
        public int $priority = 8; //that's heavy Raking hit!
		public array $priorityArray = array(1=>8, 2=>2); //heavy Raking in primary mode, Piercing in alternate mode
        public int $raking = 20;
        public int|float|null $loadingtime = 2;
		public int|float $rangePenalty = 1; //-1/hex base penalty
        public int|float $intercept = 3;
        
        public array $firingModes = array(
            1 => "Raking",
            2 => "Piercing"
        );
        
        public array $damageTypeArray = array(1=>'Raking', 2=>'Piercing');

		public int $rngNoPenalty = 15; //maximum range at which weapon suffers no penalty
		public int $rngNormalPenalty = 30;//maximum range at which weapon suffers regular penalty
		public int $maxX = 999; //maximum value of X
		public string $dmgEquation = '4X+20'; //to be able to automatically incorporate this into weapon description

        public array $fireControlArray = array( 1=>array(0, 4, 5), 2=>array(null,0, 1) ); // fighters, <mediums, <capitals 
		
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 12;
            if ( $powerReq == 0 ) $powerReq = 4;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
       	public function getDamage(?FireOrder $fireOrder): int|float{
                $X = $this->getX($fireOrder);
				$damage = (4* $X) + 20;
				return $damage ;
            }

        public function setMinDamage(): void{     $this->minDamage = 20;      }
        public function setMaxDamage(): void{     $this->maxDamage = 100;      }
	
	} //end of class AntimatterSlicer	
	
	
	
	
		
?>
