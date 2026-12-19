<?php declare(strict_types=1);
/*file for Battlestar Galactica universe weapons*/

/*file for Battlestar Galactica universe weapons*/

//BSG Fighter Weapons


class BSGHypergun extends Pulse{

        public ?string $name = "BSGHypergun";
        public int|string|null $displayName = "Hypergun";
        public ?string $iconPath = "starwars/swFighter4.png"; 		
		
        public string $animation = "trail";
        public array $animationColor = array(217, 11, 41);
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;

	protected int $useDie = 1; //die used for base number of hits
//		public $rof = 3;
		public int|float $grouping = 15;
		public int|float $maxpulses = 5;
        
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
		public bool $ballisticIntercept = true;
        public int $priority = 5; 
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        
//        public $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Matter";

	function __construct(int|float $startArc, int|float $endArc, $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] .= "<br>Ignores armor, does not overkill.";
		}
		
        public function getDamage(?FireOrder $fireOrder): int{ return 3; }
        public function setMinDamage(): void{ $this->minDamage = 3 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 3 ; }		
		
    } // endof BSGHypergun	



class BSGLtKineticEnergyWeapon extends Pulse{

        public ?string $name = "BSGLtKineticEnergyWeapon";
        public int|string|null $displayName = "Light Kinetic Energy Weapon";
        public ?string $iconPath = "starwars/swFighter2.png"; 		
		
        public string $animation = "trail";
        public array $animationColor = array(217, 11, 41);
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;

	protected int $useDie = 2; //die used for base number of hits
//		public $rof = 3;
		public int|float $grouping = 25;
		public int|float $maxpulses = 2;
        
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
		public bool $ballisticIntercept = true;
        public int $priority = 3; 
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        
//        public $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!

		function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+2; }
        public function setMinDamage(): void{ $this->minDamage = 3 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 8 ; }		
		
    } // endof BSGLtKineticEnergyWeapon	



class BSGKineticEnergyWeapon extends Pulse{

        public ?string $name = "BSGKineticEnergyWeapon";
        public int|string|null $displayName = "Kinetic Energy Weapon";
        public ?string $iconPath = "starwars/swFighter4.png"; 		
		
        public string $animation = "trail";
        public array $animationColor = array(217, 11, 41);
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;

	protected int $useDie = 2; //die used for base number of hits
//		public $rof = 3;
		public int|float $grouping = 15;
		public int|float $maxpulses = 4;
        
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
		public bool $ballisticIntercept = true;
        public int $priority = 3; 
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        
//        public $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!

		function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+3; }
        public function setMinDamage(): void{ $this->minDamage = 4 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 9 ; }		
		
    } // endof BSGKineticEnergyWeapon	


class BSGHvyKineticEnergyWeapon extends Pulse{

        public ?string $name = "BSGHvyKineticEnergyWeapon";
        public int|string|null $displayName = "Heavy Kinetic Energy Weapon";
        public ?string $iconPath = "gatlingPulseCannon.png"; 		
		
        public string $animation = "trail";
        public array $animationColor = array(217, 11, 41);
        public int $trailLength = 6;
        public int|float $animationWidth = 5;
        public int $projectilespeed = 15;
        public int|float $animationExplosionScale = 0.20;

	protected int $useDie = 1; //die used for base number of hits
//		public $rof = 3;
		public int|float $grouping = 20;
		public int|float $maxpulses = 3;
        
        public int|float|null $loadingtime = 2;
        public int $priority = 4; 
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        
//        public $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!

		function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 2)+4; }
        public function setMinDamage(): void{ $this->minDamage = 6 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 16 ; }		
		
    } // endof BSGHvyKineticEnergyWeapon	



class BSGMarineAssault extends Weapon{

        public ?string $name = "BSGMarineAssault";
        public int|string|null $displayName = "Marine Assault";
        public ?string $iconPath = "BSGMarines.png"; 		
		
        public string $animation = "trail";
        public array $animationColor = array(217, 11, 41);
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;
		public bool $noOverkill = true; //this will let simplify entire Matter line enormously!
        public bool $uninterceptable = true;
		public bool $exclusive = true;

        public int|float|null $loadingtime = 2;
        public int $priority = 2; 

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Simulates marines attacking a system directly.";
			$this->data["Special"] .= "<br>Must be in same hex as target.";
			$this->data["Special"] .= "<br>Uninterceptable.";
			$this->data["Special"] .= "<br>No called shot penalty.";
			$this->data["Special"] .= "<br>Causes 3d6+2 matter damage to targetted system.";
		}
        
        public int|float $rangePenalty = 0;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        public int|float $range = 0.1;
        public int $calledShotMod = 0; //instead of usual -8
        
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Matter";

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 3)+2; }
        public function setMinDamage(): void{ $this->minDamage = 5 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 20 ; }		
		
    } // endof BSGMarineAssault	

class BSGCenturions extends Weapon{

        public ?string $name = "BSGCenturions";
        public int|string|null $displayName = "Centurions";
        public ?string $iconPath = "BSGCenturions.png"; 		
		
        public string $animation = "trail";
        public array $animationColor = array(217, 11, 41);
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;
		public bool $noOverkill = true; //this will let simplify entire Matter line enormously!
        public bool $uninterceptable = true;
		public bool $exclusive = true;

        public int|float|null $loadingtime = 2;
        public int $priority = 2; 

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Simulates Centurions attacking a system directly.";
			$this->data["Special"] .= "<br>Must be in same hex as target.";
			$this->data["Special"] .= "<br>Uninterceptable.";
			$this->data["Special"] .= "<br>No called shot penalty.";
			$this->data["Special"] .= "<br>Causes 3d6+2 matter damage to targetted system.";
		}
        
        public int|float $rangePenalty = 0;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        public int|float $range = 0.1;
        public int $calledShotMod = 0; //instead of usual -8
        
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Matter";

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 3)+2; }
        public function setMinDamage(): void{ $this->minDamage = 5 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 20 ; }		
		
    } // endof BSGCenturions	


 class BSGFlakBattery extends Weapon{ 

        public ?string $name = "BSGFlakBattery";
        public int|string|null $displayName = "Flak Battery";
	    public  ?string $iconPath = "FlakCannon.png";

//        public $trailColor = array(245, 245, 44);
        public string $animation = "ball";
//        public $animationColor = array(245, 245, 44);
//        public $animationExplosionScale = 1; //covers 1/2 hex away from explosion center
        public string $animationExplosionType = "AoE";
        public array $explosionColor = array(141, 240, 255);
//        public $projectilespeed = 12;
//        public $animationWidth = 10;
//        public $trailLength = 10;

        public int|float $range = 5;
        public bool $freeintercept = true; //can intercept fire directed at different unit
        public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal
        public int|float $intercept = 3;
        public int|float|null $loadingtime = 1;

		public bool $canInterceptUninterceptable = true;

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Can intercept lasers.";
			$this->data["Special"] .= "<br>May intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 5 hexes.";
		}

        public int|float $rangePenalty = 1; //
        public array $fireControl = array(6, null, null); // fighters, <mediums, <capitals
        public int $priority = 1; //Flash 

        public string $damageType = "Flash"; 
        public string $weaponClass = "Matter";

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function canFreeInterceptShot(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
			//target must be within 5 hexes
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 5) return false;
			
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
		}
		
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 1)+6 ;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
		
    }	//endof class BSGFlakBattery





    class BSGMainBattery extends Pulse{
	/* Belt Alliance Medium Blast Cannon used as template. Stats are very similar.
	Primary difference is that this cannot target fighters, is larger, and uses
	more power.*/
        public ?string $name = "BSGMainBattery";
        public int|string|null $displayName = "Main Battery";
	    public ?string $iconPath = 'NexusHeavyAssaultCannon.png';
		public string $animation = "trail";
		public array $animationColor = array(245, 245, 44);
        public int $trailLength = 20;
        public int|float $animationWidth = 5;
        public int $projectilespeed = 12;
        public int|float $animationExplosionScale = 0.15;
		public int $rof = 3;

        public int $priority = 6;
		public int|float $grouping = 25; //+1/5
        public int|float $maxpulses = 6;
		protected int $useDie = 6; //die used for base number of hits
        
        public int|float|null $loadingtime = 3;
        
        public int|float $rangePenalty = 0.33; //-1/3hex
        public array $fireControl = array(null, 3, 4); // fighters, <mediums, <capitals 

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] .= "<br>Ignores armor, does not overkill.";
		}
		
		public bool $noOverkill = true; //Matter weapon
//		public $damageType = "Pulse";
		public string $weaponClass = "Matter";
        
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 9;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 6;
		}		
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    
        public function getDamage(?FireOrder $fireOrder): int{        return 8;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }
		
    } //endof class BSGMainBattery



    class BSGMedBattery extends Pulse{
	/* Belt Alliance Medium Blast Cannon used as template. Stats are very similar.
	Primary difference is that this cannot target fighters, is larger, and uses
	more power.*/
        public ?string $name = "BSGMedBattery";
        public int|string|null $displayName = "Battery";
	    public ?string $iconPath = 'NexusAssaultCannon.png';
		public string $animation = "trail";
		public array $animationColor = array(245, 245, 44);
        public int $trailLength = 15;
        public int|float $animationWidth = 3;
        public int $projectilespeed = 12;
        public int|float $animationExplosionScale = 0.10;
		public int $rof = 3;

        public int $priority = 6;
		public int|float $grouping = 25; //+1/5
        public int|float $maxpulses = 5;
		protected int $useDie = 5; //die used for base number of hits
        
        public int|float|null $loadingtime = 2;
        
        public int|float $rangePenalty = 0.5; //-1/3hex
        public array $fireControl = array(null, 2, 3); // fighters, <mediums, <capitals 

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] .= "<br>Ignores armor, does not overkill.";
		}
		
		public bool $noOverkill = true; //Matter weapon
//		public $damageType = "Pulse";
		public string $weaponClass = "Matter";
        
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 7;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 4;
		}		
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    
        public function getDamage(?FireOrder $fireOrder): int{        return 5;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 5 ;      }
		
    } //endof class BSGMedBattery




 class FlakArray2 extends InterceptorMkI{ 
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "FlakArray2";
        public int|string|null $displayName = "Flak Array";
        public string $animation = "trail";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.1;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 2;
        public int $trailLength = 8;
	    public  ?string $iconPath = "FlakArray.png";

		public int|float $guns = 2;
        public int|float $intercept = 3;
        public bool $freeintercept = true; //can intercept fire directed at different unit
        public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal
        public int|float|null $loadingtime = 1;

        public $output = 3;
		public bool $canInterceptUninterceptable = true;

        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(5, 4, 3); // fighters, <mediums, <capitals
        public int $priority = 1; //Flash 

        public string $damageType = "Flash"; 
        public string $weaponClass = "Matter";

        public function onConstructed(BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
            parent::onConstructed($ship, $turn, $phase);
            $this->tohitPenalty = $this->getOutput();
            $this->damagePenalty = 0;
     
        }
        
        public function getDefensiveHitChangeMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
            if($this->isDestroyed($turn-1) || $this->isOfflineOnTurn($turn))
                return 0;

            $output = $this->output;
            $output -= $this->outputMod;
            return $output;
        }

        public function getDefensiveDamageMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{
            return 0;
        }
		
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Defensive Flak: -15 to hit on arc with active Flak Array.";
			$this->data["Special"] .= "<br>Can intercept lasers.";
			$this->data["Special"] .= "<br>May intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 5 hexes.";
		}

		public function canFreeInterceptShot(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
			//target must be within 5 hexes
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 5) return false;
			
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
		}

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,1)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16 ;      }
		
    }	//endof class FlakArray2





   class FlakArray extends Weapon{ 
/*Dual mode weapon based off the EA Laser-Pulse Array code to operate more as it did in 
the table top verion. This is based off the Grome Flak Cannon and could be considered an 
advanced version of it as it fires twice and can target ships. The Flak Array has the option 
to manually target a unit in order to provide intercept against all shots from that unit. 
Lastly, the friendly intercept function is available. If the Flak Array is not fired offensively 
and is not fired defensively manually, it will follow the automatic intercept routines. This 
will only be against single weapons, but the Flak Array will still intercept lasers in this 
mode and can still intercept for friendly units.*/

/*This will be set up to function as follows:
1. Default mode will be manual intercept to gain full intercept against all shots from a single unit.
2. Option to switch to offensive-mode. Unlike the Flak Cannon, this can target all units.
3. If nothing is done, it will follow automated, friendly intercept routines.*/

        public ?string $name = "FlakArray";
        public int|string|null $displayName = "Flak Array";
	    public  ?string $iconPath = "FlakArray.png";

		public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(255, 250, 230), 2=>array(255, 250, 230));
        public $animationWidthArray = array(1=>2, 2=>2);
		public array $trailColor = array(30, 170, 255);
        public int $trailLength = 5;
        public int $projectilespeed = 10;
        public array $animationExplosionScaleArray = array(1=>0.6, 2=>0.6);//not used for Laser animation?...

	//actual weapons data
        public array $priorityArray = array(1=>1, 2=>1);
		public array $uninterceptableArray = array(1=>true, 2=>false);
		public array $doNotInterceptArray = array(1=>true, 2=>false);

		public int|float $guns = 2;
        public int|float $intercept = 3;
        public bool $freeintercept = true; //can intercept fire directed at different unit
        public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal
        public int|float|null $loadingtime = 1;

//        public $output = 3;
		public bool $canInterceptUninterceptable = true;

		public int|float $range = 100; //let's put maximum range here, but generous one
	
        public array $loadingtimeArray = array(1=>1, 2=>1); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0, 2=>2);
        public array $fireControlArray = array( 1=>array(50, 50, 50), 2=>array(5, 4, 3) ); // fighters, <mediums, <capitals 
	
		public array $firingModes = array(1=>'Intercept', 2=>'Offensive-mode');
		public array $damageTypeArray = array(1=>'Standard', 2=>'Flash'); //indicates that this weapon does damage in Pulse mode
    	public array $weaponClassArray = array(1=>'Matter', 2=>'Matter'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Can intercept lasers. Fires twice.";
			$this->data["Special"] .= "<br>Friendly intercept: friendly and enemy unit both in arc, friendly unit within 5 hexes. Engages individual shots only.";
			$this->data["Special"] .= "<br>Intercept (I) mode, targeted manually: intercepts all fire from the targeted ship (except ballistics) at the Flak Array's ship, with the usual intercept degradation.";
			$this->data["Special"] .= "<br>Offensive (O) mode: engages any unit as a Matter weapon, 1d10+2 damage (Flash), fire control +25/+20/+15.";
		}

		//hit chance always 100 - so it always hits and is correctly animated
		public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void{

			$this->changeFiringMode($fireOrder->firingMode);  //needs to be outside the switch routine

			switch($this->firingMode){
				case 1:

				//hit chance always 100 - so it always hits and is correctly animated
				$fireOrder->needed = 100; //auto hit!
				$fireOrder->updated = true;

				//while we're at it - we may add appropriate interception orders!	
				if ($fireOrder->targetid >= 0) {//actual target is chosen...				
				$targetShip = $gamedata->getShipById($fireOrder->targetid);
				$allOrders = $targetShip->getAllFireOrders($gamedata->turn);
				
					foreach($allOrders as $subOrder) {
						if (($subOrder->type == 'normal') && ($subOrder->targetid == $fireOrder->shooterid) ){ //something is firing at protected unit - except ballistics!
							$subWeapon = $targetShip->getSystemById($subOrder->weaponid);
							if(!$subWeapon->doNotIntercept){//just those that outright cannot be intercepted - like ramming or mass driver - will not be affected
								$subOrder->totalIntercept += $this->getInterceptionMod($gamedata, $subOrder);//50% effectiveness for lasers etc handled here.
								$subOrder->numInterceptors++;
							}
						}
					}		
				}
				break;
		
			case 2:
		
				parent::calculateHitBase($gamedata, $fireOrder);
				break;
			}

		}//endof function calculateHitBase

	   
		public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void { 

			switch($this->firingMode){
				case 1:

//					$this->changeFiringMode($fireOrder->firingMode);//changing firing mode may cause other changes, too!
					$shooter = $gamedata->getShipById($fireOrder->shooterid);
					/** @var MovementOrder $movement */
					$movement = $shooter->getLastTurnMovement($fireOrder->turn);
	//GTS				$posLaunch = $movement->position;//at moment of launch!!!		
					//$this->calculateHit($gamedata, $fireOrder); //already calculated!
					$rolled = Dice::d(100);
					$fireOrder->rolled = $rolled; ///and auto-hit ;)
					$fireOrder->shotshit++;
					$fireOrder->pubnotes .= "Interception applied to all weapons on target unit that are firing at Flak Cannon-firing ship. "; //just information for player, actual applying was done in calculateHitBase method

					$fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case it wasn't marked yet!
					TacGamedata::$lastFiringResolutionNo++;    //note for further shots
					$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;//mark order in which firing was handled!

					break;
				
				case 2:
				
					parent::fire($gamedata, $fireOrder);
					break;
			}

		} //endof function fire
			
		public function canFreeInterceptShot(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
			//target must be within 5 hexes
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 5) return false;
			
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
		}

        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return 0; //Manual intercept
				break;
			case 2:
				return Dice::d(10, 1)+2; //Anti-fighter shot
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 0; //Manual intercept
				break;
			case 2:
				$this->minDamage = 3; //Anti-fighter shot
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 0; //Manual intercept
				break;
			case 2:
				$this->maxDamage = 12; //Anti-fighter shot
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}

    }	//endof class FlakArray






class SensorSpearFtr extends Weapon{
    /*Modified Abbai weapon - does no damage, but limits target's Sensors next turn.
	Note, the range has been halved to -1/hex. */
    public ?string $name = "SensorSpearFtr";
    public int|string|null $displayName = "DRADIS Jammer";
	
    public int $priority = 10; //let's fire last, order not all that important here!
    public int|float|null $loadingtime = 2;
    public int|float $rangePenalty = 1; //-1/ hex
    public int|float $intercept = 0;
    public array $fireControl = array(0, 0, 0);
	
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

	//let's animate this as a very wide beam...
	public string $animation = "laser";
        public array $animationColor = array(150, 150, 220);
        public array $animationColor2 = array(160, 160, 240);
        public int|float $animationExplosionScale = 0.25;
        public int|float $animationWidth = 10;
        public int|float $animationWidth2 = 0.5;
		private int|float $damagebonus = 0; 

        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 1){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;

            if($nrOfShots === 1){
                $this->iconPath = "sensorSpike.png";
            }

            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
	
    public function setSystemDataWindow(int|float|null $turn): void{
	      parent::setSystemDataWindow($turn);    
	      $this->data["Special"] = "Does no damage, but weakens target's Sensors (-1d3) rating next turn";  
    }	

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);		
		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor

		$effectSensors = Dice::d(3,1);//strength of effect: 1d3
		$fireOrder->pubnotes .= "<br> Sensors reduced by $effectSensors.";
		
		if ($ship instanceof FighterFlight){  //place effect on first fighter, even if it's already destroyed!
			$firstFighter = $ship->getSampleFighter();
			if($firstFighter){
				for($i=1; $i<=$effectSensors;$i++){
					$crit = new tmpsensordown(-1, $ship->id, $firstFighter->id, 'tmpsensordown', $gamedata->turn); 
					$crit->updated = true;
			        	$firstFighter->criticals[] =  $crit;
				}
			}
		}else{ //ship - place effcet on C&C!
			$CnC = $ship->getSystemByName("CnC");
			if($CnC){
				for($i=1; $i<=$effectSensors;$i++){
					$crit = new tmpsensordown(-1, $ship->id, $CnC->id, 'tmpsensordown', $gamedata->turn); 
					$crit->updated = true;
			        	$CnC->criticals[] =  $crit;
				}
			}
		}
	} //endof function onDamagedSystem

	public function getDamage(?FireOrder $fireOrder): int{ return  0;   }
	public function setMinDamage(): void{   $this->minDamage =  0 ;      }
	public function setMaxDamage(): void{   $this->maxDamage =  0 ;      }
	
} //end of class SensorSpearFtr




class SensorSpikeFtr extends Weapon{
    /*Modified Abbai weapon - does no damage, but limits target's Sensors next turn.
	Note, the range has been halved to -1/hex. */
    public ?string $name = "SensorSpikeFtr";
    public int|string|null $displayName = "DRADIS Jammer";
	
    public int $priority = 10; //let's fire last, order not all that important here!
    public int|float|null $loadingtime = 2;
    public int|float $rangePenalty = 1; //-1/ hex
    public int|float $intercept = 0;
    public array $fireControl = array(0, 0, 0);
	
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

	//let's animate this as a very wide beam...
	public string $animation = "laser";
        public array $animationColor = array(150, 150, 220);
        public array $animationColor2 = array(160, 160, 240);
        public int|float $animationExplosionScale = 0.25;
        public int|float $animationWidth = 10;
        public int|float $animationWidth2 = 0.5;
		private int|float $damagebonus = 0; 

        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 1){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;

            if($nrOfShots === 1){
                $this->iconPath = "sensorSpike.png";
            }

            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
	
    public function setSystemDataWindow(int|float|null $turn): void{
	      parent::setSystemDataWindow($turn);    
	      $this->data["Special"] = "Does no damage, but weakens target's Sensors (-1d6) rating next turn";  
    }	

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);		
		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor

		$effectSensors = Dice::d(6,1);//strength of effect: 1d6
		$fireOrder->pubnotes .= "<br> Sensors reduced by $effectSensors.";
		
		if ($ship instanceof FighterFlight){  //place effect on first fighter, even if it's already destroyed!
			$firstFighter = $ship->getSampleFighter();
			if($firstFighter){
				for($i=1; $i<=$effectSensors;$i++){
					$crit = new tmpsensordown(-1, $ship->id, $firstFighter->id, 'tmpsensordown', $gamedata->turn); 
					$crit->updated = true;
			        	$firstFighter->criticals[] =  $crit;
				}
			}
		}else{ //ship - place effcet on C&C!
			$CnC = $ship->getSystemByName("CnC");
			if($CnC){
				for($i=1; $i<=$effectSensors;$i++){
					$crit = new tmpsensordown(-1, $ship->id, $CnC->id, 'tmpsensordown', $gamedata->turn); 
					$crit->updated = true;
			        	$CnC->criticals[] =  $crit;
				}
			}
		}
	} //endof function onDamagedSystem

	public function getDamage(?FireOrder $fireOrder): int{ return  0;   }
	public function setMinDamage(): void{   $this->minDamage =  0 ;      }
	public function setMaxDamage(): void{   $this->maxDamage =  0 ;      }
	
} //end of class SensorSpikeFtr




class CommJammerFtr extends Weapon{
    /*Abbai weapon - does no damage, but limits target's Initiative  next turn
    */
    public ?string $name = "CommJammerFtr";
    public int|string|null $displayName = "Comm Jammer";
	
    public int $priority = 10; //let's fire last, order not all that important here!
    public int|float|null $loadingtime = 3;
    public int|float $rangePenalty = 1; //-1/hex
    public int|float $intercept = 0;
    public array $fireControl = array(0, 2, 2);
    public bool $exclusive = true;
	
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
	private int|float $damagebonus = 0; 
   
	   
	//let's animate this as a very wide beam...
	public string $animation = "laser";
        public array $animationColor = array(150, 150, 220);
        public array $animationColor2 = array(160, 160, 240);
        public int|float $animationExplosionScale = 0.25;
        public int|float $animationWidth = 10;
        public int|float $animationWidth2 = 0.5;

        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 1){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;

            if($nrOfShots === 1){
                $this->iconPath = "commJammer.png";
            }

            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
	
    public function setSystemDataWindow(int|float|null $turn): void{
	      parent::setSystemDataWindow($turn);    
	      $this->data["Special"] = "Does no damage, but weakens target's Initiative (-1d6) rating next turn.";  
    }	
    
	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);		
		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor
		
		$effectIni = Dice::d(6,1);//strength of effect: 1d6
		$effectIni5 = $effectIni * 5;
		$fireOrder->pubnotes .= "<br> Initiative reduced by $effectIni5.";
		
		if ($ship instanceof FighterFlight){  //place effect on first fighter, even if it's already destroyed!
			$firstFighter = $ship->getSampleFighter();
			if($firstFighter){
				for($i=1; $i<=$effectIni;$i++){
					$crit = new tmpinidown(-1, $ship->id, $firstFighter->id, 'tmpinidown', $gamedata->turn); 
					$crit->updated = true;
			        	$firstFighter->criticals[] =  $crit;
				}
			}
		}else{ //ship - place effcet on C&C!
			$CnC = $ship->getSystemByName("CnC");
			if($CnC){
				for($i=1; $i<=$effectIni;$i++){
					$crit = new tmpinidown(-1, $ship->id, $CnC->id, 'tmpinidown', $gamedata->turn); 
					$crit->updated = true;
			        	$CnC->criticals[] =  $crit;
				}
			}
		}
	} //endof function onDamagedSystem

	public function getDamage(?FireOrder $fireOrder): int{ return  0;   }
	public function setMinDamage(): void{   $this->minDamage =  0 ;      }
	public function setMaxDamage(): void{   $this->maxDamage =  0 ;      }
	
} //end of class CommJammerFtr





class BSGMedScattergun extends Pulse{
    /*Markab fighter weapon - d3 shots (here treated as a single Pulse shot, no grouping bonus)*/
       public int|float|null $shots = 2;
	public  ?string $iconPath = "scatterGun.png";
	
	//for Pulse mode
	public int|float $grouping = 2500; //NO GROUPING BONUS
	public int|float $maxpulses = 2;	
	protected int $useDie = 3; //die used for base number of hits
 
    public string $damageType = "Pulse"; 
    public string $weaponClass = "Particle";
   
	//animation for fighter laser - bigger guns need to change size and speed attributes :)
	public ?string $name = "BSGMedScattergun";
	public int|string|null $displayName = "Medium Scattergun";
	public string $animation = "trail";
	public array $animationColor = array(30, 170, 255);
	public int|float $animationExplosionScale = 0.10;
	public int $projectilespeed = 12;
	public int|float $animationWidth = 2;
	public int $trailLength = 10;
	
	public int|float $intercept = 2;
	
	public int|float $rangePenalty = 2;
	
	public int $priority = 4;

	
    
	function __construct(int $startArc, int $endArc){//more than a single emplacement not supported!
		$this->maxpulses = 4;
		$this->defaultShots = 2;	
						
		parent::__construct(0, 1, 0, $startArc, $endArc);
	}    
	
	
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		$this->data["Special"] = 'does always d4 pulses, no grouping bonus';
	}
	
    
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn); //$this->useDie usually
		//$pulses+= $this->getExtraPulses($needed, $rolled); //no grouping bonus for this weapon
		return $pulses;
	}	
	
	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6,2);   }
	public function setMinDamage(): void{     $this->minDamage = 2 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
} //end of class LightScattergun




class FlakBlast extends Weapon{
        public ?string $name = "FlakBlast";
        public int|string|null $displayName = "Flak Blast";
		public ?string $iconPath = "PlasmaWeb.png";
		
		public int|float $range = 5;
		public int|float|null $loadingtime = 1;
//		public $hextarget = true;
		
		public bool $flashDamage = true;
		public int $priority = 1;
			
        public string $animation = "ball";
        public array $trailColor = array(30, 140, 60);
        public array $animationColor = array(30, 140, 60);
        public int|float $animationExplosionScale = 1;
		public string $animationExplosionType = "AoE";
        public int $projectilespeed = 12;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;    

		public $firingMode = 'AoE'; //firing mode - just a name essentially
		public string $damageType = "Flash"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Plasma"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)

        public int|float $rangePenalty = 0; //none
        public array $fireControl = array(50, null, null); // fighters, <mediums, <capitals




	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
    {
        $fireOrder->needed = 100; //100% chance of hitting everything on target hex
        $fireOrder->updated = true;
    } 

	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
        $this->changeFiringMode($fireOrder->firingMode);//changing firing mode may cause other changes, too!
        $shooter = $gamedata->getShipById($fireOrder->shooterid); //so we know which ship is firing, this is useful

		if ($fireOrder->targetid != -1) { //make weapon target hex rather than unit
            $targetship = $gamedata->getShipById($fireOrder->targetid);
            //insert correct target coordinates: CURRENT  target position
            $position = $targetship->getCoPos(); 
            $fireOrder->x = $position["x"];
            $fireOrder->y = $position["y"];
            $fireOrder->targetid = -1; 
        }

		//roll to hit - we'll make a regular roll (irrelevant as hit is automatic, but we need to mark SOME number anyway):
		$rolled = Dice::d(100);
		$fireOrder->rolled = $rolled;

		//deal damage!
        $target = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
        $ships1 = $gamedata->getShipsInDistance($target); //all ships on target hex
        foreach ($ships1 as $targetShip) if ($targetShip instanceOf FighterFlight) {

            $this->AOEdamage($targetShip, $shooter, $fireOrder, $gamedata);
        }
    }
	
	//and now actual damage dealing - and we already know fighter is hit (fire()) doesn't pass anything else)
	//source hex will be taken from firing unit, damage will be individually rolled for each fighter hit
	 public function AOEdamage($target, ?BaseShip $shooter, FireOrder $fireOrder, TacGamedata $gamedata): void
    {
        if ($target->isDestroyed()) return; //no point allocating
            foreach ($target->systems as $fighter) {
                if ($fighter == null || $fighter->isDestroyed()) {
                    continue;
                }
         //roll (and modify as appropriate) damage for this particular fighter:
        $damage = $this->getDamage();
//        $damage = $this->getDamageMod($damage, $shooter, $target, null, $gamedata);
//        $damage -= $target->getDamageMod($shooter, null, $gamedata->turn, $this);

                $this->doDamage($target, $shooter, $fighter, $damage, $fireOrder, null, $gamedata, false);

		}
	}

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
//    	public function getDamage(?FireOrder $fireOrder){        return Dice::d(6, 1)+2;   }
    	public function getDamage(?FireOrder $fireOrder): int{        return 12;   }
        public function setMinDamage(): void{     $this->minDamage = 12;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12;      }
}//endof FlakBlast


//fighter weapon with variable firing arc
class BSGLtKineticEnergyWeaponVA extends Pulse{

        public ?string $name = "BSGLtKineticEnergyWeaponVA";
        public int|string|null $displayName = "Light Kinetic Energy Weapon";
        public ?string $iconPath = "starwars/swFighter2.png"; 		
		
        public string $animation = "trail";
        public array $animationColor = array(217, 11, 41);
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;
           public int|float $defaultShots = 1;
           public int|float|null $shots = 1;

	protected int $useDie = 2; //die used for base number of hits
		public int|float $grouping = 25;
		public int|float $maxpulses = 2;
        
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
		public bool $ballisticIntercept = true; //can intercept ballistic weapons only
        public int $priority = 3; 
		private int|float $damagebonus = 0; 
        
        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(-1, 0, 0); // fighters, <mediums, <capitals
	public array $fireControlArray = array(1=>array(-1, 0, 0), 2=>array(1, 0, 0));

	
	
        public array $firingModes = array(
            1 => "Angled",
            2 => "Focused"
        );
        
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Particle";
	
    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		$this->data["Special"] .= "Alternate mode available - with narrower arc, but FC bonus vs fighters."; 
		$this->data["Special"] .= "<br>Can intercept ballistic weapons only."; 
	}
	
	function __construct(int $startNarrowArc, int $endNarrowArc, int $widen, int $damagebonus, int $nrOfShots){ //narower arc (from/to), difference between narrow and wide arc, damage bonus, number of shots
		$this->maxpulses = $nrOfShots;
		$this->defaultShots = $nrOfShots;
		$this->intercept = $nrOfShots; 
		$this->damagebonus = $damagebonus;
		$this->grouping = 30-5*$nrOfShots; //more guns means better grouping!
		$this->grouping = max(10,$this->grouping); //but no better than +1 per 10!
		
            parent::__construct(0, 1, 0, $startNarrowArc-$widen, $endNarrowArc+$widen);		
		$this->startArcArray = array(1=>$this->startArc, 2=>$startNarrowArc); 
		$this->endArcArray = array(1=>$this->endArc, 2=>$endNarrowArc); 		
		
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/swFighter".$nr.".png";
		
		if($damagebonus > 2) $this->priority++;
		if($damagebonus > 4) $this->priority++;		
		if($damagebonus > 6) $this->priority++;
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6)+$this->damagebonus;  }
        public function setMinDamage(): void{ $this->minDamage = 1+$this->damagebonus ; }
        public function setMaxDamage(): void{ $this->maxDamage = 6+$this->damagebonus ; }		
			
    } // endof BSGLtKineticEnergyWeaponVA	



//fighter weapon with variable firing arc
class BSGHypergunVA extends Pulse{

        public ?string $name = "BSGHypergunVA";
        public int|string|null $displayName = "Hypergun";
        public ?string $iconPath = "starwars/swFighter4.png"; 		
		
        public string $animation = "trail";
        public array $animationColor = array(217, 11, 41);
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;
//           public $defaultShots = 1;
//           public $shots = 1;

	protected int $useDie = 2; //die used for base number of hits
		public int|float $grouping = 15;
		public int|float $maxpulses = 5;
        
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
		public bool $ballisticIntercept = true; //can intercept ballistic weapons only
        public int $priority = 5; 
		private int|float $damagebonus = 0; 
        
        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(-1, 0, 0); // fighters, <mediums, <capitals
		public array $fireControlArray = array(1=>array(-1, 0, 0), 2=>array(1, 0, 0)); 
	
	
        public array $firingModes = array(
            1 => "Angled",
            2 => "Focused"
        );
        
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Matter";
	
    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		$this->data["Special"] .= "Alternate mode available - with narrower arc, but FC bonus vs fighters."; 
		$this->data["Special"] .= "<br>Can intercept ballistic weapons only."; 
	}
	
	function __construct(int $startNarrowArc, int $endNarrowArc, int $widen, int $damagebonus, int $nrOfShots){ //narower arc (from/to), difference between narrow and wide arc, damage bonus, number of shots
		$this->maxpulses = $nrOfShots;
		$this->defaultShots = $nrOfShots;
		$this->intercept = $nrOfShots; 
		$this->damagebonus = $damagebonus;
		$this->grouping = 30-5*$nrOfShots; //more guns means better grouping!
		$this->grouping = max(10,$this->grouping); //but no better than +1 per 10!
		
            parent::__construct(0, 1, 0, $startNarrowArc-$widen, $endNarrowArc+$widen);		
		$this->startArcArray = array(1=>$this->startArc, 2=>$startNarrowArc); 
		$this->endArcArray = array(1=>$this->endArc, 2=>$endNarrowArc); 		
		
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/swFighter".$nr.".png";
		
		if($damagebonus > 2) $this->priority++;
		if($damagebonus > 4) $this->priority++;		
		if($damagebonus > 6) $this->priority++;
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return 3+$this->damagebonus;  }
        public function setMinDamage(): void{ $this->minDamage = 3+$this->damagebonus ; }
        public function setMaxDamage(): void{ $this->maxDamage = 3+$this->damagebonus ; }		
		
    } // endof BSGHypergunVA	




    class LtGuidedMissile extends Torpedo{
    
        public ?string $name = "LtGuidedMissile";
        public int|string|null $displayName = "Light Guided Missile";
        public ?string $iconPath = "NexusSmallEarlyRocket.png"; 		

        public int|float $range = 10;
        public int|float|null $loadingtime = 1;
        
        public array $fireControl = array(3, 1, 0); // fighters, <mediums, <capitals 
        
        public string $animation = "torpedo";
        public array $animationColor = array(30, 170, 255);
		
        public int $priority = 4;
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
 
        public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
        public function setMinDamage(): void{     $this->minDamage = 10;       }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }

    }//endof class LtGuidedMissile

    class MedGuidedMissile extends Torpedo{
    
        public ?string $name = "MedGuidedMissile";
        public int|string|null $displayName = "Medium Guided Missile";
        public ?string $iconPath = "NexusEarlyRocket.png"; 		

        public int|float $range = 30;
        public int|float|null $loadingtime = 2;
        
        public array $fireControl = array(1, 2, 2); // fighters, <mediums, <capitals 
        
        public string $animation = "torpedo";
        public array $animationColor = array(30, 170, 255);
		
        public int $priority = 6;
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 15;   }
        public function setMinDamage(): void{     $this->minDamage = 15; /*- $this->dp;*/      }
        public function setMaxDamage(): void{     $this->maxDamage = 15 ;/*- $this->dp;*/      }
    
    }//endof class MedGuidedMissile

    class HvyGuidedMissile extends Torpedo{
    
        public ?string $name = "HvyGuidedMissile";
        public int|string|null $displayName = "Heavy Guided Missile";
        public ?string $iconPath = "NexusLargeEarlyRocket.png"; 		

        public int|float $range = 50;
        public int|float|null $loadingtime = 3;
        
        public array $fireControl = array(-4, 1, 3); // fighters, <mediums, <capitals 
        
        public string $animation = "torpedo";
        public array $animationColor = array(30, 170, 255);
		
        public int $priority = 7;
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 6;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 20;   }
        public function setMinDamage(): void{     $this->minDamage = 20; /*- $this->dp;*/      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 ;/*- $this->dp;*/      }
    
    }//endof class HvyGuidedMissile






    class LtGuidedMissileS extends Torpedo{
    
        public ?string $name = "LtGuidedMissileS";
        public int|string|null $displayName = "Special Light Guided Missile";
        public ?string $iconPath = "NexusSmallEarlyRocket.png"; 		

        public int|float $range = 10;
        public array $loadingtimeArray = array(1=>1, 2=>1, 3=>1);
        
        public array $fireControlArray = array(1=>array(3, 1, 0), 2=>array(3, 1, 0), 3=>array(3, 1, 0)); // fighters, <mediums, <capitals
        
        public string $animation = "torpedo";
        public array $animationColor = array(30, 170, 255);
		
        public array $priorityArray = array(1=>3, 2=>1, 3=>1); // Explosive, Initiative, EM

		public array $firingModes = array(1=>'Standard', 2=>'Disruption', 3=>'Electromagnetic'); //equals to available missiles; data is basic - if launcher is special, constructor will modify it
        public array $damageTypeArray = array(1=>"Standard", 2=>"Standard", 3=>"Standard"); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public array $weaponClassArray = array(1=>'Ballistic', 2=>'Electromagnetic', 3=>'Electromagnetic');

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Standard: 10 damage, no other effect.";
			$this->data["Special"] .= "<br>Disruption: -1d3 initiative to target.";
			$this->data["Special"] .= "<br>Electromagnetic: effect depends on what is hit:";
			$this->data["Special"] .= "<br> - Powered system: shut down.";
			$this->data["Special"] .= "<br> - Non-powered system: +1 critical roll.";
			$this->data["Special"] .= "<br> - Fighter: dropout (not superheavy).";
			$this->data["Special"] .= "<br>Does not affect units protected by Advanced Armor.";
		}
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);			
		switch($this->firingMode){
			case 1:
				break;
			case 2:
				if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect at all vs Advanced Armor

				$effectIni = Dice::d(3,1);//strength of effect: 1d3
				$effectIni5 = $effectIni * 5;
				$fireOrder->pubnotes .= "<br> Initiative reduced by $effectIni5.";

				if ($ship instanceof FighterFlight){  //place effect on first fighter, even if it's already destroyed!
					$firstFighter = $ship->getSampleFighter();
					if($firstFighter){
						for($i=1; $i<=$effectIni;$i++){
							$crit = new tmpinidown(-1, $ship->id, $firstFighter->id, 'tmpinidown', $gamedata->turn); 
							$crit->updated = true;
								$firstFighter->criticals[] =  $crit;
						}
					}
				}else{ //ship - place effcet on C&C!
					$CnC = $ship->getSystemByName("CnC");
					if($CnC){
						for($i=1; $i<=$effectIni;$i++){
							$crit = new tmpinidown(-1, $ship->id, $CnC->id, 'tmpinidown', $gamedata->turn); 
							$crit->updated = true;
								$CnC->criticals[] =  $crit;
						}
					}
				}
				break;
			case 3:
				$crit = null;
		
				if (!WeaponEM::isTargetEMResistant($ship,$system)){ //no effect at all vs Advanced Armor
					if ($system instanceof Fighter && !($ship->superheavy)){
						if (!WeaponEM::resistsDropout($ship, $fireOrder)){ //EM hardening: a d6 of 1-2 resists the dropout (tabletop)
							$crit = new DisengagedFighter(-1, $ship->id, $system->id, "DisengagedFighter", $gamedata->turn);
							$crit->updated = true;
							$crit->inEffect = true;
							$system->criticals[] =  $crit;
							$fireOrder->pubnotes .= " DROPOUT! ";
						}
					}else if ($system->powerReq > 0 || $system->canOffLine ){
						if (!WeaponEM::resistsShutdown($ship, $fireOrder)) $system->addCritical($ship->id, "ForcedOfflineOneTurn", $gamedata); //EM hardening: a d6 of 1 resists the shutdown (tabletop)
					} else { //force critical roll at +4
						$system->forceCriticalRoll = true;
						$system->critRollMod += 1;
					}
				}
		
			
		}		
	}

		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return 10;  //Standard
			    	break;
            	case 2:
            	   	return 0;   //Initiative
			    	break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 10;
								break;
						case 2:
								$this->minDamage = 0;
								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 10;
								break;
						case 2:
								$this->maxDamage = 0;
								break;
				}
				$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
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
    
    } //endof class LtGuidedMissileS

    class MedGuidedMissileS extends Torpedo{
    
        public ?string $name = "MedGuidedMissileS";
        public int|string|null $displayName = "Special Medium Guided Missile";
        public ?string $iconPath = "NexusEarlyRocket.png"; 		

        public int|float $range = 30;
//        public $loadingtime = 2;
        public array $loadingtimeArray = array(1=>2, 2=>2, 3=>2);
//        public $loadingtimeArray = array(1=>2, 2=>2);
        
//        public $fireControl = array(1, 2, 2); // fighters, <mediums, <capitals 
        public array $fireControlArray = array(1=>array(1, 2, 2), 2=>array(1, 2, 2), 3=>array(1, 2, 2)); // fighters, <mediums, <capitals
//        public $fireControlArray = array(1=>array(1, 2, 2), 2=>array(1, 2, 2)); // fighters, <mediums, <capitals
        
        public string $animation = "torpedo";
        public array $animationColor = array(30, 170, 255);
		
//        public $priority = 6;
        public array $priorityArray = array(1=>5, 2=>1, 3=>1); // Explosive, Initiative, EM

		public array $firingModes = array(1=>'Standard', 2=>'Disruption', 3=>'Electromagnetic'); //equals to available missiles; data is basic - if launcher is special, constructor will modify it
        public array $damageTypeArray = array(1=>"Standard", 2=>"Standard", 3=>"Standard"); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public array $weaponClassArray = array(1=>'Ballistic', 2=>'Electromagnetic', 3=>'Electromagnetic');

//		public $firingModes = array(1=>'Standard', 2=>'Initiative'); //equals to available missiles; data is basic - if launcher is special, constructor will modify it
//        public $damageTypeArray = array(1=>"Standard", 2=>"Standard"); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
 //       public $weaponClassArray = array(1=>'Ballistic', 2=>'Electromagnetic');

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Standard: 15 damage, no other effect.";
			$this->data["Special"] .= "<br>Disruption: -1d3 initiative and -1d3 sensors to target.";
			$this->data["Special"] .= "<br>Electromagnetic: effect depends on what is hit:";
			$this->data["Special"] .= "<br> - Structure: -1 power.";
			$this->data["Special"] .= "<br> - Powered system: shut down.";
			$this->data["Special"] .= "<br> - Non-powered system: +4 critical roll.";
			$this->data["Special"] .= "<br> - Fighter: dropout (not superheavy).";
			$this->data["Special"] .= "<br>Does not affect units protected by Advanced Armor.";
		}
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);			
		switch($this->firingMode){
			case 1:
				break;
			case 2:
				if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect at all vs Advanced Armor

				$effectIni = Dice::d(3,1);//strength of effect: 1d3
				$effectSensors = Dice::d(3,1);//strength of effect: 1d3
				$effectIni5 = $effectIni * 5;
				$fireOrder->pubnotes .= "<br> Initiative reduced by $effectIni5, Sensors by $effectSensors.";

				if ($ship instanceof FighterFlight){  //place effect on first fighter, even if it's already destroyed!
					$firstFighter = $ship->getSampleFighter();
					if($firstFighter){
						for($i=1; $i<=$effectSensors;$i++){
							$crit = new tmpsensordown(-1, $ship->id, $firstFighter->id, 'tmpsensordown', $gamedata->turn); 
							$crit->updated = true;
								$firstFighter->criticals[] =  $crit;
						}
						for($i=1; $i<=$effectIni;$i++){
							$crit = new tmpinidown(-1, $ship->id, $firstFighter->id, 'tmpinidown', $gamedata->turn); 
							$crit->updated = true;
								$firstFighter->criticals[] =  $crit;
						}
					}
				}else{ //ship - place effcet on C&C!
					$CnC = $ship->getSystemByName("CnC");
					if($CnC){
						for($i=1; $i<=$effectSensors;$i++){
							$crit = new tmpsensordown(-1, $ship->id, $CnC->id, 'tmpsensordown', $gamedata->turn); 
							$crit->updated = true;
								$CnC->criticals[] =  $crit;
						}
						for($i=1; $i<=$effectIni;$i++){
							$crit = new tmpinidown(-1, $ship->id, $CnC->id, 'tmpinidown', $gamedata->turn); 
							$crit->updated = true;
								$CnC->criticals[] =  $crit;
						}
					}
				}
				break;
			case 3:
				$crit = null;
		
				if (!WeaponEM::isTargetEMResistant($ship,$system)){ //no effect at all vs Advanced Armor
					if ($system instanceof Fighter && !($ship->superheavy)){
						if (!WeaponEM::resistsDropout($ship, $fireOrder)){ //EM hardening: a d6 of 1-2 resists the dropout (tabletop)
							$crit = new DisengagedFighter(-1, $ship->id, $system->id, "DisengagedFighter", $gamedata->turn);
							$crit->updated = true;
							$crit->inEffect = true;
							$system->criticals[] =  $crit;
							$fireOrder->pubnotes .= " DROPOUT! ";
						}
					}else if ($system instanceof Structure){
						if (WeaponEM::powerLoss($ship, 1) > 0){ //EM hardening: a 1-point power loss becomes none (tabletop)
							$reactor = $ship->getSystemByName("Reactor");
							$crit = new OutputReduced1(-1, $ship->id, $reactor->id, "OutputReduced1", $gamedata->turn);
							$crit->updated = true;
							$reactor->criticals[] =  $crit;
						}
					}else if ($system->powerReq > 0 || $system->canOffLine ){
						if (!WeaponEM::resistsShutdown($ship, $fireOrder)) $system->addCritical($ship->id, "ForcedOfflineOneTurn", $gamedata); //EM hardening: a d6 of 1 resists the shutdown (tabletop)
					} else { //force critical roll at +4
						$system->forceCriticalRoll = true;
						$system->critRollMod += 4;
					}
				}
		
			
		}		
	}

		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return 15;  //Standard
			    	break;
            	case 2:
            	   	return 0;   //Initiative
			    	break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 15;
								break;
						case 2:
								$this->minDamage = 0;
								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 15;
								break;
						case 2:
								$this->maxDamage = 0;
								break;
				}
				$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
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


    
    } //endof class MedGuidedMissileS

    class HvyGuidedMissileS extends Torpedo{
    
        public ?string $name = "HvyGuidedMissileS";
        public int|string|null $displayName = "Special Heavy Guided Missile";
        public ?string $iconPath = "NexusLargeEarlyRocket.png"; 		

        public int|float $range = 50;
        public array $loadingtimeArray = array(1=>3, 2=>3, 3=>3);
        
        public array $fireControlArray = array(1=>array(-4, 1, 3), 2=>array(-4, 1, 3), 3=>array(-4, 1, 3)); // fighters, <mediums, <capitals
        
        public string $animation = "torpedo";
        public array $animationColor = array(30, 170, 255);
		
        public array $priorityArray = array(1=>7, 2=>1, 3=>1); // Explosive, Initiative, EM

		public array $firingModes = array(1=>'Standard', 2=>'Disruption', 3=>'Electromagnetic'); //equals to available missiles; data is basic - if launcher is special, constructor will modify it
        public array $damageTypeArray = array(1=>"Standard", 2=>"Standard", 3=>"Standard"); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public array $weaponClassArray = array(1=>'Ballistic', 2=>'Electromagnetic', 3=>'Electromagnetic');

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Standard: 20 damage, no other effect.";
			$this->data["Special"] .= "<br>Disruption: -1d6 initiative and -1d6 sensors to target.";
			$this->data["Special"] .= "<br>Electromagnetic: effect depends on what is hit:";
			$this->data["Special"] .= "<br> - Structure: -2 power.";
			$this->data["Special"] .= "<br> - Powered system: shut down 2 turns.";
			$this->data["Special"] .= "<br> - Non-powered system: +6 critical roll.";
			$this->data["Special"] .= "<br> - Fighter: dropout (superheavy 33%).";
			$this->data["Special"] .= "<br>Does not affect units protected by Advanced Armor.";
		}
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 6;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);			
		switch($this->firingMode){
			case 1:
				break;
			case 2:
				if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect at all vs Advanced Armor

				$effectIni = Dice::d(6,1);//strength of effect: 1d6
				$effectSensors = Dice::d(6,1);//strength of effect: 1d6
				$effectIni5 = $effectIni * 5;
				$fireOrder->pubnotes .= "<br> Initiative reduced by $effectIni5, Sensors by $effectSensors.";

				if ($ship instanceof FighterFlight){  //place effect on first fighter, even if it's already destroyed!
					$firstFighter = $ship->getSampleFighter();
					if($firstFighter){
						for($i=1; $i<=$effectSensors;$i++){
							$crit = new tmpsensordown(-1, $ship->id, $firstFighter->id, 'tmpsensordown', $gamedata->turn); 
							$crit->updated = true;
								$firstFighter->criticals[] =  $crit;
						}
						for($i=1; $i<=$effectIni;$i++){
							$crit = new tmpinidown(-1, $ship->id, $firstFighter->id, 'tmpinidown', $gamedata->turn); 
							$crit->updated = true;
								$firstFighter->criticals[] =  $crit;
						}
					}
				}else{ //ship - place effcet on C&C!
					$CnC = $ship->getSystemByName("CnC");
					if($CnC){
						for($i=1; $i<=$effectSensors;$i++){
							$crit = new tmpsensordown(-1, $ship->id, $CnC->id, 'tmpsensordown', $gamedata->turn); 
							$crit->updated = true;
								$CnC->criticals[] =  $crit;
						}
						for($i=1; $i<=$effectIni;$i++){
							$crit = new tmpinidown(-1, $ship->id, $CnC->id, 'tmpinidown', $gamedata->turn); 
							$crit->updated = true;
								$CnC->criticals[] =  $crit;
						}
					}
				}
				break;
			case 3:
				$crit = null;
		
				if (!WeaponEM::isTargetEMResistant($ship,$system)){ //no effect at all vs Advanced Armor
					if ($system instanceof Fighter && !($ship->superheavy)){
						if (!WeaponEM::resistsDropout($ship, $fireOrder)){ //EM hardening: a d6 of 1-2 resists the dropout (tabletop)
							$crit = new DisengagedFighter(-1, $ship->id, $system->id, "DisengagedFighter", $gamedata->turn);
							$crit->updated = true;
							$crit->inEffect = true;
							$system->criticals[] =  $crit;
							$fireOrder->pubnotes .= " DROPOUT! ";
						}
					}else if ($system instanceof Fighter && ($ship->superheavy)){
						if (!WeaponEM::resistsDropout($ship, $fireOrder)){ //EM hardening: a d6 of 1-2 resists the dropout (tabletop)
	//						$roll = Dice::d(3);
	//						if ($roll < 2){
								$crit = new DisengagedFighter(-1, $ship->id, $system->id, "DisengagedFighter", $gamedata->turn);
								$crit->updated = true;
								$crit->inEffect = true;
								$system->criticals[] =  $crit;
								$fireOrder->pubnotes .= " DROPOUT! ";
	//						}
						}
					}else if ($system instanceof Structure){
						$reactor = $ship->getSystemByName("Reactor");
						$loss = 'OutputReduced' . WeaponEM::powerLoss($ship, 2); //EM hardening: one point less (tabletop)
						$crit = new $loss(-1, $ship->id, $reactor->id, $loss, $gamedata->turn); //built as the class it is saved as (was an OutputReduced1 saved as OutputReduced2)
						$crit->updated = true;
						$reactor->criticals[] =  $crit;
					}else if ($system->powerReq > 0 || $system->canOffLine ){
						if (!WeaponEM::resistsShutdown($ship, $fireOrder)){ //EM hardening: a d6 of 1 resists the shutdown (tabletop)
							$crit = new ForcedOfflineForTurns (-1, $ship->id, $system->id, "ForcedOfflineForTurns", $gamedata->turn, $gamedata->turn+2);
							$crit->updated = true;
							$system->criticals[] = $crit;
						}
					} else { //force critical roll at +6
						$system->forceCriticalRoll = true;
						$system->critRollMod += 6;
					}
				}
		
			
		}		
	}

		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return 20;  //Standard
			    	break;
            	case 2:
            	   	return 0;   //Initiative
			    	break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 20;
								break;
						case 2:
								$this->minDamage = 0;
								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 20;
								break;
						case 2:
								$this->maxDamage = 0;
								break;
				}
				$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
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
    
    } //endof class HvyGuidedMissileS






    class EMMissile extends Torpedo{

        public ?string $name = "EMMissile";
        public int|string|null $displayName = "EM Missile";
        public ?string $iconPath = "EWEMTorpedo.png";

		public array $animationArray = array(1=>'trail', 2=>'trail');
		public array $animationColorArray = array(1=>array(75, 230, 90), 2=>array(75,230, 90));
		public int $trailLength = 5;
		public int|float $animationWidth = 4;
		public int $projectilespeed = 18;
		public int|float $animationExplosionScale = 0.1;

        public int $priority = 10; //No damage, have it hit last
	
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 6;
            }
            if ( $powerReq == 0 ){
                $powerReq = 1;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public array $loadingtimeArray = array(1=>1, 2=>1, 3=>1);
		public array $rangeArray = array(1=>30, 2=>30, 3=>30);
		public array $distanceRangeArray = array(1=>60, 2=>60, 3=>60);
		public array $damageTypeArray = array(1=>'Standard', 2=>'Standard', 3=>'Standard');
		public array $fireControlArray = array(1=>array(3, 3, 3), 2=>array(3, 3, 3), 3=>array(3, 3, 3));
		public array $weaponClassArray = array(1=>'Electromagnetic', 2=>'Electromagnetic', 3=>'Electromagnetic');
		public array $firingModes = array(1=>'Sensor', 2=>'Initiative', 3=>'Power');
		
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Three modes of fire.";
			$this->data["Special"] .= "<br>Anti-sensor, Initiative reduction, and Power reduction.";
		}

/*		public function beforeDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder){
			$dmgToReturn = 0;

		switch($this->firingMode){
			case 1:
				return;
			break;
			case 2:
				return;
			break;
			case 3:

//				if ($system instanceof Structure){
//					$dmgToReturn = 0; //no Structure damage
					if (!WeaponEM::isTargetEMResistant($ship,$system)){ //advanced armor prevents non-damaging EM effects
						$reactor = $ship->getSystemByName("Reactor");
						$outputMod = 2;
						if($outputMod < 0){
							$crit = new OutputReduced(-1, $ship->id, $reactor->id, "OutputReduced", $gamedata->turn, $outputMod);
							$crit->updated = true;
							$reactor->criticals[] =  $crit;
						}
					}
//				}
			return $dmgToReturn;
			break;
		}
		}
*/

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);		

		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor


		switch($this->firingMode){
			case 1:

				$effectSensors = Dice::d(3,1);//strength of effect: 1d3
				$fireOrder->pubnotes .= "<br> Sensors reduced by $effectSensors.";
		
				if ($ship instanceof FighterFlight){  //place effect on first fighter, even if it's already destroyed!
					$firstFighter = $ship->getSampleFighter();
					if($firstFighter){
						for($i=1; $i<=$effectSensors;$i++){
							$crit = new tmpsensordown(-1, $ship->id, $firstFighter->id, 'tmpsensordown', $gamedata->turn); 
							$crit->updated = true;
								$firstFighter->criticals[] =  $crit;
						}
					}
				}else{ //ship - place effcet on C&C!
					$CnC = $ship->getSystemByName("CnC");
					if($CnC){
						for($i=1; $i<=$effectSensors;$i++){
							$crit = new tmpsensordown(-1, $ship->id, $CnC->id, 'tmpsensordown', $gamedata->turn); 
							$crit->updated = true;
								$CnC->criticals[] =  $crit;
						}
					}
				}
				break;
				
			case 2:

				$effectIni = Dice::d(6,1);//strength of effect: 1d6
				$effectIni5 = $effectIni * 5;
				$fireOrder->pubnotes .= "<br> Initiative reduced by $effectIni5.";
		
				if ($ship instanceof FighterFlight){  //place effect on first fighter, even if it's already destroyed!
					$firstFighter = $ship->getSampleFighter();
					if($firstFighter){
						for($i=1; $i<=$effectIni;$i++){
							$crit = new tmpinidown(-1, $ship->id, $firstFighter->id, 'tmpinidown', $gamedata->turn); 
							$crit->updated = true;
								$firstFighter->criticals[] =  $crit;
						}
					}
				}else{ //ship - place effcet on C&C!
					$CnC = $ship->getSystemByName("CnC");
					if($CnC){
						for($i=1; $i<=$effectIni;$i++){
							$crit = new tmpinidown(-1, $ship->id, $CnC->id, 'tmpinidown', $gamedata->turn); 
							$crit->updated = true;
								$CnC->criticals[] =  $crit;
						}
					}
				}
				break;
				
			case 3:

				if ($system instanceof Fighter && !($ship->superheavy)){
					if (!WeaponEM::resistsDropout($ship, $fireOrder)){ //EM hardening: a d6 of 1-2 resists the dropout (tabletop)
						$crit = new DisengagedFighter(-1, $ship->id, $system->id, "DisengagedFighter", $gamedata->turn);
						$crit->updated = true;
						$crit->inEffect = true;
						$system->criticals[] =  $crit;
						$fireOrder->pubnotes .= " DROPOUT! ";
					}
				}else {
					if (WeaponEM::powerLoss($ship, 1) > 0){ //EM hardening: a 1-point power loss becomes none (tabletop)
						$reactor = $ship->getSystemByName("Reactor");
						$crit = new OutputReduced1(-1, $ship->id, $reactor->id, "OutputReduced1", $gamedata->turn);
						$crit->updated = true;
						$reactor->criticals[] =  $crit;
					}
				}
				
				break;
		}
	} //endof function onDamagedSystem





        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0;      }
    
    }//endof class EMMissile




?>
