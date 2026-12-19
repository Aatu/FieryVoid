<?php declare(strict_types=1);
/*file for weapons and systems in development*/


    class LaserArray extends Laser{
        public ?string $name = "LaserArray";
        public int|string|null $displayName = "Laser Array";
        public string $animation = "bolt";
		public ?string $iconPath = "quadArray.png";

        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float $guns = 4;
        public int $priority = 4;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(5, 3, 3); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		if ( $maxhealth == 0 ) $maxhealth = 10;
		if ( $powerReq == 0 ) $powerReq = 7;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 ;      }

    } // end class LaserArray


/*
	The Satyra have specialized armor that affects only Laser and Electromagnetic weapons.
	The best way to simulate this is with a shield that only reacts to these classe.
	Since this is "armor", it cannot be flown under, boosted, or destroyed.
*/

class SatyraShield extends Shield implements DefensiveSystem{
    public ?string $name = "SatyraShield";
    public int|string|null $displayName = "Satyra Armor";
    public ?string $iconPath = "satyraShieldTechnical.png";
    public int|bool $boostable = false; //$this->boostEfficiency and $this->maxBoostLevel in __construct() 
    public int|array $baseOutput = 0; //base output, before boost
	public bool $isPrimaryTargetable = false; //can this system be targeted by called shot if it's on PRIMARY?	
	public bool $isTargetable = false; //cannot be targeted ever!
	protected bool $doCountForCombatValue = false; //don't count when estimating remaining combat value

	
    function __construct(int $armour, int $maxhealth, int $powerReq, int $shieldFactor, int $startArc, int $endArc){
        // shieldfactor is handled as output.
        parent::__construct($armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc);
	$this->baseOutput = $shieldFactor;
    }
	
    public function onConstructed(BaseShip $ship, int|float $turn, int|float $phase): void{
        parent::onConstructed($ship, $turn, $phase);
		$this->tohitPenalty = 0;
		$this->damagePenalty = $this->getOutput();
    }
	
    public function getDefensiveHitChangeMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{ //no defensive hit chance change
            return 0;
    }
    private function checkIsFighterUnderShield(BaseShip $target, BaseShip $shooter, ShipSystem $weapon): bool{ //no flying under SW shield
        return false;
    }
	
    public function getDefensiveDamageMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{
		$output = 0;
		//Affects only Antimatter, Laser, and Particle weapons
		if($weapon->weaponClass == 'Laser' || $weapon->weaponClass == 'Electromagnetic') $output = 2;
        return $output;
    }
	
    public function setSystemDataWindow(int|float $turn): void{
		parent::setSystemDataWindow($turn);
		//$this->output = $this->baseOutput + $this->getBoostLevel($turn); //handled in front end
		$this->data["Basic Strength"] = $this->baseOutput;    
		$this->data["Special"] = "Satyra armor resists lasers and electromagnetic weapons: +2 armor against these weapon classes.";
	}
	
} //endof class SatyraShield



class TestGun extends Weapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "TestGun";
        public int|string|null $displayName = "Test Gun";
		public ?string $iconPath = "tacLaser.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 5;
        public int|float $intercept = 2;

        public int|float $rangePenalty = 0.25; //-1/4 hexes
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals
	    public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	    public string $weaponClass = "Laser"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Laser";
        }

        public function getDamage(?FireOrder $fireOrder): int{ return 10;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
}// endof TestGun



class TestGun2 extends Weapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "TestGun2";
        public int|string|null $displayName = "Test Gun 2";
		public ?string $iconPath = "EmPulsar.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 5;
        public int|float $intercept = 2;

        public int|float $rangePenalty = 0.25; //-1/4 hexes
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals

	    public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	    public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Electromagnetic";
        }

        public function getDamage(?FireOrder $fireOrder): int{ return 10;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
}// endof TestGun2


class PlasmaSiegeCannon extends Weapon {

/*Heavy plasma projector and ranged fuser (must be speed zero) */
	public ?string $name = "PlasmaSiegeCannon";
	public int|string|null $displayName = "Plasma Siege Cannon";
	public ?string $iconPath = "HeavyPlasmaProjector.png";
	
	public array $animationArray = array(1=>'laser', 2=>'trail');
	public array $animationColorArray = array(1=>array(75, 250, 90), 2=>array(75, 250, 90));

	//actual weapon data
	public int $raking = 8; //only useful for Raking mode
	public array $priorityArray = array(1=>7, 2=>2);
	public array $loadingtimeArray = array(1=>4, 2=>4);  //mode 1 should be the one with longest loading time
	public array $rangePenaltyArray = array(1=>0.33, 2=>0.25);
	public array $rangeDamagePenaltyArray = array(1=>0.25, 2=>0.25);
	public array $fireControlArray = array(1=>array(null, 2, 4), 2=>array(null, 3, 5));
	
	public array $firingModes = array(1=>'Heavy Plasma Projector', 2=>'Siege Cannon');
	public array $damageTypeArray = array(1=>'Raking', 2=>'Flash');
	public array $weaponClassArray = array(1=>'Plasma', 2=>'Plasma');
	
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 11;
			if ( $powerReq == 0 ) $powerReq = 8;
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Can fire as either Heavy Plasma Projector or Range Fuser (Siege).";
			$this->data["Special"] .= "<br>Damage reduced by 1 point per 4 hexes in either mode.";
			$this->data["Special"] .= "<br>Ignores half of armor.";
			$this->data["Special"] .= "<br>Must be speed 0 to fire in Siege Cannon mode.";
	}
	
	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void{ //auto-miss if restrictions not met
		$this->changeFiringMode($fireOrder->firingMode);  //needs to be outside the switch routine
		switch($this->firingMode){
			case 1: //Heavy Plasma Projector, no restrictions
//				$canHit = true;
//				if($canHit){
					parent::calculateHitBase($gamedata, $fireOrder);
//				}
				break;
			case 2: //Siege Cannon, shooter speed 0 only
				$canHit = true;
				$pubnotes = '';
		
				$shooter = $gamedata->getShipById($fireOrder->shooterid);
		
				if($shooter->getSpeed()>0){ $canHit=false; $pubnotes.= ' Shooter speed >0. '; }
			
				if($canHit){
					parent::calculateHitBase($gamedata, $fireOrder);
				}else{ //accurate targeting with this weapon not possible!
					$fireOrder->needed = 0;
						$fireOrder->notes = 'FIRING SHIP NOT SPEED 0';
					$fireOrder->pubnotes .= $pubnotes;   
						$fireOrder->updated = true;
				}
				break;
		}
	}

    public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 5)+10; //Heavy Plasma Projector
				break;
			case 2:
				return Dice::d(10,6)+12; //Siege Cannon
				break;	
		}
	return null; }
    public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 15; //Heavy Plasma Projector
				break;
			case 2:
				$this->minDamage = 18; //Ranged Fuser
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
    public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 60; //Heavy Plasma Projector
				break;
			case 2:
				$this->maxDamage = 72; //Ranged Fuser
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}

}  //end class PlasmaSiegeCannon


    class ImpHeavyLaser extends Laser{
        public ?string $name = "ImpHeavyLaser";
        public int|string|null $displayName = "Improved Heavy Laser";
		public ?string $iconPath = "heavyLaser.png";
        public string $animation = "laser";
        public array $animationColor = array(179, 45, 0);
        //public $animationExplosionScale = 0.5;
        //public $animationWidth = 4;
        //public $animationWidth2 = 0.2;

        public int|float|null $loadingtime = 4;

        // Set to make the weapon start already overloaded.
        public array $firingModes = array( 1 => "Sustained");
        public bool $alwaysoverloading = true;
        public ?int $overloadturns = 2;
        public int $extraoverloadshots = 2;
        public ?int $overloadshots = 2;
        public int $priority = 8;

        public int $raking = 10;
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-4, 2, 3); // fighters, <mediums, <capitals 
    
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 9;
			if ( $powerReq == 0 ) $powerReq = 8;
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);        
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
            $this->data["Special"] .= "This weapon is always in sustained mode.";
		}

        public function isOverloadingOnTurn(int|float|null $turn = null): bool{
            return true;
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+20;   }
        public function setMinDamage(): void{     $this->minDamage = 24 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 60 ;      }
        
        
    }


/*
class DirectEMine extends Weapon{
        public $name = "DirectEMine";
        public $displayName = "Direct Energy Mine";
	    public $iconPath = "energyMine.png";

        public $animation = "ball";
        public $animationColor = array(141, 240, 255);
        public $animationExplosionScale = 1;

        public $range = 50;

        public $loadingtime = 2; // 1/2 turns
        public $rangePenalty = 0;
        public $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
		public $priority = 1; //Flash weapon
	    
//	public $firingMode = 'Called Shot'; //firing mode - just a name essentially
    	public $weaponClass = "Plasma"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
        public $damageType = "Flash"; 

        function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function setSystemDataWindow($turn){
			parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Ignores half of armor.";
		}
        
        public function getDamage($fireOrder){
            return Dice::d(10, 3);
       }
    
        public function setMinDamage(){     $this->minDamage = 3;      }
        public function setMaxDamage(){     $this->maxDamage = 30;      }
		
}//endof DirectEMine
*/


    class DirectEMine extends Torpedo{

        public ?string $name = "DirectEMine";
        public int|string|null $displayName = "Direct Energy Mine";
	    public ?string $iconPath = "energyMine.png";

        public int|float $range = 50;
        public int|float|null $loadingtime = 2;
        
        public array $fireControl = array(-4, 1, 3); // fighters, <mediums, <capitals 
        
        public string $animation = "ball";
        public array $animationColor = array(141, 240, 255);
		
        public int $priority = 1;

    	public string $weaponClass = "Plasma"; 
        public string $damageType = "Flash"; 
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Ignores half of armor.";
		}
        
        public function getDamage(?FireOrder $fireOrder): int|float{
            return Dice::d(10, 3);
       }
    
        public function setMinDamage(): void{     $this->minDamage = 3;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30;      }
    
    }//endof class DirectEMine



class AncientMatterGun extends Matter{
    	public ?string $name = "AncientMatterGun";
        public int|string|null $displayName = "Ancient Matter Gun";
		public ?string $iconPath = "HeavyRailgun.png";

		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!

    	public int|float $rangeDamagePenalty = 0;
        public string $damageType = "Standard"; 
	        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 0.50;
        public array $fireControl = array(5, 5, 5); // fighters, <=mediums, <=capitals 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
        public function setMinDamage(): void{     $this->minDamage = 10 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 /*- $this->dp*/;      }

} //end of class AncientMatterGun


class AncientPlasmaGun extends Plasma{
    	public ?string $name = "AncientPlasmaGun";
        public int|string|null $displayName = "Ancient Plasma Gun";
		public ?string $iconPath = "MegaPlasma.png";

		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!

    	public int|float $rangeDamagePenalty = 0;
        public string $damageType = "Standard"; 
	        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 0.50;
        public array $fireControl = array(5, 5, 5); // fighters, <=mediums, <=capitals 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
        public function setMinDamage(): void{     $this->minDamage = 10 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 /*- $this->dp*/;      }

} //end of class AncientMatterGun



class AncientParticleGun extends Particle{
    	public ?string $name = "AncientParticleGun";
        public int|string|null $displayName = "Ancient Particle Gun";
		public ?string $iconPath = "particleBlaster.png";

		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!

    	public int|float $rangeDamagePenalty = 0;
        public string $damageType = "Standard"; 
	        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 0.50;
        public array $fireControl = array(5, 5, 5); // fighters, <=mediums, <=capitals 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
        public function setMinDamage(): void{     $this->minDamage = 10 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 /*- $this->dp*/;      }

} //end of class AncientMatterGun


class AncientParticleCannon extends Particle{
    	public ?string $name = "AncientParticleCannon";
        public int|string|null $displayName = "Ancient Particle Cannon";
		public ?string $iconPath = "particleCannon.png";

		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!
		public string $animation = "laser"; //originally Laser, but Bolt seems more appropriate

    	public int|float $rangeDamagePenalty = 0;
        public string $damageType = "Raking"; 
	        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 0.50;
        public array $fireControl = array(5, 5, 5); // fighters, <=mediums, <=capitals 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int{        return 30;   }
        public function setMinDamage(): void{     $this->minDamage = 30 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30 /*- $this->dp*/;      }

} //end of class AncientMatterGun



class AncientAntimatter extends Weapon{
    	public ?string $name = "AncientAntimatter";
        public int|string|null $displayName = "Ancient Antimatter";
		public ?string $iconPath = "antimatterConverter.png";

		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!

    	public int|float $rangeDamagePenalty = 0;
		public string $weaponClass = "Antimatter";
        public string $damageType = "Flash"; 
	        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 0.50;
        public array $fireControl = array(5, 5, 5); // fighters, <=mediums, <=capitals 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int{        return 40;   }
        public function setMinDamage(): void{     $this->minDamage = 40 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40 /*- $this->dp*/;      }

} //end of class AncientMatterGun



    class AncientIonTorpedo extends Torpedo{
    
        public ?string $name = "AncientIonTorpedo";
        public int|string|null $displayName = "Ancient Ion Torpedo";
		public ?string $iconPath = "ionTorpedo.png";

        public int|float $range = 50;
        public int|float|null $loadingtime = 1;
        
        public array $fireControl = array(-4, 1, 3); // fighters, <mediums, <capitals 
        
        public string $animation = "torpedo";
        public array $animationColor = array(30, 170, 255);
		/*
        public $trailColor = array(141, 240, 255);
        public $animationExplosionScale = 0.25;
        public $projectilespeed = 12;
        public $animationWidth = 10;
        public $trailLength = 10;
		*/
		
		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!
		
        public int $priority = 6;
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
        public function setMinDamage(): void{     $this->minDamage = 10; /*- $this->dp;*/      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;/*- $this->dp;*/      }
    
    }//endof class IonTorpedo



class AncientBurstBeam extends Weapon{
	public ?string $name = "AncientBurstBeam";
	public int|string|null $displayName = "Ancient Burst Beam";
	public ?string $iconPath = "burstBeam.png";
	
	public string $animation = "bolt"; //originally Laser, but Bolt seems more appropriate
	public array $animationColor = array(158, 240, 255);
	public int|float $animationExplosionScale = 0.30;
	/*
	public $trailColor = array(158, 240, 255);
	public $projectilespeed = 15;
	public $animationWidth = 2;
	public $animationWidth2 = 0.2;
	public $animationExplosionScale = 0.10;
	public $trailLength = 30;
	*/
	public bool $noOverkill = true;
	public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!
		        
	public int|float|null $loadingtime = 1;
	public int $priority = 10; //as antiship weapon, going last
	public array $priorityAFArray = array(1=>2); //as antifighter weapon, going very early
			
	public int|float $rangePenalty = 2;
	public array $fireControl = array(4, 2, 2); // fighters, <=mediums, <=capitals 
	
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

	function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
       
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}	      
		$this->data["Special"] .= "Effect depends on system hit:";    
		$this->data["Special"] .= "<br> - Structure: Reactor output reduced by 1."; 
		$this->data["Special"] .= "<br> - Powered system: forced shutdown next turn."; 
		$this->data["Special"] .= "<br> - Other system: critical roll forced (at +4)."; 
		$this->data["Special"] .= "<br> - Fighter: immediate dropout (excluding superheavy)."; 
		$this->data["Special"] .= "<br>Automatically hits EM shield if interposed.";
		$this->data["Special"] .= "<br>Does not affect units protected by Advanced Armor.";  	
	}	
	
	//Burst Beams ignore armor; advanced armor halves effect (due to weapon being Electromagnetic)
	public function getSystemArmourBase(BaseShip $target, ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos = null){
		if (WeaponEM::isTargetEMResistant($target,$system)){
			$returnArmour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
			$returnArmour = floor($returnArmour/2);
			return $returnArmour;
		}else{
			return 0;
		}
	}
	
	protected function beforeDamage(BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, ?OffsetCoordinate $pos, TacGamedata $gamedata): void{ //if target is protected by EM shield, that shield is hit automatically
		if($target instanceof FighterFlight){ //for fighters - regular allocation
			parent::beforeDamage($target, $shooter, $fireOrder, $pos, $gamedata);
			return;
		}
		
		//first - find bearing from target to firing ship (needed to determine whether shield interacts with incoming shot)
		$relativeBearing = $target->getBearingOnUnit($shooter);
		//are there any active EM shields affecting shot?
		$affectingShields = array();
		foreach($target->systems as $shield){
			if( ($shield instanceOf EMShield)  //this is an actual shield!
				&& (!$shield->isDestroyed()) //not destroyed
				&& (!$shield->isOfflineOnTurn($gamedata->turn)) //powered up
			   	&& (mathlib::isInArc($relativeBearing, $shield->startArc, $shield->endArc)) //actually in arc to affect
			) {
				$affectingShields[] = $shield;
			}
		}
		$countShields = count($affectingShields);
		if($countShields > 0){ //hit shield if active in arc and not destroyed (proceed to onDamagedSystem directly)
			//choose randomly from relevant shields
			$chosenID = Dice::d($countShields,1)-1; //array elements numeration starts at 0
			$shield = $affectingShields[$chosenID];			
			$this->onDamagedSystem($target, $shield, 0, 0, $gamedata, $fireOrder);
		} else { //otherwise hit normally (parent beforeDamage) (...for 0 damage...) , actual effect handled in onDamagedSystem 
			parent::beforeDamage($target, $shooter, $fireOrder, $pos, $gamedata);
			return;
		}
	}//endof function beforeDamage
		
	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{
		$crit = null;
		
		if (!WeaponEM::isTargetEMResistant($ship,$system)){ //no effect at all vs Advanced Armor
			if ($system instanceof Fighter && !($ship->superheavy)){
				if (!WeaponEM::resistsDropout($ship, $fireOrder)){ //EM hardening: a d6 of 1-2 resists the dropout (tabletop)
					$crit = new DisengagedFighter(-1, $ship->id, $system->id, "DisengagedFighter", $gamedata->turn);
					$crit->updated = true;
					$crit->inEffect = true;
					$system->setCritical($crit); //$system->criticals[] =  $crit;
					$fireOrder->pubnotes .= " DROPOUT! ";
				}
			}else if ($system instanceof Structure){
				if (WeaponEM::powerLoss($ship, 1) > 0){ //EM hardening: a 1-point power loss becomes none (tabletop)
					$reactor = $ship->getSystemByName("Reactor");
					$crit = new OutputReduced1(-1, $ship->id, $reactor->id, "OutputReduced1", $gamedata->turn);
					$crit->updated = true;
					$reactor->setCritical($crit); //$reactor->criticals[] =  $crit;
				}
			}else if ($system->powerReq > 0 || $system->canOffLine ){
				if (!WeaponEM::resistsShutdown($ship, $fireOrder)) $system->addCritical($ship->id, "ForcedOfflineOneTurn", $gamedata); //EM hardening: a d6 of 1 resists the shutdown (tabletop)
			} else { //force critical roll at +4
				$system->forceCriticalRoll = true;
				$system->critRollMod += 4;
			}
		}
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);        
	}		
		
	public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
	public function setMinDamage(): void{     $this->minDamage = 0;      }
	public function setMaxDamage(): void{     $this->maxDamage = 0;      }
}//endof class BurstBeam




    class AncientMolecularDisruptor extends Raking
    {
        public ?string $name = "AncientMolecularDisruptor";
        public int|string|null $displayName = "Ancient Molecular Disruptor";
		public ?string $iconPath = "molecularDisruptor.png";

        public string $animation = "laser"; //it's Raking weapon after all
        public array $animationColor = array(30, 170, 255);
	    /*
        public $trailColor = array(30, 170, 255);
        public $animationExplosionScale = 0.35;
        public $projectilespeed = 12;
        public $animationWidth = 10;
        public $trailLength = 25;
	*/
        public int $priority = 7;
        public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!

        public int|float $intercept = 0;
        public int|float|null $loadingtime = 1;

        public array $firingModes = array(
            1 => "Raking",
            2 => "Piercing"
        );

        public int|float $rangePenalty = 1;

        public array $fireControlArray = array( 1=>array(-4, 2, 4), 2=>array(null, -2, 0) ); //Raking and Piercing mode, respectively - Piercing adds -4!
        //public $fireControl = $this->fireControlArray[1];  // fighters, <mediums, <capitals
        //private $damagebonus = 30;

        public string $damageType = "Raking"; 
        public array $damageTypeArray = array(1=>'Raking', 2=>'Piercing');
        public string $weaponClass = "Molecular"; 
                        
        private bool $alreadyReduced = false;
        

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
            $this->data["Special"] .= "Reduces armor of facing structure.";
        }

        protected function doDamage(BaseShip $target, BaseShip $shooter, ShipSystem $system, int|float $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, TacGamedata $gamedata, int|bool $damageWasDealt, ?int $location = null): void{
            parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
			if ($system->advancedArmor) return; //advanced armor prevents effect 
//			if ($system->hardAdvancedArmor) return; //hardened advanced armor prevents effect - GTS
            if(!$this->alreadyReduced){ 
                //$struct = $target->getStructureSystem($location); //this caused problems if first rake penetrated!
				$sectionFacing = $target->getHitSection($shooter, $fireOrder->turn);
				$struct = $target->getStructureSystem($sectionFacing); 
                if ($struct->advancedArmor) return; //advanced armor prevents effect 
//                if ($struct->hardAdvancedArmor) return; //advanced armor prevents effect 
                if(!$struct->isDestroyed($fireOrder->turn-1)){ //last turn Structure was still there...
                    $this->alreadyReduced = true; //do this only for first part of shot that actually connects
                    $crit = new ArmorReduced(-1, $target->id, $struct->id, "ArmorReduced", $gamedata->turn);
                    $crit->updated = true;
                    $crit->inEffect = false;
                    $struct->criticals[] = $crit;
                }
            }
        }       

        public function getDamage(?FireOrder $fireOrder): int{        return 20;   }
        public function setMinDamage(): void{     $this->minDamage = 20;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20;      }
    } //endof class MolecularDisruptor



class AncientShockCannon extends Weapon{
        public ?string $name = "AncientShockCannon";
        public int|string|null $displayName = "Ancient Shock Cannon";
		public ?string $iconPath = "shockCannon.png";
	
        public string $animation = "bolt"; //originally Laser, but Bolt seems more appropriate
        public array $animationColor = array(175, 225, 175);
        public int|float $animationExplosionScale = 0.35; //will be rescaled automatically, too
	/*
        public $trailColor = array(175, 225, 175);
        public $projectilespeed = 15;
        public $animationWidth = 2;
        public $animationWidth2 = 0.2;
        public $animationExplosionScale = 0.15;
        public $trailLength = 30;
	*/
		public int $priority = 4; //as antiship weapon, going early - actual damage is only to systems, and with armor ignoring it's worth dealing - but also as armor ignoring should let actual very light weapons go first
		public array $priorityAFArray = array(1=>2); //as antifighter weapon, going very early - instant dropout

		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!

        public int|float|null $loadingtime = 1;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(3, 3, 3); // fighters, <=mediums, <=capitals

		public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	    public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
	
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		$this->animationExplosionScale = $this->dynamicScale(0,2);//scale weapon using double damage output - due to additional effects it seems appropriate
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn); 
				if (!isset($this->data["Special"])) {
					$this->data["Special"] = '';
				}else{
					$this->data["Special"] .= '<br>';
				}	    
		      $this->data["Special"] .= "Ignores armor. Forces dropout on fighters.";  
		      $this->data["Special"] .= "<br>Structure hits reduce power output by 1 per 4 dmg rolled (but do no actual damage).";  
        }

        //ignore armor; advanced armor halves effect (due to this weapon being Electromagnetic)
        public function getSystemArmourBase(BaseShip $target, ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos = null){
			if (WeaponEM::isTargetEMResistant($target,$system)){
				$returnArmour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
				$returnArmour = floor($returnArmour/2);
				return $returnArmour;
			}else{
				return 0;
			}
		}

		public function beforeDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): int|float{
			$dmgToReturn = $damage;
			if ($system instanceof Structure){
				$dmgToReturn = 0; //no Structure damage
				if (!WeaponEM::isTargetEMResistant($ship,$system)){ //advanced armor prevents non-damaging EM effects
					$reactor = $ship->getSystemByName("Reactor");
					$outputMod = -WeaponEM::powerLoss($ship, floor($damage/4)); //EM hardening: one point less (tabletop)
					//modifying how the critical is applied - Marcin Sawicki 06.06.2023
					while($outputMod<=-4){
						$crit = new OutputReduced4(-1, $ship->id, $reactor->id, "OutputReduced4", $gamedata->turn);
						$crit->updated = true;
						$reactor->setCritical($crit); //$reactor->criticals[] =  $crit;
						$outputMod += 4;
					}
					while($outputMod<=-3){
						$crit = new OutputReduced3(-1, $ship->id, $reactor->id, "OutputReduced3", $gamedata->turn);
						$crit->updated = true;
						$reactor->setCritical($crit); //$reactor->criticals[] =  $crit;
						$outputMod += 3;
					}
					while($outputMod<=-2){
						$crit = new OutputReduced2(-1, $ship->id, $reactor->id, "OutputReduced2", $gamedata->turn);
						$crit->updated = true;
						$reactor->setCritical($crit); //$reactor->criticals[] =  $crit;
						$outputMod += 2;
					}
					while($outputMod<=-1){
						$crit = new OutputReduced1(-1, $ship->id, $reactor->id, "OutputReduced1", $gamedata->turn);
						$crit->updated = true;
						$reactor->setCritical($crit); //$reactor->criticals[] =  $crit;
						$outputMod += 1;
					}					
					/* original version
					if($outputMod < 0){
						$crit = new OutputReduced(-1, $ship->id, $reactor->id, "OutputReduced", $gamedata->turn, $outputMod);
						$crit->updated = true;
						$reactor->criticals[] =  $crit;
					}
					*/
				}
			}
			return $dmgToReturn;
		}

        public function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{
			//effects on Structure hits already handled by beforeDamagedSystem
			if (!WeaponEM::isTargetEMResistant($ship,$system)){ //advanced armor prevents non-damaging EM effects
				$crit = null;
				if ($system instanceof Fighter && !($ship->superheavy)){
					if (!WeaponEM::resistsDropout($ship, $fireOrder)){ //EM hardening: a d6 of 1-2 resists the dropout (tabletop)
						$crit = new DisengagedFighter(-1, $ship->id, $system->id, "DisengagedFighter", $gamedata->turn);
						$crit->updated = true;
						$crit->inEffect = true;
						$system->setCritical($crit); //$system->criticals[] =  $crit;
						$fireOrder->pubnotes .= " DROPOUT! ";
					}
				}
			}
            parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
	}//endof function onDamagedSystem

	public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
	public function setMinDamage(): void{     $this->minDamage = 10 /*- $this->dp*/;      }
	public function setMaxDamage(): void{     $this->maxDamage = 10 /*- $this->dp*/;      }
}//endof class ShockCannon


class AncientPlasmaArc extends PlasmaStream {

	public ?string $name = "AncientPlasmaArc";
	public int|string|null $displayName = "Ancient Plasma Arc";
    public ?string $iconPath = "EWPlasmaArc.png";
	
	public string $animation = "laser";
	public int $priority = 1; //early, due to armor reduction effect
    public int|float|null $loadingtime = 1;
		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!

    public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!
		        
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		if ( $maxhealth == 0 ) $maxhealth = 5;
		if ( $powerReq == 0 ) $powerReq = 4;
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}
        
	public function getDamage(?FireOrder $fireOrder): int{        return 15;   }
	public function setMinDamage(): void{     $this->minDamage = 15 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 15 ;      }
	
}




    class AncientParticleCutter extends Raking{
        public ?string $name = "AncientParticleCutter";
        public int|string|null $displayName = "Ancient Particle Cutter";
		public ?string $iconPath = "particleCutter.png";
		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!
	    
		public string $animation = "laser";
        public array $animationColor = array(255, 153, 102);
	    /*
        public $trailColor = array(255, 153, 102);
        public $animationExplosionScale = 0.45;
        public $animationWidth = 3;
        public $animationWidth2 = 0.3;
	    */
        public array $firingModes = array( 1 => "Sustained");
        
        public string $damageType = "Raking"; 
        public string $weaponClass = "Particle";
        
        // Set to make the weapon start already overloaded.
        public bool $alwaysoverloading = true;
        public ?int $overloadturns = 2;
        public int $extraoverloadshots = 2;
        public ?int $overloadshots = 2;
        public int|float|null $loadingtime = 2;
        public int $priority = 8;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(2, 3, 4); // fighters, <mediums, <capitals

        private array $sustainedTarget = array(); //To track for next turn which ship was fired at in Sustained Mode and whether it was hit.
        private array $sustainedSystemsHit = array(); //For tracking systems that were hit and how much armour they should be reduced by following turn if hit again. 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);        
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
            $this->data["Special"] .= 'This weapon is always in sustained mode.';
            $this->data["Special"] .= '<br>As a Sustained weapon, if the first shot hits then the next turns shot will hit automatically.';
            $this->data["Special"] .= '<br>Subsequent Sustained shots ignore any armour/shields that have applied to previous shots.';                                                               
		}                            


        public function calculateHitBase(TacGamedata $gamedata, FireOrder $fireOrder): void {
            if (
                $this->isOverloadingOnTurn($gamedata->turn) &&
                isset($this->sustainedTarget[$fireOrder->targetid]) &&
                $this->sustainedTarget[$fireOrder->targetid] == 1
            ) {
                $fireOrder->needed = 100; // Auto-hit!
                $fireOrder->updated = true;
                $this->uninterceptable = true;
                $this->doNotIntercept = true;
                $fireOrder->pubnotes .= " Sustained shot automatically hits.";
        
                return;
            }
        
            parent::calculateHitBase($gamedata, $fireOrder); // Default routine if not an auto-hit.
        }
 

        public function generateIndividualNotes(?TacGamedata $gameData, ?DBManager $dbManager): void {
            switch($gameData->phase) {
                case 4: // Post-Firing phase
                    $firingOrders = $this->getFireOrders($gameData->turn); // Get fire orders for this turn
                    if (!$firingOrders) {
                        break; // No fire orders, nothing to process
                    }

                    $ship = $this->getUnit(); // Ensure ship is defined before use

                    if($this->isDestroyed() || $ship->isDestroyed()) break;                    
        
                    foreach ($firingOrders as $firingOrder) { //Should only be 1.
                        $didShotHit = $firingOrder->shotshit; //1 or 0 depending on hit or miss.
                        $targetid = $firingOrder->targetid;

                        // Check for sustained mode condition
                        if ($this->isOverloadingOnTurn($gameData->turn) && $this->loadingtime <= $this->overloadturns) {
                            if (($this->overloadshots - 1) > 0) { // Ensure not the last sustained shot
                                $notekey = 'targetinfo';
                                $noteHuman = 'ID of Target fired at';
                                $notevalue = $targetid . ';' . $didShotHit;
                                $this->individualNotes[] = new IndividualNote(
                                    -1, TacGamedata::$currentGameID, $gameData->turn, $gameData->phase,
                                    $ship->id, $this->id, $notekey, $noteHuman, $notevalue
                                );
                            }
                        
         
                            if ($didShotHit == 0) {
                                continue; // Shot missed, no need to track damage
                            }
        
                            // Process damage to target systems
                            $target = $gameData->getShipById($targetid);
                            if (!$target || !is_array($target->systems) || empty($target->systems)) {
                                continue; // Ensure valid target and systems exist
                            }

                            foreach ($target->systems as $system) {
                                $systemDamageThisTurn = 0;
                                $notes = 0; // Tracks how much armor should be ignored next turn
        
                                foreach ($system->damage as $damage) {
                                
                                    if ($damage->turn == $gameData->turn){  // Only consider this turn’s damage
                                    
                                        if ($damage->shooterid == $ship->id && $damage->weaponid == $this->id) {

                                            $systemDamageThisTurn += $damage->damage; // Accumulate total damage dealt this turn
                                        }
                                    }
                                }
                
                                if ($systemDamageThisTurn > 0) { // Ensure damage was dealt
                                    if ($systemDamageThisTurn >= $system->armour) {
                                        $notes = $system->armour; // All armor used up
                                    } else {
                                        $notes = $systemDamageThisTurn; // Partial armor penetration
                                    }
            
                                    // Create note(s) for armor ignored next turn
                                    while ($notes > 0) {
                                        $notekey = 'systeminfo';
                                        $noteHuman = 'ID of System fired at';
                                        $notevalue = $system->id;
                                        $this->individualNotes[] = new IndividualNote(
                                            -1, TacGamedata::$currentGameID, $gameData->turn, $gameData->phase,
                                            $ship->id, $this->id, $notekey, $noteHuman, $notevalue
                                        );
                                        $notes--;
                                    }
                                }
                            }    
                        }
                    }
                    break;
            }
        } // end of function generateIndividualNotes


        public function onIndividualNotesLoaded(TacGamedata $gamedata): void
        {
            // Process rearrangements made by player					
            foreach ($this->individualNotes as $currNote) {
                if ($currNote->turn == $gamedata->turn - 1) { // Only interested in last turn’s notes               
                    if ($currNote->notekey == 'targetinfo') {
                        if (strpos($currNote->notevalue, ';') === false) {
                            continue; // Skip notes with invalid format
                        }
        
                        $explodedValue = explode(';', $currNote->notevalue);
                        if (count($explodedValue) === 2) { // Ensure correct format
                            $targetId = $explodedValue[0];
                            $didHit = $explodedValue[1];
        
                            $this->sustainedTarget[$targetId] = $didHit; // Store target ID and hit status
                        }
                    }
            
                    // Process armor reductions
                    if ($currNote->notekey == 'systeminfo') {
                        $this->sustainedSystemsHit[] = $currNote->notevalue; // Store system ID
                    }    
                }
            }				

            //and immediately delete notes themselves, they're no longer needed (this will not touch the database, just memory!)
            $this->individualNotes = array();
                   
        }//endof onIndividualNotesLoaded               

        //Called from core firing routines to check if any armour should be bypassed by a sustained shot.
        public function getsustainedSystemsHit(): ?array
        {
            if(!empty($this->sustainedSystemsHit) && is_array($this->sustainedSystemsHit)){
                return $this->sustainedSystemsHit; 
            } else{
                return null;
            }
        }    

        // Sustained shots only apply shield damage reduction once.
        public function shieldInteractionDamage(BaseShip $target, BaseShip $shooter, ?array $pos, int|float|null $turn, ShipSystem $shield, int|float $mod) {
            $toReturn = max(0, $mod);
         
            // Ensure sustainedTarget is set and not an empty array before checking its keys
            if (!empty($this->sustainedTarget) && is_array($this->sustainedTarget) && array_key_exists($target->id, $this->sustainedTarget)) {
                $toReturn = 0;
            }
               
            return $toReturn;
        }

        public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->sustainedTarget = $this->sustainedTarget;	//Needed for front end hit calculation                      			
			return $strippedSystem;
		}    

        public function isOverloadingOnTurn(int|float|null $turn = null): bool{
            return true;
        }  

        public function getDamage(?FireOrder $fireOrder): int{ return 30 ;  }
        public function setMinDamage(): void{     $this->minDamage = 30 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30 ;      }

    }//endof AncientParticleCutter


/* The System primary weapon */
class NeutronBlaster extends Weapon{
	public ?string $name = "NeutronBlaster";
	public int|string|null $displayName = "Neutron Blaster";
	public ?string $iconPath = "NeutronBlaster.png";
	
	public string $animation = "laser";
	public array $animationColor = array(98, 127, 82);
 
    public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!
 
  	public array $gunsArray = array(1=>1, 2=>1, 3=>1); // mode 1: fires twice per blaster (uncombined); modes 2/3: single combined shot
 
	//technical variables for combined shot
	public bool $isCombined = false;
	public bool $alreadyConsidered = false;
	
	public int|float|null $loadingtime = 1;
	public int|float|null $normalload = 3; //lets $turnsloaded climb as high as 3, so Mode 3's 3-turn cooldown can be checked
	
	public bool $uninterceptable = true; //Neutron Blaster is uninterceptable
	public int|float $intercept = 3; //intercept rating -3
	public int $modeLetters = 1;
	public array $modeLettersArray = array(
		1 => 1,
		2 => 1,
		3 => 1,
	);
	
	public $firingMode = 1;	
	public array $firingModes = array(
		1 => "1-Blaster",
		2 => "2-Blasters",
		3 => "3-Blasters",
	);
	
	public int $priority = 6; 
	public array $priorityArray = array(1=>4, 2=>7, 3=>8); 
    public int|float $rangePenalty = 0.5; 
	public array $rangePenaltyArray = array(1=>0.5, 2=>0.33, 3=>0.25);
	public array $fireControl = array(6, 1, 1); // fighters, <=mediums, <=capitals 
	public array $fireControlArray = array( 1=>array(6, 4, 2), 2=>array(4,4,4), 3=>array(null,6,6)); 
 
	//number of blasters required to fire per mode (mode 2 needs 2 combined, mode 3 needs 3 combined)
	public array $blastersRequiredArray = array( 1=>1, 2=>2, 3=>3 );
 
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public array $damageTypeArray = array( 1=>"Standard", 2=>"Raking", 3=>"Raking");
	public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
	public array $weaponClassArray = array(1=>'Electromagnetic', 2=>'Electromagnetic', 3=>'Electromagnetic');
    public bool $canSplitShots = false; //not a real "split" - only used to route Modes 2/3 through doMultipleFireOrders, where the combine readiness gate lives
    public array $canSplitShotsArray = array(1=>false, 2=>true, 3=>true );          
	
	//rake size array
	public int $raking = 15;//more in higher modes
	public array $rakingArray = array( 1=>10, 2=>15, 3=>20 );
	
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc )
	{
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
			$maxhealth = 15;
		}
		if ( $powerReq == 0 ){
			$powerReq = 8;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}
 
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);   
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}	    		
		$this->data["Special"] .= "Uninterceptable. Higher modes combine several blasters on the same target.";
		$this->data["Special"] .= "<br>Firing modes (damage, range penalty):";
		$this->data["Special"] .= "<br> - 1 Blaster: 1d10+10 Raking(10), 2 shots, -2.5/hex";
		$this->data["Special"] .= "<br> - 2 Blasters: 3d10+30 Raking(15), -1.65/hex";
		$this->data["Special"] .= "<br> - 3 Blasters: 7d10+70 Raking(20), -1.25/hex";
		$this->data["Special"] .= "<br>Recharge: Mode 1 fires every turn. Mode 2 needs its 2 blasters held unfired for 1 turn (every other turn); Mode 3 its 3 blasters held for 2 turns (every third turn).";
		$this->data["Special"] .= "<br>Mis-declared: a shot without enough blasters allocated in its mode automatically misses.";
		$this->data["Special"] .= "<br>A blaster without enough charged blasters for its mode will not fire.";
		$this->data["Special"] .= "<br>Must be ordered to intercept explicitly.";
	}
 
	public function getDamage(?FireOrder $fireOrder): int|float{
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 1)+10; // fired individually, twice per blaster
			case 2:
				return Dice::d(10, 3)+30; // 1 shot from 2 combined blasters
			case 3:	
				return Dice::d(10, 7)+70; // 1 shot from 3 combined blasters
			default: //should never go here
				return Dice::d(10, 1)+10;
		}
	}
        
	public function setMinDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->minDamage = 11; 
				break;
			case 2:
				$this->minDamage = 33; 
				break;
			case 3:
				$this->minDamage = 77; 
				break;
			default: //should never go here
				$this->minDamage = 11;
				break;
		}
	}
	
	public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 20; 
				break;
			case 2:
				$this->maxDamage = 60; 
				break;
			case 3:
				$this->maxDamage = 140; 
				break;
			default: //should never go here
				$this->maxDamage = 20;
				break;
		}
	}

	/* Combine readiness gate: this blaster and every prospective combining partner must all
	 * have turnsloaded >= blastersNeeded - i.e. the more blasters a mode needs, the longer
	 * they must sit unfired first (Mode 2 needs 2 turns' worth of charge, Mode 3 needs 3).
	 * Uses the engine's own $turnsloaded counter (the same property HypergravitonBlaster
	 * reads directly for its load-based damage bonus) rather than reconstructing firing
	 * history ourselves. */
	protected function readyToCombine(TacGamedata $gamedata, BaseShip $firingShip, array $subordinateOrders, int $blastersNeeded): bool{
		if ($this->turnsloaded < $blastersNeeded) return false;
		foreach ($subordinateOrders as $subOrder){
			$subWeapon = $firingShip->getSystemById($subOrder->weaponid);
			if ($subWeapon->turnsloaded < $blastersNeeded) return false;
		}
		return true;
	}
	
	//hit chance calculation is standard - no power drain (unlike the weapon this was based on)
	//if already combining - do not fire at all (set hit chance at 0, uninterceptable, zero shots)
	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void{
		$this->changeFiringMode($fireOrder->firingMode);
		$doCalculate = true;
		$this->alreadyConsidered = true;
		if ($this->isCombined){  //this weapon is being used as subordinate combination weapon! 
			$notes = "technical fire order - weapon combined into another shot";
			$fireOrder->chosenLocation = 0;
			$fireOrder->needed = 0;
			$fireOrder->shots = 0;
			$fireOrder->notes = $notes;
			$fireOrder->updated = true;
			$this->doNotIntercept = true;
			return;
		}
		
		$blastersNeeded = $this->blastersRequiredArray[$fireOrder->firingMode]; 
 
		if ($blastersNeeded < 2){ //nothing extra is needed, do fire!
			$doCalculate = true;
		} else {//additional blasters needed!
			$firingShip = $gamedata->getShipById($fireOrder->shooterid);
			$subordinateOrders = array();
			$subordinateOrdersNo = 0;
			//look for firing orders from same ship at same target (and same called id as well) in same mode - and make sure it's same type of weapon
			$allOrders = $firingShip->getAllFireOrders($gamedata->turn);
			foreach($allOrders as $subOrder) {
				if (($subOrder->type == 'normal') && ($subOrder->targetid == $fireOrder->targetid) && ($subOrder->calledid == $fireOrder->calledid) && ($subOrder->firingMode == $fireOrder->firingMode) ){ 
					//order data fits - is weapon another Neutron Blaster?...
					$subWeapon = $firingShip->getSystemById($subOrder->weaponid);
					if ($subWeapon instanceof NeutronBlaster){
						if (!$subWeapon->alreadyConsidered){ //ok, can be combined then!
							$subordinateOrdersNo++;
							$subordinateOrders[] = $subOrder;
						}
					}
				}
				if ($subordinateOrdersNo>=($blastersNeeded-1)) break;//enough subordinate weapons found! - exit loop
			}						
			if ($subordinateOrdersNo == ($blastersNeeded-1)){ //enough blasters found - but they also need to have been held ready long enough
				$readyToCombine = $this->readyToCombine($gamedata, $firingShip, $subordinateOrders, $blastersNeeded);

				if ($readyToCombine){ //combining - set other combining weapons/fire orders to technical status!
					foreach($subordinateOrders as $subOrder){
						$subWeapon = $firingShip->getSystemById($subOrder->weaponid);
						$subWeapon->isCombined = true;
						$subWeapon->alreadyConsidered = true;
						$subWeapon->doNotIntercept = true;
					}				
					$doCalculate = true;
				}else{//blasters found, but not all held ready long enough - mark technical and don't fire
					$notes = "technical fire order - weapon mis-declared (all combining blasters must be held unfired long enough)";
					$fireOrder->chosenLocation = 0;
					$fireOrder->needed = 0;
					$fireOrder->shots = 0;
					$fireOrder->notes = $notes;
					$fireOrder->updated = true;
					$this->doNotIntercept = true;
					$doCalculate = false;
				}
			}else{//not enough weapons to combine in this mode - mark technical and don't fire
				$notes = "technical fire order - weapon mis-declared";
				$fireOrder->chosenLocation = 0;
				$fireOrder->needed = 0;
				$fireOrder->shots = 0;
				$fireOrder->notes = $notes;
				$fireOrder->updated = true;
				$this->doNotIntercept = true;
				$doCalculate = false;
			}
		}
		
		if($doCalculate){
			parent::calculateHitBase($gamedata, $fireOrder); //standard hit chance calculation, no power drain
		}
	}//endof function calculateHitBase
 
}//endof class NeutronBlaster






class NeutronBlasterFtr extends Weapon{ 

		public ?string $name = "NeutronBlasterFtr";
		public int|string|null $displayName = "Light Neutron Blaster";
		public ?string $iconPath = "NeutronBlaster.png";
	
		//visual display 
		public array $animationArray = array(1=>'laser', 2=>'laser', 3=>'laser');
		public array $animationColorArray = array(1=>array(98, 127, 82), 2=>array(98, 127, 82), 3=>array(98, 127, 82));
	
		public int $factionAge = 3; //Ancient
	
		//actual weapons data
		public array $priorityArray = array(1=>7, 2=>5, 3=>3);
		public array $uninterceptableArray = array(1=>true, 2=>true, 3=>true);
		public array $defaultShotsArray = array(1=>1, 2=>1, 3=>2); 
	
		public array $loadingtimeArray = array(1=>3, 2=>2, 3=>1); //mode 1 should be the one with longest loading time
		public array $rangePenaltyArray = array(1=>1, 2=>1.5, 3=>2);
		public array $fireControlArray = array( 1=>array(null, 0, 0), 2=>array(-2, 0, 0), 3=>array(0, 0, 0) ); // fighters, <mediums, <capitals 
	
		public array $firingModes = array(1=>'Heavy', 2=>'Medium', 3=>'Rapid');
		public array $damageTypeArray = array(1=>'Standard', 2=>'Standard', 3=>'Standard'); //indicates that this weapon does damage in Pulse mode
		public array $weaponClassArray = array(1=>'Electromagnetic', 2=>'Electromagnetic', 3=>'Electromagnetic'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
		public int|float $intercept = 2; //technically only Pulse Cannon can intercept, but entire weapon is fired anyway - so it affects visuals only, and mode 1 should be the one with interception for technical reasons
	
        function __construct(int $startArc, int $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Can fire in three modes depending on the turns charged. ';
			$this->data["Special"] .= "<br>Rapid Fire: 1 turn, 2 shots of 1d6+6 damage, -2 per hex";  
			$this->data["Special"] .= "<br>Medium Charge: 2 turns, 1 shot of 2d6+9 damage, -3 per 2 hexes";  
			$this->data["Special"] .= "<br>Heavy Charge: 3 turns, 1 shot of 4d6+12 damage, -1 per hex";  
        }
	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(6, 4)+12; //Heavy Charge
				break;
			case 2:
				return Dice::d(6, 2)+9; //Medium Charge
				break;
			case 3:
				return Dice::d(6, 1)+6; //Rapid Fire
				break;
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 16; //Heavy Charge
				break;
			case 2:
				$this->minDamage = 11; //Medium charge
				break;	
			case 3:
				$this->minDamage = 7; //Rapid Fire
				break;
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 36; //Heavy Charge
				break;
			case 2:
				$this->maxDamage = 21; //Medium charge
				break;	
			case 3:
				$this->maxDamage = 12; //Rapid Fire
				break;
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
} //endof class NeutronBlasterFtr


class NeutronBeam extends Laser{
		public ?string $name = "NeutronBeam";
        public int|string|null $displayName = "Neutron Beam";
        public ?string $iconPath = "NeutronBlaster.png";
        public string $animation = "laser";
        public array $animationColor = array(98, 127, 82); 
        
        public int|float|null $loadingtime = 2;
		public int|float|null $normalload = 3;
		public int $raking = 15;
		public int $priority = 8; //heavy Raking	

		public int $factionAge = 3; //Ancient
		
        public int|float $rangePenalty = 0.33; //-1 per 3 hexes
        public array $fireControl = array(0, 3, 6);

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 14;
			if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

	    public string $weaponClass = "Electromagnetic"; 
	    
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn); 
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}	    		  
			$this->data["Special"] .= "Can fire at accelerated RoF for less damage:";  
			$this->data["Special"] .= "<br> - 1 per 2 turns: 3d10+20"; 
			$this->data["Special"] .= "<br> - 1 per 3 turns: 4d10+40"; 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->turnsloaded){
            	case 0:
            	case 1: 
            	case 2:
                	return Dice::d(10,3)+20;
					break;
			    default:
			    	return Dice::d(10,4)+40;
					break;			
        	}
		return null; }

        public function setMinDamage(): void{
            switch($this->turnsloaded){
            	case 1:
            	case 2:
                    $this->minDamage = 23 ;
                    break;
                default:
                    $this->minDamage = 44 ;  
                    break;
            }
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                case 2:
                    $this->maxDamage = 50 ;
                    break;
                default:
                    $this->maxDamage = 80 ;  
                    break;
            }
		}

		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->data = $this->data;
			$strippedSystem->minDamage = $this->minDamage;
			$strippedSystem->minDamageArray = $this->minDamageArray;
			$strippedSystem->maxDamage = $this->maxDamage;
			$strippedSystem->maxDamageArray = $this->maxDamageArray;				
			return $strippedSystem;
		}

} // End of class NeutronBeam


class NeutronCannon extends Laser{
    	public ?string $name = "NeutronCannon";
        public int|string|null $displayName = "Neutron Cannon";
		public ?string $iconPath = "NeutronCannon.png";
        public string $animation = "laser";
        public array $animationColor = array(98, 127, 82);
		public int $raking = 15;
        public int $priority = 8;		

		public int $factionAge = 3; //Ancient

        public int|float|null $loadingtime = 3;
			
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-4, 2, 4); // fighters, <=mediums, <=capitals 

	    public string $weaponClass = "Electromagnetic"; 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 12;
            }
            if ( $powerReq == 0 ){
                $powerReq = 6;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 7)+20;   }
        public function setMinDamage(): void{     $this->minDamage = 27 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 90 ;      }

}  // endof NeutronCannon

class HvyNeutronCannon extends Laser{
    	public ?string $name = "HvyNeutronCannon";
        public int|string|null $displayName = "Heavy Neutron Cannon";
		public ?string $iconPath = "NeutronCannon.png";
        public string $animation = "laser";
        public array $animationColor = array(98, 127, 82);
		public int $raking = 20;
        public int $priority = 8;		

		public int $factionAge = 3; //Ancient

        public int|float|null $loadingtime = 3;
			
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-5, 2, 4); // fighters, <=mediums, <=capitals 

	    public string $weaponClass = "Electromagnetic"; 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 15;
            }
            if ( $powerReq == 0 ){
                $powerReq = 9;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 7)+30;   }
        public function setMinDamage(): void{     $this->minDamage = 37 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 100 ;      }

}  // endof HvyNeutronCannon

class PlasmaArray extends Plasma{
    	public ?string $name = "PlasmaArray";
        public int|string|null $displayName = "Plasma Array";
		public ?string $iconPath = "EWHeavyPointPlasmaGun.png";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
    	public array $trailColor = array(75, 250, 90);
    	public int $projectilespeed = 15;
        public int|float $animationWidth = 5;
    	public int|float $animationExplosionScale = 0.30;
    	public int $trailLength = 20;
        public int $priority = 5;		
    	public int|float $rangeDamagePenalty = 0.5;
        public int|float $guns = 2;

		public int $factionAge = 3; //Ancient

        public int|float $intercept = 1;
    		        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(6, 4, 3); // fighters, <=mediums, <=capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 8;
            }
            if ( $powerReq == 0 ){
                $powerReq = 4;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int{        return 20;   }
        public function setMinDamage(): void{     $this->minDamage = 20 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 ;      }

}  // endof PlasmaArray



    class FusionBomb extends Torpedo{
        public ?string $name = "FusionBomb";
        public int|string|null $displayName = "Fusion Bomb";
        public ?string $iconPath = "EWNuclearTorpedo.png";
        public int|float $range = 10;
        public int $distanceRange = 20;
        public int|float|null $loadingtime = 3;

		public int $factionAge = 3; //Ancient
        
        public string $weaponClass = "Plasma"; //deals Plasma, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Flash"; 
        
        public array $fireControl = array(null, 2, 3); // fighters, <mediums, <capitals 
        
        public array $trailColor = array(206, 32, 41);
        public string $animation = "trail";
        public array $animationColor = array(206, 32, 41);
        public int|float $animationExplosionScale = 0.7;
        public int $projectilespeed = 11;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;
        public int $priority = 1; //Flash! should strike first (?)
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 9;
            }
            if ( $powerReq == 0 ){
                $powerReq = 5;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
	    //ignores half armor (as a Plasma weapon should!) - now handled by standard routines
    	
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Ignores half of armor.";
		}
        
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4) + 20;   }
        public function setMinDamage(): void{     $this->minDamage = 24;      }
        public function setMaxDamage(): void{     $this->maxDamage = 60;      }
    
    }//endof class FusionBomb


    class SeekerTorp extends Torpedo{
        public ?string $name = "SeekerTorp";
        public int|string|null $displayName = "Seeker Torpedo";
        public ?string $iconPath = "TrekPhotonicTorpedo.png";
        public int|float $range = 50;
        public int $distanceRange = 65;
        public int|float|null $loadingtime = 2;

		public int $factionAge = 3; //Ancient
        
        public string $weaponClass = "Ballistic"; //deals Plasma, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Standard"; 
        
        public array $fireControl = array(null, 2, 3); // fighters, <mediums, <capitals 
        
        public array $trailColor = array(98, 127, 82);
        public string $animation = "ball";
        public array $animationColor = array(98, 127, 82);
        public int|float $animationExplosionScale = 0.7;
        public int $projectilespeed = 11;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;
        public int $priority = 4; 
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 6;
            }
            if ( $powerReq == 0 ){
                $powerReq = 5;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}

		}
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1) + 10;   }
        public function setMinDamage(): void{     $this->minDamage = 11;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20;      }
    
    }//endof class Seeker
	
	    class HvySeekerTorp extends Torpedo{
        public ?string $name = "HvySeekerTorp";
        public int|string|null $displayName = "Heavy Seeker Torpedo";
        public ?string $iconPath = "HvySeekerTorp.png";
        public int|float $range = 60;
        public int $distanceRange = 75;
        public int|float|null $loadingtime = 2;

		public int $factionAge = 3; //Ancient
        
        public string $weaponClass = "Ballistic"; //deals Plasma, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Standard"; 
        
        public array $fireControl = array(null, 2, 3); // fighters, <mediums, <capitals 
        
        public array $trailColor = array(98, 127, 82);
        public string $animation = "ball";
        public array $animationColor = array(98, 127, 82);
        public int|float $animationExplosionScale = 0.7;
        public int $projectilespeed = 11;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;
        public int $priority = 4; 
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 8;
            }
            if ( $powerReq == 0 ){
                $powerReq = 6;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}

		}
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2) + 10;   }
        public function setMinDamage(): void{     $this->minDamage = 13;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30;      }
    
    }//endof class HvySeeker



class PlasmaBolt extends Plasma{
    	public ?string $name = "PlasmaBolt";
        public int|string|null $displayName = "Plasma Bolt";
		public ?string $iconPath = "PlasmaBolt.png";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
    	public array $trailColor = array(75, 250, 90);
    	public int $projectilespeed = 15;
        public int|float $animationWidth = 5;
    	public int|float $animationExplosionScale = 0.30;
    	public int $trailLength = 20;
        public int $priority = 5;		
    	public int|float $rangeDamagePenalty = 1;

        public int|float $intercept = 1;
    		        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 1;
        public array $fireControl = array(3, 3, 3); // fighters, <=mediums, <=capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 5;
            }
            if ( $powerReq == 0 ){
                $powerReq = 2;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1) + 9;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 19 ;      }

}  // endof PlasmaBolt


class LaserCannonLance extends Raking{
        public ?string $name = "LaserCannonLance";
        public int|string|null $displayName = "Laser Cannon Lance";
	    public ?string $iconPath = "LaserCannonLance.png";
	
		public array $animationArray = array(1=>'laser', 2=>'laser');
        public array $animationColor = array(230, 0, 0);
   	    	      
	//actual weapons data
   		public array $priorityArray = array(1=>8, 2=>8);
    	public array $gunsArray = array(1=>1, 2=>2); //one Lance, but two Beam shots!
	
        public array $loadingtimeArray = array(1=>4, 2=>3); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.33, 2=>0.5);
        public array $fireControlArray = array( 1=>array(-4, 2, 3), 2=>array(-3, 2, 3) ); 
	
		public array $weaponClassArray = array(1=>'Laser', 2=>'Laser');
		public array $firingModes = array(1=>'Heavy Laser', 2=>'Medium Laser');
		public array $damageTypeArray = array(1=>'Raking', 2=>'Raking'); 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
			//maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ){
				$maxhealth = 16;
			}
			if ( $powerReq == 0 ){
				$powerReq = 12;
			}
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Can fire as either a Heavy Laser or two Medium Laser Cannons.';
        }
	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 4)+20; //Laser Cannon Lance
				break;
			case 2:
				return Dice::d(10, 3)+12; //Medium Laser
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 24; //Laser Cannon Lance
				break;
			case 2:
				$this->minDamage = 15; //Medium Laser
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 60; //Laser Cannon Lance
				break;
			case 2:
				$this->maxDamage = 42; //Medium Laser
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}	
	
} //end of Laser Cannon Lance








?>
