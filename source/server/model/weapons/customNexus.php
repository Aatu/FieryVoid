<?php declare(strict_types=1);
/*file for Nexus universe weapons*/


//BALLISTIC and TORPEDO WEAPONS

    class NexusRAMLauncher extends Torpedo{
        public ?string $name = "NexusRAMLauncher";
        public int|string|null $displayName = "RAM Launcher";
        public ?string $iconPath = "NexusRAMLauncher.png";
        public int|float $range = 50;  
        public int|float|null $loadingtime = 2;
		public bool $specialRangeCalculation = true; //to inform front end that it should use weapon-specific range penalty calculation - such a method should be present in .js!
        
        public string $weaponClass = "Ballistic"; 
        public string $damageType = "Standard"; 
        
        public array $fireControl = array(-4, 1, 3); // fighters, <mediums, <capitals 
		public int|float $rangePenalty = 1; //-1 / hex - BUT ONLY AFTER 20 HEXES
        
        public string $animation = "torpedo";
        public array $animationColor = array(255, 215, 0);
        public int $priority = 6; //heavy Standard
        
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
            	
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		$this->data["Special"] .= "This weapon suffers range penalty (like direct fire weapons do), but only after first 20 hexes of distance.";
	}
        
	    //override standard to skip first 10 hexes when calculating range penalty
		public function calculateRangePenalty(int|float $distance): int|float{
			$rangePenalty = 0;//base penalty
			$rangePenalty += $this->rangePenalty * max(0,$distance-20); //everything above 20 hexes receives range penalty
			return $rangePenalty;
		}
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+5;    }
        public function setMinDamage(): void{     $this->minDamage = 7;      }
        public function setMaxDamage(): void{     $this->maxDamage = 25;      }
    
    }//endof class NexusRAMLauncher


class NexusKineticBoxLauncher extends Weapon{
        public ?string $name = "nexusKineticBoxLauncher";
        public int|string|null $displayName = "Kinetic Box Launcher";
		    public ?string $iconPath = "NexusKineticBoxLauncher.png";
        public string $animation = "trail";
        public array $trailColor = array(141, 240, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = false; //missile
        public bool $ballistic = true; //missile
        public int|float $range = 15;
        public int $distanceRange = 30;
        public int $ammunition = 4; //limited number of shots
	    
        
        public int|float|null $loadingtime = 2; // 1/2 turns
        public int|float $rangePenalty = 0;
        public array $fireControl = array(0, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public bool $noOverkill = true; //Matter weapon
	public int $priority = 9; //Matter weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 0;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
        
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Ignores armor, no overkill (Ballistic+Matter weapon).";
            $this->data["Special"] .= "<br>Does not benefit from Offensive EW.";
            $this->data["Ammunition"] = $this->ammunition;
        }
        
        public function getDamage(?FireOrder $fireOrder): int{
            $dmg = 8;
            return $dmg;
       }
        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 8;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8;      }
}//endof NexusKineticBoxLauncher



class NexusRangedKineticBoxLauncher extends Weapon{
        public ?string $name = "NexusRangedKineticBoxLauncher";
        public int|string|null $displayName = "Ranged Kinetic Box Launcher";
		    public ?string $iconPath = "NexusKineticBoxLauncher.png";
        public string $animation = "trail";
        public array $trailColor = array(141, 240, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = false; //missile
        public bool $ballistic = true; //missile
        public int|float $range = 45;
        public int $distanceRange = 60;
        public int $ammunition = 10; //limited number of shots
        
        public int|float|null $loadingtime = 2; // 1/2 turns
        public int|float $rangePenalty = 0;
        public array $fireControl = array(0, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public bool $noOverkill = true; //Matter weapon
	public int $priority = 9; //Matter weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 0;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
        
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Ignores armor, no overkill (Ballistic+Matter weapon).";
            $this->data["Special"] .= "<br>Does not benefit from Offensive EW.";
            $this->data["Ammunition"] = $this->ammunition;
        }
        
        public function getDamage(?FireOrder $fireOrder): int{
            $dmg = 8;
            return $dmg;
       }
        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 8;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8;      }
}//endof NexusRangedKineticBoxLauncher



class NexusAdvKineticBoxLauncher extends Weapon{
        public ?string $name = "NexusAdvKineticBoxLauncher";
        public int|string|null $displayName = "Advanced Kinetic Box Launcher";
		    public ?string $iconPath = "NexusAdvKineticBoxLauncher.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = false; //missile
        public bool $ballistic = true; //missile
        public int|float $range = 15;
        public int $distanceRange = 30;
        public int $ammunition = 5; //limited number of shots
	    
        
        public int|float|null $loadingtime = 2; // 1/2 turns
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 2, 3); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public bool $noOverkill = true; //Matter weapon
	public int $priority = 9; //Matter weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 0;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
        
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Ignores armor, no overkill (Ballistic+Matter weapon).";
            $this->data["Special"] .= "<br>Does not benefit from Offensive EW.";
            $this->data["Ammunition"] = $this->ammunition;
        }
        
        public function getDamage(?FireOrder $fireOrder): int{
            $dmg = 10;
            return $dmg;
       }
        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 8;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8;      }
}//endof NexusAdvKineticBoxLauncher



class NexusAntifighterLauncher extends Weapon{
        public ?string $name = "NexusAntifighterLauncher";
        public int|string|null $displayName = "Anti-fighter Launcher";
	    public ?string $iconPath = "NexusDefenderMissile.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //missile
        public bool $ballistic = true; //missile
        public int|float $range = 8;
        public int $distanceRange = 24;
        public int $ammunition = 8; //limited number of shots
        
        public int|float|null $loadingtime = 1; 
        public int|float $rangePenalty = 0;
        public array $fireControl = array(4, null, null); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
		public int $priority = 4; //Matter weapon
	    
		public $firingMode = 'Ballistic'; //firing mode - just a name essentially
		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 0;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Benefits from offensive EW.";
            $this->data["Ammunition"] = $this->ammunition;
        }
        
        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }

        public function getDamage(?FireOrder $fireOrder): int{
			return 8;
        }
    
        public function setMinDamage(): void{     $this->minDamage = 9;      }
        public function setMaxDamage(): void{     $this->maxDamage = 9;      }
		
}//endof NexusAntifighterLauncher




class NexusLaserMissile extends Laser{
        public ?string $name = "NexusLaserMissile";
        public int|string|null $displayName = "Laser Missile";
		    public ?string $iconPath = "NexusLaserMissile2.png";
        public array $animationArray = array(1=>'laser', 2=>'laser');
        public array $trailColor = array(141, 240, 255);
        public array $animationColorArray = array(1=>array(220, 60, 120), array(220, 60, 120));
//        public $animationExplosionScale = 0.5;
        public int $projectilespeed = 10;
//        public $animationWidth = 5;
        public int $trailLength = 100;    
        public array $uninterceptableArray = array(1=>false, 2=>false); 
		
		public bool $doInterceptDegradation = true; //Will be intercepted with normal degradation even though a ballistic
        public bool $useOEW = false; //missile
        public bool $ballistic = true; //missile
        public array $rangeArray = array(1=>20, 2=>10);
        public array $distanceRangeArray = array(1=>30, 2=>15);
        public int $ammunition = 20; //limited number of shots
	    
        public array $loadingtimeArray = array(1=>2, 2=>2); // 1/2 turns
        public array $rangePenaltyArray = array(1=>0, 2=>0);
        public array $fireControlArray = array(1=>array(null, 2, 2), 2=>array(null, 2, 2)); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
        public int $raking = 8;
		public array $priorityArray = array(1=>8, 2=>8); 
	    
		public array $firingModes = array(1=>'Long-range', 2=>'Short-range'); //firing mode - just a name essentially
		public array $damageTypeArray = array(1=>'Raking', 2=>'Raking'); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
//    	public $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Bomb-pumped laser. Ballistic weapon that scores raking (8) damage.";
            $this->data["Special"] .= "<br>Long-range: 20 hex launch and 30 hex max range, 2d10+2 damage.";
            $this->data["Special"] .= "<br>Short-range: 10 hex launch and 15 hex max range, 3d10+4 damage.";
            $this->data["Special"] .= "<br>Due to standoff nature, intercepted as a normal weapon and not a ballistic weapon.";
            $this->data["Ammunition"] = $this->ammunition;
        }
        
        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 2)+3; //Light Chemical Laser
				break;
			case 2:
				return Dice::d(10, 3)+4; //Medium Chemical Laser
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 5; //Light Chemical Laser
				break;
			case 2:
				$this->minDamage = 7; //Medium Chemical Laser
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 23; //Light Chemical Laser
				break;
			case 2:
				$this->maxDamage = 34; //Medium Chemical Laser
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
    
//        public function getDamage($fireOrder){ return Dice::d(10, 2)+2;   }
//        public function setMinDamage(){     $this->minDamage = 5;      }
//        public function setMaxDamage(){     $this->maxDamage = 23;      }
		
}//endof NexusLaserMissile


class NexusHeavyLaserMissile extends Laser{
        public ?string $name = "NexusHeavyLaserMissile";
        public int|string|null $displayName = "Heavy Laser Missile";
		    public ?string $iconPath = "NexusHeavyLaserMissile2.png";
        public array $animationArray = array(1=>'laser', 2=>'laser');
        public array $trailColor = array(141, 240, 255);
        public array $animationColorArray = array(1=>array(220, 60, 120), array(220, 60, 120));
//        public $animationExplosionScale = 0.5;
        public int $projectilespeed = 10;
//        public $animationWidth = 5;
        public int $trailLength = 100;    
        public array $uninterceptableArray = array(1=>false, 2=>false); 
		
		public bool $doInterceptDegradation = true; //Will be intercepted with normal degradation even though a ballistic
        public bool $useOEW = false; //missile
        public bool $ballistic = true; //missile
        public array $rangeArray = array(1=>50, 2=>20);
        public array $distanceRangeArray = array(1=>60, 2=>30);
        public int $ammunition = 30; //limited number of shots
	    
        public array $loadingtimeArray = array(1=>2, 2=>2); // 1/2 turns
        public array $rangePenaltyArray = array(1=>0, 2=>0);
        public array $fireControlArray = array(1=>array(null, 2, 2), 2=>array(null, 2, 2)); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
        public int $raking = 8;
		public array $priorityArray = array(1=>8, 2=>8); 
	    
		public array $firingModes = array(1=>'Long-range', 2=>'Short-range'); //firing mode - just a name essentially
		public array $damageTypeArray = array(1=>'Raking', 2=>'Raking'); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
//    	public $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Bomb-pumped laser. Ballistic weapon that scores raking (8) damage.";
            $this->data["Special"] .= "<br>Long-range: 50 hex launch and 60 hex max range, 2d10+2 damage.";
            $this->data["Special"] .= "<br>Short-range: 20 hex launch and 30 hex max range, 3d10+4 damage.";
            $this->data["Special"] .= "<br>Due to standoff nature, intercepted as a normal weapon and not a ballistic weapon.";
            $this->data["Ammunition"] = $this->ammunition;
        }
        
        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 2)+3; //Light Chemical Laser
				break;
			case 2:
				return Dice::d(10, 3)+4; //Medium Chemical Laser
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 5; //Light Chemical Laser
				break;
			case 2:
				$this->minDamage = 7; //Medium Chemical Laser
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 23; //Light Chemical Laser
				break;
			case 2:
				$this->maxDamage = 34; //Medium Chemical Laser
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
    
		
}//endof NexusHeavyLaserMissile



class NexusLargeRocket extends Weapon{
        public ?string $name = "NexusLargeRocket";
        public int|string|null $displayName = "Large Rocket Launcher";
		    public ?string $iconPath = "NexusLargeRocket.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 20;
        public int $distanceRange = 30;
        public int $ammunition = 10; //limited number of shots
        
        public int|float|null $loadingtime = 3; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(-2, 1, 3); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 6; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 9;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(10, 2)+10;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 12;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30;      }
}//endof NexusLargeRocket


class NexusStandardRocket extends Weapon{
        public ?string $name = "NexusStandardRocket";
        public int|string|null $displayName = "Standard Rocket Launcher";
		    public ?string $iconPath = "NexusStandardRocket.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 15;
        public int $distanceRange = 25;
        public int $ammunition = 15; //limited number of shots
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(-1, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 6; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(10, 1)+6;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 7;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16;      }
}//endof NexusLargeRocket


class NexusMiniRocket extends Weapon{
        public ?string $name = "NexusMiniRocket";
        public int|string|null $displayName = "Mini Rocket Launcher";
		    public ?string $iconPath = "NexusMiniRocket.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 10;
        public int $distanceRange = 20;
        public int $ammunition = 15; //limited number of shots
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(0, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 6; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(6, 1)+5;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 6;      }
        public function setMaxDamage(): void{     $this->maxDamage = 11;      }
}//endof NexusMiniRocket


class NexusPlasmaBombRack extends Plasma{
        public ?string $name = "NexusPlasmaBombRack";
        public int|string|null $displayName = "Plasma Bomb Rack";
		    public ?string $iconPath = "NexusPlasmaBomb.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $ballistic = true; //missile
        public int|float $range = 15;
        public int $distanceRange = 25;
        public int $ammunition = 8; //limited number of shots
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(null, 2, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 6; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Plasma"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Plasma"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function getDamage(?FireOrder $fireOrder): int{ 
			return 12;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 12;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12;      }
}//endof NexusPlasmaBombRack



class NexusFighterTorpedoLauncher extends FighterMissileRack
{
    public ?string $name = "NexusFighterTorpedoLauncher";
    public int|string|null $displayName = "Fighter Torpedo Launcher";
    public int|float|null $loadingtime = 1;
    public ?string $iconPath = "fighterTorpedo.png";
    public int|float $rangeMod = 0;
    public $firingMode = 1;
    public int|float|array $maxAmount = 0;
    protected int $distanceRangeMod = 0;
	public string $weaponClass = "Plasma";
    public int $priority = 4; //priority: typical fighter weapon (correct for Light Ballistic Torpedo's 2d6)

    public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 
    
    public array $firingModes = array(
        1 => "LPT"
    );
    
    function __construct(int $maxAmount, int $startArc, int $endArc){
        parent::__construct($maxAmount, $startArc, $endArc);
        
        $LPBomb = new NexusLtPlasmaTorpedo($startArc, $endArc, $this->fireControl);
        
        $this->missileArray = array(
            1 => $LPBomb
        );
        
        $this->maxAmount = $maxAmount;
    }
    
}


class NexusLtPlasmaTorpedo extends MissileFB
{
    public ?string $name = "NexusLtPlasmaTorpedo";
    public string $missileClass = "LPT";
    public int|string|null $displayName = "Light Plasma Torpedo";
    public int|float $cost = 8;
    //public $surCharge = 0;
	public int $warheadDamage = 10;
    public $amount = 0;
    public int|float $range = 15;
    public int $distanceRange = 15;
    public int|float $hitChanceMod = 0;
    public int $priority = 4;
	public string $damageType = "Standard";
	public string $weaponClass = "Plasma";
	
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Plasma. Ignores half of armor.";
		}
    
    function __construct(int|float $startArc, int|float $endArc, ?array $fireControl=null){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
    public function setMinDamage(): void{     $this->minDamage = 10;      }
    public function setMaxDamage(): void{     $this->maxDamage = 10;      }        
} // end EWLightPlasmaMine




class NexusDartInterceptor extends Weapon{
        public ?string $name = "NexusDartInterceptor";
        public int|string|null $displayName = "Dart Interceptor";
		    public ?string $iconPath = "NexusDartInterceptor.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    
//		public $guns = 2;

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 8;
        public int $distanceRange = 24;
        public int $ammunition = 20; //limited number of shots
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(3, null, null); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int{ 
			return 8;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 8;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8;      }
		
}//endof NexusDartInterceptor


class NexusStableDart extends Weapon{
        public ?string $name = "NexusStableDart";
        public int|string|null $displayName = "Dart Interceptor";
		    public ?string $iconPath = "NexusDartInterceptor.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    
//		public $guns = 2;

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 24;
        public int $distanceRange = 24;
        public int $ammunition = 20; //limited number of shots
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(3, null, null); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int{ 
			return 8;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 8;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8;      }
		
}//endof NexusDartInterceptor

class NexusStreakInterceptor extends Weapon{
        public ?string $name = "NexusStreakInterceptor";
        public int|string|null $displayName = "Streak Interceptor";
		    public ?string $iconPath = "NexusStreakInterceptor.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    
//		public $guns = 2;

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 10;
        public int $distanceRange = 30;
        public int $ammunition = 20; //limited number of shots
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(4, null, null); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int{ 
			return 10;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
        public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 10;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10;      }
		
}//endof NexusStreakInterceptor


class NexusStableStreak extends Weapon{
        public ?string $name = "NexusStableStreak";
        public int|string|null $displayName = "Streak Interceptor";
		    public ?string $iconPath = "NexusStreakInterceptor.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    
//		public $guns = 2;

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 30;
        public int $distanceRange = 30;
        public int $ammunition = 20; //limited number of shots
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(4, null, null); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int{ 
			return 10;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
        public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function setMinDamage(): void{     $this->minDamage = 10;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10;      }
		
}//endof NexusStreakInterceptor



class NexusSmallEarlyRocket extends Weapon{
        public ?string $name = "NexusSmallEarlyRocket";
        public int|string|null $displayName = "Small Early Rocket";
		    public ?string $iconPath = "NexusSmallEarlyRocket.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 10;
        public int $distanceRange = 20;
        public int $ammunition = 15; //limited number of shots
        
        public int|float|null $loadingtime = 1; 
        public int|float $rangePenalty = 1;
        public array $fireControl = array(null, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = "This has a -1 per 2 hex range penalty.";
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(6, 1)+3;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }

        public function setMinDamage(): void{     $this->minDamage = 4;      }
        public function setMaxDamage(): void{     $this->maxDamage = 9;      }
		
}//endof NexusSmallEarlyRocket



class NexusEarlyRocket extends Weapon{
        public ?string $name = "NexusEarlyRocket";
        public int|string|null $displayName = "Early Rocket";
		    public ?string $iconPath = "NexusEarlyRocket.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 15;
        public int $distanceRange = 25;
        public int $ammunition = 10; //limited number of shots
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(null, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = "This has a -1 per 2 hex range penalty.";
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(10, 1)+5;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }

        public function setMinDamage(): void{     $this->minDamage = 6;      }
        public function setMaxDamage(): void{     $this->maxDamage = 15;      }
		
}//endof NexusEarlyRocket


class NexusLargeEarlyRocket extends Weapon{
        public ?string $name = "NexusLargeEarlyRocket";
        public int|string|null $displayName = "Large Early Rocket";
		    public ?string $iconPath = "NexusLargeEarlyRocket.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 20;
        public int $distanceRange = 35;
        public int $ammunition = 8; //limited number of shots
        
        public int|float|null $loadingtime = 3; // 1 turn
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(null, 1, 3); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 7; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 9;
            if ( $powerReq == 0 ) $powerReq = 9;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
			$this->data["Special"] = "This has a -1 per 2 hex range penalty.";
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(10, 2)+6;   
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }

        public function setMinDamage(): void{     $this->minDamage = 8;      }
        public function setMaxDamage(): void{     $this->maxDamage = 26;      }
		
}//endof NexusLargeEarlyRocket





class NexusPlasmaCharge extends Weapon {
        public ?string $name = "NexusPlasmaCharge";
        public int|string|null $displayName = "Plasma Charge";
        public ?string $iconPath = "NexusPlasmaCharge.png";         

        public string $animation = "torpedo";
        public array $animationColor = array(49, 55, 253);
//        public $animation = "bolt";
//        public $animationColor = array(99, 255, 00);

        public int|bool $boostable = true;
        public $boostEfficiency = 4;
        public ?int $maxBoostLevel = 2;
        public int|float|null $loadingtime = 1;
//        public $curDamage = 9;
        public int $priority = 2;
		
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(null, 3, 4); // fighters, <mediums, <capitals 
    	public int|float $rangeDamagePenalty = 0.33;
//        public $intercept = 1;
        
		public string $damageType = 'Flash'; 
    	public string $weaponClass = "Plasma";
	    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 7;
            }
            if ( $powerReq == 0 ){
                $powerReq = 4;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }


        public function setSystemDataWindow(int|float|null $turn): void{
            $boost = $this->getExtraDicebyBoostlevel($turn);            
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            } 
		$this->data["Special"] .= "<br>-1 damage per 3 hexes.";
            $this->data["Special"] .= '<br>Can be boosted for increased dmg output (+2d10 per 4 power added, up to 2 times).';
            $this->data["Boostlevel"] = $boost;
        }





//        public function setSystemDataWindow($turn){
//	    $this->data["Special"] = "Standard power: 9 damage, intercept -5,  no cooldown";
//	    $this->data["Special"] .= "<br>Double power: 12 damage, intercept -10, cooldown 1 turns";
//	    $this->data["Special"] .= "<br>Triple power: 15 damage, intercept -15, cooldown 2 turns and forced critical";
        
//            switch($this->getBoostLevel($turn)){
//                case 0:
//                    $this->data["Damage"] = '9';
//                    break;
//                case 1:
//                    $this->data["Damage"] = '12';
//                    break;
//                case 2:
//                    $this->data["Damage"] = '15';
//                    break;
//                default:
//                    $this->data["Damage"] = '9';
//                    break;
//            }            
            
//            $this->curDamage = $this->getCurDamage($turn);
            
//            parent::setSystemDataWindow($turn);
//        }




        private function getExtraDicebyBoostlevel(int|float|string|null $turn): int{
            $add = 0;
            switch($this->getBoostLevel($turn)){
                case 1:
                    $add = 2;
                    break;
                case 2:
                    $add = 4;
                    break;
                default:
                    break;
            }
            return $add;
        }


         private function getBoostLevel(int|float|null $turn): int|float{
            $boostLevel = 0;
            foreach ($this->power as $i){
                if ($i->turn != $turn){
                   continue;
                }
                if ($i->type == 2){
                    $boostLevel += $i->amount;
                }
            }
            return $boostLevel;
        }

        
//        private function getCurDamage($turn){
//            $dam = 9;
            
//            switch($this->getBoostLevel($turn)){
//                case 1:
//                    $dam = 12;
//                    break;
//                case 2:
//                    $dam = 15;
//                    break;
//                default:
//                    break;
//            }            
            
//            return $dam;
//        }

///        public function getInterceptRating($turn){
///            return 1 + $this->getBoostLevel($turn);            
///        }
        
        public function getNormalLoad(): int|float{
            return $this->loadingtime + $this->maxBoostLevel;
        }
        
        public function getLoadingTime(): int|float|null{
			return $this->loadingtime;
        }

        public function getTurnsloaded(){
			return $this->turnsloaded;
        }        

	protected function applyCooldown(TacGamedata $gamedata): void{
		$currBoostlevel = $this->getBoostLevel($gamedata->turn);
		
		if($currBoostlevel > 0){
			$cooldownLength = $currBoostlevel ;
			$finalTurn = $gamedata->turn + $cooldownLength;
			$crit = new ForcedOfflineForTurns(-1, $this->unit->id, $this->id, "ForcedOfflineForTurns", $gamedata->turn, $finalTurn);
			$crit->updated = true;
			$this->criticals[] =  $crit;
		}
	}	
	    
        public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
		$currBoostlevel = $this->getBoostLevel($gamedata->turn);
            $this->setTimes();
                        
            parent::fire($gamedata, $fireOrder);
		
//            // If fully boosted: test for possible crit.
//            if($currBoostlevel === $this->maxBoostLevel){
//            	$this->forceCriticalRoll = true;
//            }
		
		$this->applyCooldown($gamedata);
        }
	    
	    /* applying cooldown when firing defensively, too
	    */
//	    public function fireDefensively($gamedata, $interceptedWeapon)
//	    {
//		if ($this->firedDefensivelyAlready==0){ //in case of multiple interceptions during one turn - suffer backlash only once
//			$this->applyCooldown($gamedata);	
//		}
//		parent::fireDefensively($gamedata, $interceptedWeapon);
//	    }

        public function setTimes(): void{		
                $this->loadingtime = 1;
                $this->turnsloaded = 1;
                $this->normalload = 1;
        }
        
//        public function getDamage($fireOrder){        return $this->getCurDamage($fireOrder->turn);   }
//        public function setMinDamage(){  $this->minDamage = $this->curDamage ;      }
//        public function setMaxDamage(){  $this->maxDamage = $this->curDamage ;      }


        public function getDamage(?FireOrder $fireOrder): int|float{
            $add = $this->getExtraDicebyBoostlevel($fireOrder->turn);
            $dmg = Dice::d(10, (1 + $add)) + 10;
            return $dmg;
        }

        public function getAvgDamage(): int|float{
            $this->setMinDamage();
            $this->setMaxDamage();

            $min = $this->minDamage;
            $max = $this->maxDamage;
            $avg = round(($min+$max)/2);
            return $avg;
        }

        public function setMinDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
			$add = $this->getExtraDicebyBoostlevel($turn);
            $this->minDamage = 1 + ($add * 1) + 10;
        }   

        public function setMaxDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
			$add = $this->getExtraDicebyBoostlevel($turn);
            $this->maxDamage = 10 + ($add * 10) + 10;
        }  

		
    } //endof NexusPlasmaCharge


class NexusPlasmaChargeThrust extends Weapon {
        public ?string $name = "NexusPlasmaChargeThrust";
        public int|string|null $displayName = "Plasma Charge";
        public ?string $iconPath = "NexusPlasmaCharge.png";         

        public string $animation = "torpedo";
        public array $animationColor = array(49, 55, 253);
//        public $animation = "bolt";
//        public $animationColor = array(99, 255, 00);

        public int|bool $boostable = true;
        public $boostEfficiency = 0;//Weapon is boosted by Thrust, not power.  Handled in Front-End in getRemainingEngineThrust
        public ?int $maxBoostLevel = 2;
        public int|float|null $loadingtime = 1;
//        public $curDamage = 9;
        public int $priority = 2;
		
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(null, 3, 4); // fighters, <mediums, <capitals 
    	public int|float $rangeDamagePenalty = 0.33;
//        public $intercept = 1;
        
		public string $damageType = 'Flash'; 
    	public string $weaponClass = "Plasma";
    	
    	protected bool $thrustBoosted = true;//Variable FRont End looks for to use thrust as boost. 
	    
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 7;
            }
            if ( $powerReq == 0 ){
                $powerReq = 4;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }


        public function setSystemDataWindow(int|float|null $turn): void{
            $boost = $this->getExtraDicebyBoostlevel($turn);            
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            } 
		$this->data["Special"] .= "<br>-1 damage per 3 hexes.";
            $this->data["Special"] .= '<br>Can be boosted with Engine thrust for increased dmg output (+2d10 per point of thrust added, up to 2 times).';
            $this->data["Boostlevel"] = $boost;
        }


        private function getExtraDicebyBoostlevel($turn): int{
            $add = 0;
            switch($this->getBoostLevel($turn)){
                case 1:
                    $add = 2;
                    break;
                case 2:
                    $add = 4;
                    break;
                default:
                    break;
            }
            return $add;
        }


         private function getBoostLevel($turn){
            $boostLevel = 0;
            foreach ($this->power as $i){
                if ($i->turn != $turn){
                   continue;
                }
                if ($i->type == 2){
                    $boostLevel += $i->amount;
                }
            }
            return $boostLevel;
        }
        
        public function getNormalLoad(): int|float{
            return $this->loadingtime + $this->maxBoostLevel;
        }
        
        public function getLoadingTime(): int|float|null{
			return $this->loadingtime;
        }

        public function getTurnsloaded(){
			return $this->turnsloaded;
        }        

	protected function applyCooldown(TacGamedata $gamedata): void{
		$currBoostlevel = $this->getBoostLevel($gamedata->turn);
		
		if($currBoostlevel > 0){
			$cooldownLength = $currBoostlevel ;
			$finalTurn = $gamedata->turn + $cooldownLength;
			$crit = new ForcedOfflineForTurns(-1, $this->unit->id, $this->id, "ForcedOfflineForTurns", $gamedata->turn, $finalTurn);
			$crit->updated = true;
			$this->criticals[] =  $crit;
		}
	}	
	    
        public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
		$currBoostlevel = $this->getBoostLevel($gamedata->turn);
            $this->setTimes();
                        
            parent::fire($gamedata, $fireOrder);
		
		
		$this->applyCooldown($gamedata);
        }


        public function setTimes(): void{		
                $this->loadingtime = 1;
                $this->turnsloaded = 1;
                $this->normalload = 1;
        }

        public function getDamage(?FireOrder $fireOrder): int|float{
            $add = $this->getExtraDicebyBoostlevel($fireOrder->turn);
            $dmg = Dice::d(10, (1 + $add)) + 10;
            return $dmg;
        }

        public function getAvgDamage(): int|float{
            $this->setMinDamage();
            $this->setMaxDamage();

            $min = $this->minDamage;
            $max = $this->maxDamage;
            $avg = round(($min+$max)/2);
            return $avg;
        }

        public function setMinDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
			$add = $this->getExtraDicebyBoostlevel($turn);
            $this->minDamage = 1 + ($add * 1) + 10;
        }   

        public function setMaxDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
			$add = $this->getExtraDicebyBoostlevel($turn);
            $this->maxDamage = 10 + ($add * 10) + 10;
        }  


	public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->thrustBoosted = $this->thrustBoosted;													
			return $strippedSystem;
		}
		
    } //endof NexusPlasmaChargeThrust




class NexusHeavyPlasmaCharge extends Torpedo{
        public ?string $name = "NexusHeavyPlasmaCharge";
        public int|string|null $displayName = "Heavy Plasma Charge";
		public ?string $iconPath = "NexusHeavyPlasmaCharge.png";
        public int|float|null $loadingtime = 2; // 2 turn
	public bool $specialRangeCalculation = true; //to inform front end that it should use weapon-specific range penalty calculation - such a method should be present in .js!

    	public string $weaponClass = "Plasma"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
//		public $firingMode = 'Ballistic'; //firing mode - just a name essentially
		public string $damageType = "Plasma"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!

        public array $fireControl = array(-4, 2, 3); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
		public int|float $rangePenalty = 1; // -1/hex - BUT ONLY AFTER 12 HEXES

        public string $animation = "trail";
        public array $trailColor = array(40, 199, 251);
        public array $animationColor = array(52, 249, 11);
		public int|float $animationWidth = 0.5;
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int $trailLength = 12;    
        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 0; //unlimited range, but suffers range penalty

		public $rangeDamagePenaltyHPCharge = 1;  // -1/hex, but only after 10 hexes!
	    
	public int $priority = 6; //Standard weapon
	    
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		$this->data["Special"] .= "Launch and distance range is unlimited.";
		$this->data["Special"] .= "<br>Plasma weapon. Armor treated as half.";
		$this->data["Special"] .= "<br>Loses -1 damage per hex after the first 10 hexes.";
		$this->data["Special"] .= "<br>This weapon suffers range penalty (like direct fire weapons do), but only after first 12 hexes of distance.";
	}	 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 9;
            if ( $powerReq == 0 ) $powerReq = 5;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

// Variable damage reduction with range from the Descari Plasma Bolter

	//skip first 10 hexes when calculating the damage modifier
	protected function getDamageMod($damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata)
	{
		parent::getDamageMod($damage, $shooter, $target, $pos, $gamedata);
					if ($pos != null) {
					$sourcePos = $pos;
					} 
					else {
					$sourcePos = $shooter->getHexPos();
					}
			$dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);				
			if ($dis <= 10) {
				$damage -= 0;
				}
			else {
				$damage -= round(($dis - 10) * $this->rangeDamagePenaltyHPCharge * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		

// Variable range penalty from the Gaim Packet Torpedo

	    //override standard to skip first 12 hexes when calculating range penalty
	    /*public function calculateRangePenalty(OffsetCoordinate $pos, BaseShip $target)
	    {
			$targetPos = $target->getHexPos();
			$dis = mathlib::getDistanceHex($pos, $targetPos);
			$dis = max(0,$dis-12);//first 12 hexes are "free"

			$rangePenalty = ($this->rangePenalty * $dis);
			$notes = "shooter: " . $pos->q . "," . $pos->r . " target: " . $targetPos->q . "," . $targetPos->r . " dis: $dis, rangePenalty: $rangePenalty";
			return Array("rp" => $rangePenalty, "notes" => $notes);
	    }*/
		public function calculateRangePenalty(int|float $distance): int|float{
			$rangePenalty = 0;//base penalty
			$rangePenalty += $this->rangePenalty * max(0,$distance-12); //everything above X hexes receives range penalty
			return $rangePenalty;
		}

        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
			return Dice::d(10, 1)+10;   
			//return 10; To test damage and range penalty effects
		return null; }

        public function setMinDamage(): void{     $this->minDamage = 11 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 ;      }
		
		
}//endof NexusHeavyPlasmaCharge




class NexusBoltTorpedo extends Weapon{
        public ?string $name = "NexusBoltTorpedo";
        public int|string|null $displayName = "Bolt Torpedo";
		    public ?string $iconPath = "NexusBoltTorpedo.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 20;
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(-1, 2, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int{ 
			return 10;   
		}

        public function setMinDamage(): void{     $this->minDamage = 10;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10;      }
		
}//endof NexusBoltTorpedo



class NexusRangedBoltTorpedo extends Weapon{
        public ?string $name = "NexusRangedBoltTorpedo";
        public int|string|null $displayName = "Ranged Bolt Torpedo";
		    public ?string $iconPath = "NexusBoltTorpedo.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 40;
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(-1, 2, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 5; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = '<br>Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int{ 
			return 12;   
		}

        public function setMinDamage(): void{     $this->minDamage = 12;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12;      }
		
}//endof NexusRangedBoltTorpedo




/*Chaff Launcher
intercepts all weapon fire (directed at self) from HEX (including uninterceptable weapons).
Done as: kind of offensive mode - player needs to pick hex to fire at. Animated as kind of EMine. 
All appropriate fire orders will get an interception set up before other intercepts are declared.
If weapon is left to its own devices it will simply provide a single interception
Can also target the hex a ballistic weapon was LAUNCHED from - interception is then applied to
ballistic fire launched from that hex at the Chaff-launching ship, even if the launcher has since moved.
*/
class NexusChaffLauncher extends Weapon{
        public ?string $name = "NexusChaffLauncher";
        public int|string|null $displayName = "Chaff Launcher";
		public ?string $iconPath = "NexusChaffLauncher.png";
	
    public string $animation = "ball";
    public array $animationColor = array(75, 250, 90);    	
    public int|float $animationExplosionScale = 0.5;
	public bool $noProjectile = true; //Marker for front end to make projectile invisible for weapons that shouldn't have one.  

        public bool $ballistic = false;
        public bool $hextarget = true; //can now target an empty hex (ballistic launch point) - ship targets are still accepted and converted below, as Plasma Web does
        public bool $hidetarget = false;
        public int $priority = 1; //to show effect quickly
        public bool $uninterceptable = true; //just so nothing tries to actually intercept this weapon
        public bool $doNotIntercept = true; //do not intercept this weapon, period
		public bool $canInterceptUninterceptable = true; //able to intercept shots that are normally uninterceptable, eg. Lasers
	protected bool $autoHit = true; //To show 100% hit chance in front end.        
	public bool $useOEW = false; //not important, really	    
        
        public int|float|null $loadingtime = 1; // 1 / turn
		public int|float $range = 100; //let's put maximum range here, but generous one
        public int|float $rangePenalty = 0;
        public array $fireControl = array(100, 100, 100); // fighters, <mediums, <capitals; just so the weapon is targetable
		public int|float $intercept = 2; //intercept rating -2	    
	    
	public $firingMode = 'Chaff Launcher'; //firing mode - just a name essentially
	public array $firingModes = array(
			1 => "Chaff Launcher",
	);
		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Particle"; //not important really
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Fired at hex. Will apply interception to all fire from target hex to chaff-protected ship.";
            $this->data["Special"] .= "<br>For Ballistic weapons, target hex from where shot was launched.";
            $this->data["Special"] .= "<br>Will affect uninterceptable weapons.";
            $this->data["Special"] .= "<br>Does not affect units with Advanced Sensors.";
			$this->data["Special"] .= '<br>Not cumulative: several Chaff Launchers on one hex apply only once.';
        }
        
	//hit chance always 100 - so it always hits and is correctly animated
	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
	{
		$fireOrder->needed = 100; //auto hit!
		$fireOrder->updated = true;

		//Determine target hex: either the targeted unit's position (original behaviour) or the hex picked directly.
		if ($fireOrder->targetid != -1) {
			$targetShip = $gamedata->getShipById($fireOrder->targetid);
			$pos = $targetShip->getHexPos();
			$fireOrder->x = $pos->q;
			$fireOrder->y = $pos->r;
			$fireOrder->targetid = -1; //correct the error - retarget at hex, affects animation/firing log
			$fireOrder->calledid = -1; //just in case
		}
		$targetHex = new OffsetCoordinate($fireOrder->x, $fireOrder->y);

		//while we're at it - we may add appropriate interception orders!
		//Check ALL ships, not just those currently on the hex - a ballistic launcher may have moved away since launch.
		foreach ($gamedata->ships as $affectedShip) {
			if ($affectedShip->isDestroyed()) continue;
			if ($affectedShip->hasSpecialAbility("AdvancedSensors")) continue; //Advanced Sensors are immune to Young defensive systems...

			$allOrders = $affectedShip->getAllFireOrders($gamedata->turn);
			foreach ($allOrders as $subOrder) {
				if ($subOrder->targetid != $fireOrder->shooterid) continue; //only fire at the protected unit is affected

				//Find where this shot comes from (same logic as Plasma Web)
				if ($subOrder->type == 'normal') { //Direct fire - current position
					$shotPos = $affectedShip->getHexPos();
				} else if ($subOrder->type == 'ballistic') { //Ballistic - position at moment of launch
					$movement = $affectedShip->getLastTurnMovement($subOrder->turn);
					if ($movement == null) continue;
					$shotPos = $movement->position;
				} else {
					continue; //other order types (prefiring etc.) are not affected
				}

				if ($shotPos->q != $targetHex->q || $shotPos->r != $targetHex->r) continue; //not fired from Chaff hex

				//uninterceptable are affected all right, just those that outright cannot be intercepted - like ramming or mass driver - will not be affected
				$subWeapon = $affectedShip->getSystemById($subOrder->weaponid);
				if ($subWeapon->doNotIntercept != true) {
					//apply interception! Note that this weapon is technically not marked as firing defensively - it is marked as firing offensively though! (already)
					//like firing.php addToInterceptionTotal
					$subOrder->totalIntercept += $this->getInterceptionMod($gamedata, $subOrder);
					$subOrder->numInterceptors++;
				}
			}
		}
	}//endof function calculateHitBase
	   
	
	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void
	{ //sadly here it really has to be completely redefined... or at least I see no option to avoid this


	return; //Don't animate Chaff fire - interception is already applied in calculateHitBase(). Same approach as Plasma Web Defensive mode.

		$this->changeFiringMode($fireOrder->firingMode);//changing firing mode may cause other changes, too!
		$shooter = $gamedata->getShipById($fireOrder->shooterid);
		/** @var MovementOrder $movement */
		$movement = $shooter->getLastTurnMovement($fireOrder->turn);
		$posLaunch = $movement->position;//at moment of launch!!!		
		$rolled = Dice::d(100);
		$fireOrder->rolled = $rolled; ///and auto-hit ;)
		$fireOrder->shotshit++;
		$fireOrder->pubnotes .= "Interception applied to all weapons fired or launched from target hex at Chaff-launching ship. "; //just information for player, actual applying was done in calculateHitBase method

		$fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case it wasn't marked yet!
		TacGamedata::$lastFiringResolutionNo++;    //note for further shots
		$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;//mark order in which firing was handled!
	} //endof function fire
	
	public function stripForJson(): stdClass {
		$strippedSystem = parent::stripForJson();
		$strippedSystem->autoHit = $this->autoHit;
		$strippedSystem->noProjectile = $this->noProjectile;
		return $strippedSystem;
	}

        public function getDamage(?FireOrder $fireOrder): int|float|null{
            return 0; //this weapon does no damage, in case it actually hits something!
        return null; }
        public function setMinDamage(): void{     $this->minDamage = 0;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0;      }
		
}//endof NewChaff






/*Chaff Launcher - Original implementation
intercepts all weapon fire (directed at self) from HEX (including uninterceptable weapons).
Done as: kind of offensive mode - player needs to pick hex to fire at. Animated as kind of EMine. 
All appropriate fire orders will get an interception set up before other intercepts are declared.
If weapon is left to its own devices it will simply provide a single interception
*/
class NexusChaffLauncherOrig extends Weapon{
        public ?string $name = "nexusChaffLauncher";
        public int|string|null $displayName = "Chaff Launcher";
		public ?string $iconPath = "NexusChaffLauncher.png";
	
        public array $trailColor = array(192,192,192);
        public string $animation = "ball";
        public array $animationColor = array(192,192,192);
        public int|float $animationExplosionScale = 0.5;
        public string $animationExplosionType = "AoE";
        public array $explosionColor = array(235,235,235);
        public int $projectilespeed = 12;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;

        public bool $ballistic = false;
        public bool $hextarget = false; //for technical reasons this proved hard to do
        public bool $hidetarget = false;
        public int $priority = 1; //to show effect quickly
        public bool $uninterceptable = true; //just so nothing tries to actually intercept this weapon
        public bool $doNotIntercept = true; //do not intercept this weapon, period
		public bool $canInterceptUninterceptable = true; //able to intercept shots that are normally uninterceptable, eg. Lasers
	
        public bool $useOEW = false; //not important, really	    
        
        public int|float|null $loadingtime = 1; // 1 / turn
		public int|float $range = 100; //let's put maximum range here, but generous one
        public int|float $rangePenalty = 0;
        public array $fireControl = array(100, 100, 100); // fighters, <mediums, <capitals; just so the weapon is targetable
		public int|float $intercept = 2; //intercept rating -2	    
	    
		public $firingMode = 'Intercept'; //firing mode - just a name essentially
		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Particle"; //not important really
	 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Fired at hex (although You technically have to pick an unit). Will apply interception to all fire from target hex to Chaff-protected ship.";
            $this->data["Special"] .= "<br>Will affect uninterceptable weapons.";
            $this->data["Special"] .= "<br>Does not affect units with Advanced Sensors.";
        }
        
	//hit chance always 100 - so it always hits and is correctly animated
	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
	{
		$fireOrder->needed = 100; //auto hit!
		$fireOrder->updated = true;
		
		//while we're at it - we may add appropriate interception orders!		
		$targetShip = $gamedata->getShipById($fireOrder->targetid);
		
		$shipsInRange = $gamedata->getShipsInDistance($targetShip); //all units on target hex
		foreach ($shipsInRange as $affectedShip) if (!$affectedShip->hasSpecialAbility("AdvancedSensors")) { //Advanced Sensors are immune to Young defensive systems...
			$allOrders = $affectedShip->getAllFireOrders($gamedata->turn);
			foreach($allOrders as $subOrder) {
				if (($subOrder->type == 'normal') && ($subOrder->targetid == $fireOrder->shooterid) ){ //something is firing at protected unit - and is affected!
					//uninterceptable are affected all right, just those that outright cannot be intercepted - like ramming or mass driver - will not be affected
					$subWeapon = $affectedShip->getSystemById($subOrder->weaponid);
					if( $subWeapon->doNotIntercept != true ){
						//apply interception! Note that this weapon is technically not marked as firing defensively - it is marked as firing offensively though! (already)
						//like firing.php addToInterceptionTotal
						$subOrder->totalIntercept += $this->getInterceptionMod($gamedata, $subOrder);
        				$subOrder->numInterceptors++;
					}
				}
			}
		}
		
		//retarget at hex - this will affect how the weapon is animated/displayed in firing log!
		    //insert correct target coordinates: CURRENT target position
		    $pos = $targetShip->getHexPos();
		    $fireOrder->x = $pos->q;
		    $fireOrder->y = $pos->r;
		    $fireOrder->targetid = -1; //correct the error

	}//endof function calculateHitBase
	   
	
	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void
	{ //sadly here it really has to be completely redefined... or at least I see no option to avoid this
		$this->changeFiringMode($fireOrder->firingMode);//changing firing mode may cause other changes, too!
		$shooter = $gamedata->getShipById($fireOrder->shooterid);
		/** @var MovementOrder $movement */
		$movement = $shooter->getLastTurnMovement($fireOrder->turn);
		$posLaunch = $movement->position;//at moment of launch!!!		
		//$this->calculateHit($gamedata, $fireOrder); //already calculated!
		$rolled = Dice::d(100);
		$fireOrder->rolled = $rolled; ///and auto-hit ;)
		$fireOrder->shotshit++;
		$fireOrder->pubnotes .= "Interception applied to all weapons at target hex that are firing at Chaff-launching ship. "; //just information for player, actual applying was done in calculateHitBase method

		$fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case it wasn't marked yet!
		TacGamedata::$lastFiringResolutionNo++;    //note for further shots
		$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;//mark order in which firing was handled!
	} //endof function fire
	
	
        public function getDamage(?FireOrder $fireOrder): int|float|null{
            return 0; //this weapon does no damage, in case it actually hits something!
        return null; }
        public function setMinDamage(): void{     $this->minDamage = 0;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0;      }
}//endof NexusChaffLauncher


// END OF BALLISTIC and TORPEDO WEAPONS


// PARTICLE WEAPONS


/*custom extension of standard Particle Projector line*/
    class NexusParticleProjectorLight extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "nexusParticleProjectorLight";
        public int|string|null $displayName = "Light Particle Projector";
	public ?string $iconPath = "NexusParticleProjectorLight.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(205, 200, 200);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 3;
        public int $trailLength = 10;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int $priority = 3;

        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(3, 2, 2); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }
    }


/*custom extension of standard Particle Projector line*/
    class NexusParticleProjectorHeavy extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "nexusParticleProjectorHeavy";
        public int|string|null $displayName = "Heavy Particle Projector";
		public ?string $iconPath = "NexusParticleProjectorHeavy.png";
	
		public string $animation = "beam";
        public array $animationColor = array(205, 200, 200);
        public int|float $animationExplosionScale = 0.35;
        public int $projectilespeed = 17;
        public int|float $animationWidth = 5;
        public int $trailLength = 30;

        public int|float $intercept = 1;
        public int|float|null $loadingtime = 3;
        public int $priority = 6;

        public int|float $rangePenalty = 0.5; //-1/2hexes
        public array $fireControl = array(0, 2, 3); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+8;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 28 ;      }
    }

	class NexusParticleProjectorFtr extends Particle{
		/*fighter-mounted version of medium Particle Projector*/
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "nexusParticleProjectorFtr";
        public int|string|null $displayName = "Particle Projector";
        public string $animation = "beam";
        public array $animationColor = array(205, 200, 200);
        public int|float $animationExplosionScale = 0.25;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 20;
		public ?string $iconPath = "particleProjector.png";

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 2;
        public int $priority = 5;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

        function __construct(int|float $startArc, int|float $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
    }//endof NexusParticleProjectorFtr


    class NexusParticleAgitator extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "nexusParticleAgitator";
        public int|string|null $displayName = "Particle Agitator";
		public ?string $iconPath = "NexusParticleAgitator.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.25;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;

        public int|float $intercept = 1;
        public int|float|null $loadingtime = 2;
        public int $priority = 6; //heavy Standard

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals

		public $firingMode = 'Standard'; //firing mode - just a name essentially
		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Particle"; //not important really
	    
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 26 ;      }
    }// endof NexusParticleAgitator 



/*custom extension of standard Particle Projector line*/
    class NexusProjectorArray extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusProjectorArray";
        public int|string|null $displayName = "Projector Array";
		public ?string $iconPath = "NexusProjectorArray.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(205, 200, 200);
        public int|float $animationExplosionScale = 0.25;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 20;

        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(1, 2, 2); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
	}// endof NexusProjectorArray
	
	
/*custom extension of standard Particle Projector line*/
    class NexusLightProjectorArray extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusLightProjectorArray";
        public int|string|null $displayName = "Light Projector Array";
		public ?string $iconPath = "NexusLightProjectorArray.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 3;
        public int $trailLength = 3;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 2;
        public int $priority = 4;

        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(4, 2, 2); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 9 ;      }
	}// endof NexusLightProjectorArray
	

class NexusShatterGun extends Weapon{

        public ?string $name = "NexusShatterGun";
        public int|string|null $displayName = "Shatter Gun";
        public ?string $iconPath = "NexusShattergun.png"; 		
		
        public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(245, 245, 44), 2=>array(245, 245, 44));
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;

	protected int $useDie = 2; //die used for base number of hits
//		public $rof = 3;
		public array $groupingArray = array(1=>25, 2=>0);
		public int|float $maxpulses = 4;
        public array $priorityArray = array(1=>5, 2=>7); // Matter weapon
	public array $defaultShotsArray = array(1=>4, 2=>1); //for Pulse mode it should be equal to maxpulses
        
        public array $loadingtimeArray = array(1=>1, 2=>1);
        public array $rangePenaltyArray = array(1=>2, 2=>2);
        public int|float $intercept = 1;
		public bool $ballisticIntercept = true;
		public array $firingModes = array(1 =>'Burst', 2=>'Concentrated');
        
        public array $fireControlArray = array(1=>array(2, 1, 1), 2=>array(0, -1, -1)); // fighters, <mediums, <capitals
        
        public array $damageTypeArray = array(1=>"Pulse", 2=>"Standard"); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public array $weaponClassArray = array(1=>'Matter', 2=>'Matter');

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Ignores armor, does not overkill.";
			$this->data["Special"] .= "<br>Burst mode: 1d3 +1/25% pulses (max 4) of 3 damage.";
			$this->data["Special"] .= "<br>Concentrated mode:  1d2*4 damage but -10 fire control.";
			$this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
		}

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return 3;
			    			break;
            	case 2:
            	   	return Dice::d(2, 1)*3;
			    			break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 3;
								break;
						case 2:
								$this->minDamage = 3;
								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 3;
								break;
						case 2:
								$this->maxDamage = 6;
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

	//necessary for Pulse mode
        protected function getPulses(int|float $turn): int|float
        {
            return Dice::d(3);
        }
        protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
		
    } // endof NexusShatterGun	


/*fighter-mounted variant*/
class NexusShatterGunFtr extends Weapon{

        public ?string $name = "NexusShatterGunFtr";
        public int|string|null $displayName = "Light Shatter Gun";
        public ?string $iconPath = "NexusShattergun.png"; 		
		
        public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(245, 245, 44), 2=>array(245, 245, 44));
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;
        public int $ammunition = 12;

	protected int $useDie = 2; //die used for base number of hits
//		public $rof = 3;
		public array $groupingArray = array(1=>0, 2=>0);
		public int|float $maxpulses = 2;
        public array $priorityArray = array(1=>5, 2=>7); // Matter weapon
	public array $defaultShotsArray = array(1=>2, 2=>1); //for Pulse mode it should be equal to maxpulses
        
        public array $loadingtimeArray = array(1=>1, 2=>1);
        public array $rangePenaltyArray = array(1=>2, 2=>2);
        public int|float $intercept = 1;
		public bool $ballisticIntercept = true;
		public array $firingModes = array(1 =>'Burst', 2=>'Concentrated');
        
        public array $fireControlArray = array(1=>array(0, 0, 0), 2=>array(-2, -2, -2)); // fighters, <mediums, <capitals
        
        public array $damageTypeArray = array(1=>"Pulse", 2=>"Standard"); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public array $weaponClassArray = array(1=>'Matter', 2=>'Matter');

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Ignores armor, does not overkill.";
			$this->data["Special"] .= "<br>Burst mode: 1d2 pulses of 3 damage.";
			$this->data["Special"] .= "<br>Concentrated mode:  3*d2 damage but -10 fire control.";
			$this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
            $this->data["Ammunition"] = $this->ammunition;
		}
		
        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);
            $ship = $gamedata->getShipById($fireOrder->shooterid);
            $ammo = $this->ammunition;			
            $this->ammunition--; //Deduct round just fired
            //Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()
            foreach ($ship->enhancementOptions as $enhancement) {
                $enhID = $enhancement[0];
                $enhCount = $enhancement[2];
                if($enhCount > 0) {
                    if ($enhID == 'EXT_AMMO') $this->ammunition -= $enhCount;
                }
            }        
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);			
        }

		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return 3;
			    			break;
            	case 2:
            	   	return Dice::d(2, 1)*3;
			    			break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 3;
								break;
						case 2:
								$this->minDamage = 3;
								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 3;
								break;
						case 2:
								$this->maxDamage = 6;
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

            $strippedSystem->ammunition = $this->ammunition;

			return $strippedSystem;
		}

	//necessary for Pulse mode
        protected function getPulses(int|float $turn): int|float
        {
            return Dice::d(2);
        }
        protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
//		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
		
    } // endof NexusShatterGunFtr		


    class NexusLightGasGun extends Matter{
//        public $trailColor = array(30, 170, 255);

        public ?string $name = "NexusLightGasGun";
        public int|string|null $displayName = "Light Gas Gun";
		public ?string $iconPath = "NexusLightGasGun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.30;
        public int $projectilespeed = 18;
        public int|float $animationWidth = 2;
        public int $trailLength = 35;

        public int|float|null $loadingtime = 1;
		public int|float $guns = 1;
        public int $priority = 8;

        public int|float $rangePenalty = 1.0 ; //-1 / hex
        public array $fireControl = array(0, 1, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }
	}// endof NexusLightGasGun

/*fighter-mounted variant*/
    class NexusLightGasGunFtr extends Matter{
//        public $trailColor = array(30, 170, 255);

        public ?string $name = "NexusLightGasGunFtr";
        public int|string|null $displayName = "Fighter Gas Gun";
		public ?string $iconPath = "NexusLightGasGun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.30;
        public int $projectilespeed = 18;
        public int|float $animationWidth = 2;
        public int $trailLength = 35;

        public int|float|null $loadingtime = 2;
        public int $priority = 8;
        public int $ammunition = 6;

        public int|float $rangePenalty = 1.5 ; // -3/2 hexes
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();
    
            $strippedSystem->ammunition = $this->ammunition;
           
            return $strippedSystem;
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);
            $ship = $gamedata->getShipById($fireOrder->shooterid);
            $ammo = $this->ammunition;			
            $this->ammunition--; //Deduct round just fired
            //Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()
            foreach ($ship->enhancementOptions as $enhancement) {
                $enhID = $enhancement[0];
                $enhCount = $enhancement[2];
                if($enhCount > 0) {
                    if ($enhID == 'EXT_HAMMO') $this->ammunition -= $enhCount;
                }
            }        
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);			
        }

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }
	}// endof NexusLightGasGunFtr



    class NexusGasGun extends Matter{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusGasGun";
        public int|string|null $displayName = "Gas Gun";
		public ?string $iconPath = "NexusGasGun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.30;
        public int $projectilespeed = 18;
        public int|float $animationWidth = 5;
        public int $trailLength = 20;

        public int|float|null $loadingtime = 2;
		public int|float $guns = 1;
        public int $priority = 9;

        public int|float $rangePenalty = 0.66; //-2/3 hexes
        public array $fireControl = array(-2, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+8;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 18 ;      }
	}// endof NexusGasGun


/*    class NexusACIDS extends Particle{
        public $trailColor = array(206, 206, 83);

        public $name = "NexusACIDS";
        public $displayName = "Advanced Close-In Defense System";
		public $iconPath = "NexusACIDS.png";
	    
        public $animation = "trail";
        public $animationColor = array(245, 245, 44);
        public $animationExplosionScale = 0.10;
        public $projectilespeed = 10;
        public $animationWidth = 2;
        public $trailLength = 35;
        public $intercept = 1;		
        public $ballisticIntercept = true;
        public $loadingtime = 1;
		public $guns = 3;
        public $priority = 3;

        public $rangePenalty = 3; //-3/hex
        public $fireControl = array(3, 1, 1); // fighters, <mediums, <capitals

        function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage($fireOrder){ return Dice::d(6, 1)+3;   }
        public function setMinDamage(){     $this->minDamage = 4 ;      }
        public function setMaxDamage(){     $this->maxDamage = 9 ;      }
	}// endof NexusACIDS
*/


    class NexusRCIDS extends Particle{
        public array $trailColor = array(206, 206, 83);

        public ?string $name = "NexusRCIDS";
        public int|string|null $displayName = "Rapid Close-In Defense System";
		public ?string $iconPath = "NexusRCIDS.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 2;
        public int $trailLength = 35;
        public int|float $intercept = 1;		
        public bool $ballisticIntercept = true;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 2;
        public int $priority = 3;

        public int|float $rangePenalty = 3; //-3/hex
        public array $fireControl = array(3, 1, 1); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 9 ;      }
	}// endof NexusRCIDS



/*    class NexusCIDS extends Particle{
        public $trailColor = array(206, 206, 83);

        public $name = "NexusCIDS";
        public $displayName = "Close-In Defense System";
		public $iconPath = "NexusRCIDS.png";
	    
        public $animation = "trail";
        public $animationColor = array(245, 245, 44);
        public $animationExplosionScale = 0.10;
        public $projectilespeed = 10;
        public $animationWidth = 2;
        public $trailLength = 35;
        public $intercept = 1;		
        public $ballisticIntercept = true;
        public $loadingtime = 1;
		public $guns = 1;
        public $priority = 3;

        public $rangePenalty = 3; //-3/hex
        public $fireControl = array(3, 1, 1); // fighters, <mediums, <capitals

        function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage($fireOrder){ return Dice::d(6, 1)+3;   }
        public function setMinDamage(){     $this->minDamage = 4 ;      }
        public function setMaxDamage(){     $this->maxDamage = 9 ;      }
	}// endof NexusCIDS
*/










    class NexusCIDS extends Weapon //this is NOT a Pulse weapon, disregard Pulse-specific settings...
    {
	public ?string $name = "NexusCIDS";
        public int|string|null $displayName = "Close-In Defense System";
        public ?string $iconPath = "NexusRCIDS.png";
        public string $animation = "trail";
        public int $trailLength = 35;
        public int|float $animationWidth = 2;
        public int $projectilespeed = 10;
        public int|float $animationExplosionScale = 0.10;
        public array $animationColor =  array(245, 245, 44);
        public array $trailColor = array(206, 206, 83);
		public int|float $guns = 1; //multiplied to d4 at firing
	     
        public int|float|null $loadingtime = 1;
        public int|float|null $normalload = 1;	    
        public int $priority = 6; 
        	    
//		public $ballisticIntercept = true;
        public int|float $intercept = 1; 
	    
		public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 1, 1); // fighters, <mediums, <capitals
	    
	    public string $damageType = "Standard"; 
	    public string $weaponClass = "Matter"; 
	    
	    //temporary private variables
	    private bool $multiplied = false;
	    private array $alreadyIntercepted = array();
	    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ) $maxhealth = 4;
		if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{            
            parent::setSystemDataWindow($turn);		
			$this->data["Special"] = "Fires 1d3+1 separate shots (actual number rolled at firing resolution).";
			$this->data["Special"] .= "<br>When fired defensively, a single CIDS cannot engage the same incoming shot twice (even ballistic one).";
			$this->data["Special"] .= "<br>Ignores armor.";
//			$this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
        }
	    
	//if fired offensively - make d4 attacks (copies of 1 existing); 
	//if defensively - make weapon have d4 GUNS (would be temporary, but enough to assign multiple shots for interception)
	public function beforeFiringOrderResolution(TacGamedata $gamedata): void{
		if($this->multiplied==true) return;//shots of this weapon are already multiplied
		$this->multiplied = true;//shots WILL be multiplied in a moment, mark this
		//is offensive fire declared?...
		$offensiveShot = null;
		$noOfShots = Dice::d(3,1)+1; //actual number of shots for this turn

		foreach($this->fireOrders as $fire){
			if(($fire->type =='normal') && ($fire->turn == $gamedata->turn)) $offensiveShot = $fire;
		}
		if($offensiveShot!==null){ //offensive fire declared, multiply!
			while($noOfShots > 1){ //first shot is already declared!
				$multipliedFireOrder = new FireOrder( -1, $offensiveShot->type, $offensiveShot->shooterid, $offensiveShot->targetid,
					$offensiveShot->weaponid, $offensiveShot->calledid, $offensiveShot->turn, $offensiveShot->firingMode,
					0, 0, 1, 0, 0, null, null
				);
				$multipliedFireOrder->addToDB = true;
				$this->fireOrders[] = $multipliedFireOrder;
				$noOfShots--;	      
			}
		}else{//offensive fire NOT declared, multiply guns for interception!
			$this->guns = $noOfShots; //d6 intercept shots
		}
	} //endof function beforeFiringOrderResolution
        
	    /*return 0 if given fire order was already intercepted by this weapon - this should prevent such assignment*/
	public function getInterceptionMod(TacGamedata $gamedata, FireOrder $intercepted): int|float
	{
		$wasIntercepted = false;
		$interceptMod = 0;
		foreach($this->alreadyIntercepted as $alreadyAssignedAgainst){
			if ($alreadyAssignedAgainst->id == $intercepted->id){ //this fire order was already intercepted by this weapon, this Scattergun cannot do so again
				$wasIntercepted = true;
				break;//foreach
			}
		}
		if(!$wasIntercepted) $interceptMod = parent::getInterceptionMod($gamedata, $intercepted);
		return $interceptMod;
	}//endof  getInterceptionMod
        
	//on weapon being ordered to intercept - note which shot (fireorder, actually) was intercepted!
	public function fireDefensively(?TacGamedata $gamedata, ?FireOrder $interceptedWeapon): void
	{
		parent::fireDefensively($gamedata, $interceptedWeapon);
		$this->alreadyIntercepted[] = $interceptedWeapon;
	}	    

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+1;   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 7 ;      }
/*	    
        public function getDamage($fireOrder){
            return 3; 
        }
 
        public function setMinDamage()
        {
            $this->minDamage = 3;
        }
        public function setMaxDamage()
        {
            $this->maxDamage =  3;
        }
*/
		
    }  // endof NexusCIDS



    class NexusACIDS extends Weapon //this is NOT a Pulse weapon, disregard Pulse-specific settings...
    {
	public ?string $name = "NexusACIDS";
        public int|string|null $displayName = "Advanced Close-In Defense System";
        public ?string $iconPath = "NexusACIDS.png";
        public string $animation = "trail";
        public int $trailLength = 35;
        public int|float $animationWidth = 2;
        public int $projectilespeed = 10;
        public int|float $animationExplosionScale = 0.10;
        public array $animationColor =  array(245, 245, 44);
        public array $trailColor = array(206, 206, 83);
	public int|float $guns = 1; //multiplied to d6 at firing
	     
        public int|float|null $loadingtime = 1;
        public int|float|null $normalload = 1;	    
        public int $priority = 3; //very light weapon
        	    
//		public $ballisticIntercept = true;
        public int|float $intercept = 2; 
	    
	public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 1, 1); // fighters, <mediums, <capitals
	    
	    public string $damageType = "Standard"; 
	    public string $weaponClass = "Matter"; 
	    
	    //temporary private variables
	    private bool $multiplied = false;
	    private array $alreadyIntercepted = array();
	    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ) $maxhealth = 6;
		if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
	    
        public function setSystemDataWindow(int|float|null $turn): void{            
            parent::setSystemDataWindow($turn);		
			$this->data["Special"] = "Fires 1d4+2 separate shots (actual number rolled at firing resolution).";
			$this->data["Special"] .= "<br>When fired defensively, a single ACIDS cannot engage the same incoming shot twice (even ballistic one).";
			$this->data["Special"] .= "<br>Ignores armor.";
        }
	    
	//if fired offensively - make d6 attacks (copies of 1 existing); 
	//if defensively - make weapon have d6 GUNS (would be temporary, but enough to assign multiple shots for interception)
	public function beforeFiringOrderResolution(TacGamedata $gamedata): void{
		if($this->multiplied==true) return;//shots of this weapon are already multiplied
		$this->multiplied = true;//shots WILL be multiplied in a moment, mark this
		//is offensive fire declared?...
		$offensiveShot = null;
		$noOfShots = Dice::d(4,1)+2; //actual number of shots for this turn

		foreach($this->fireOrders as $fire){
			if(($fire->type =='normal') && ($fire->turn == $gamedata->turn)) $offensiveShot = $fire;
		}
		if($offensiveShot!==null){ //offensive fire declared, multiply!
			while($noOfShots > 1){ //first shot is already declared!
				$multipliedFireOrder = new FireOrder( -1, $offensiveShot->type, $offensiveShot->shooterid, $offensiveShot->targetid,
					$offensiveShot->weaponid, $offensiveShot->calledid, $offensiveShot->turn, $offensiveShot->firingMode,
					0, 0, 1, 0, 0, null, null
				);
				$multipliedFireOrder->addToDB = true;
				$this->fireOrders[] = $multipliedFireOrder;
				$noOfShots--;	      
			}
		}else{//offensive fire NOT declared, multiply guns for interception!
			$this->guns = $noOfShots; //d6 intercept shots
		}
	} //endof function beforeFiringOrderResolution
        
	    /*return 0 if given fire order was already intercepted by this weapon - this should prevent such assignment*/
	public function getInterceptionMod(TacGamedata $gamedata, FireOrder $intercepted): int|float
	{
		$wasIntercepted = false;
		$interceptMod = 0;
		foreach($this->alreadyIntercepted as $alreadyAssignedAgainst){
			if ($alreadyAssignedAgainst->id == $intercepted->id){ //this fire order was already intercepted by this weapon, this Scattergun cannot do so again
				$wasIntercepted = true;
				break;//foreach
			}
		}
		if(!$wasIntercepted) $interceptMod = parent::getInterceptionMod($gamedata, $intercepted);
		return $interceptMod;
	}//endof  getInterceptionMod
        
	//on weapon being ordered to intercept - note which shot (fireorder, actually) was intercepted!
	public function fireDefensively(?TacGamedata $gamedata, ?FireOrder $interceptedWeapon): void
	{
		parent::fireDefensively($gamedata, $interceptedWeapon);
		$this->alreadyIntercepted[] = $interceptedWeapon;
	}	    

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }


/*	    
        public function getDamage($fireOrder){
            return 4; 
        }
 
        public function setMinDamage()
        {
            $this->minDamage = 3;
        }
        public function setMaxDamage()
        {
            $this->maxDamage = 8 ;
        }

*/		

    }  // endof NexusACIDS


















class NexusAutocannon extends Matter{
        public array $trailColor = array(206, 206, 83);

        public ?string $name = "NexusAutocannon";
        public int|string|null $displayName = "Autocannon";
		public ?string $iconPath = "NexusAutocannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 2;
        public int $trailLength = 35;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 1;
        public int $priority = 5;

        public int|float $rangePenalty = 1; //-2/hex
        public array $fireControl = array(2, 3, 3); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int{ return 6;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6 ;      }
		
}// endof NexusAutocannon


/*fighter-mounted variant*/
class NexusAutocannonFtr extends Matter{
        public array $trailColor = array(206, 206, 83);

        public ?string $name = "NexusAutocannonFtr";
        public int|string|null $displayName = "Light Autocannon";
		public ?string $iconPath = "NexusAutocannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 2;
        public int $trailLength = 35;
        public int|float|null $loadingtime = 2;
		public int|float $guns = 1;
        public int $priority = 8;
        public int $ammunition = 6;

        public int|float $rangePenalty = 1.5; //
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();
    
            $strippedSystem->ammunition = $this->ammunition;
           
            return $strippedSystem;
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);
            $ship = $gamedata->getShipById($fireOrder->shooterid);
            $ammo = $this->ammunition;			
            $this->ammunition--; //Deduct round just fired
            //Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()
            foreach ($ship->enhancementOptions as $enhancement) {
                $enhID = $enhancement[0];
                $enhCount = $enhancement[2];
                if($enhCount > 0) {
                    if ($enhID == 'EXT_HAMMO') $this->ammunition -= $enhCount;
                }
            }        
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);			
        }

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int{ return 6;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6 ;      }
		
}// endof NexusAutocannonFtr



/*fighter-mounted variant*/
class NexusAutogun extends Matter{
        public array $trailColor = array(206, 206, 83);

        public ?string $name = "NexusAutogun";
        public int|string|null $displayName = "Autogun";
		public ?string $iconPath = "NexusAutocannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 2;
        public int $trailLength = 35;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 1;
        public int $priority = 5;
        public int $ammunition = 6;
        public int|float $intercept = 1; 

//        public $intercept = 2;
//        public $ballisticIntercept = true;
		
        public int|float $rangePenalty = 2; //
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }        

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }


       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);
            $ship = $gamedata->getShipById($fireOrder->shooterid);
            $ammo = $this->ammunition;			
            $this->ammunition--; //Deduct round just fired
            //Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()
            foreach ($ship->enhancementOptions as $enhancement) {
                $enhID = $enhancement[0];
                $enhCount = $enhancement[2];
                if($enhCount > 0) {
                    if ($enhID == 'EXT_AMMO') $this->ammunition -= $enhCount;
                }
            }        
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(3, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6 ;      }
		
}// endof NexusAutogun




class NexusHeavySentryGun extends Matter{
        public array $trailColor = array(206, 206, 83);

        public ?string $name = "NexusHeavySentryGun";
        public int|string|null $displayName = "Heavy Sentry Gun";
		public ?string $iconPath = "NexusHeavySentryGun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 2;
        public int $trailLength = 35;
        public int|float|null $loadingtime = 3;
        public int $priority = 8;

        public int|float $rangePenalty = 0.66; // -2 / 3 hexes
        public array $fireControl = array(-2, 1, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 4);   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 24 ;      }
		
}// endof NexusHeavySentryGun


class NexusMedSentryGun extends Matter{
        public array $trailColor = array(206, 206, 83);

        public ?string $name = "NexusMedSentryGun";
        public int|string|null $displayName = "Medium Sentry Gun";
		public ?string $iconPath = "NexusMedSentryGun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 2;
        public int $trailLength = 35;
        public int|float|null $loadingtime = 3;
        public int $priority = 8;

        public int|float $rangePenalty = 1.0;
        public array $fireControl = array(-2, 1, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 3);   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 18 ;      }
		
}// endof NexusMedSentryGun



class NexusLightSentryGun extends Matter{
        public array $trailColor = array(206, 206, 83);

        public ?string $name = "NexusLightSentryGun";
        public int|string|null $displayName = "Light Sentry Gun";
		public ?string $iconPath = "NexusLightSentryGun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 245, 44);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 2;
        public int $trailLength = 35;
        public int|float|null $loadingtime = 2;
        public int $priority = 8;

        public int|float $rangePenalty = 1; 
        public array $fireControl = array(-1, 1, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
		
}// endof NexusMedAutocannon


class NexusDualParticleBeam extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusDualParticleBeam";
        public int|string|null $displayName = "Dual Particle Beam";
		public ?string $iconPath = "NexusDualParticleBeam.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 2;
        public int $priority = 5;
        public int|float $intercept = 2;

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(4, 4, 4); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16 ;      }
}// endof NexusDualParticleBeam


class NexusTwinParticleBeam extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusTwinParticleBeam";
        public int|string|null $displayName = "Twin Particle Beam";
		public ?string $iconPath = "NexusTwinParticleBeam.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 2;
        public int $priority = 5;
        public int|float $intercept = 2;

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
}// endof NexusTwinParticleBeam


class NexusLightParticleArray extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusLightParticleArray";
        public int|string|null $displayName = "Light Particle Array";
		public ?string $iconPath = "NexusLightParticleArray.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;
        public int|float $intercept = 2;
		public int|float $guns = 2;

        public int|float $rangePenalty = 2; //-1/hex
        public array $fireControl = array(3, 2, 2); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(3, 2)+1;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 7 ;      }
}// endof NexusLightParticleArray






    class NexusFighterArray extends LinkedWeapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusFighterArray";
        public int|string|null $displayName = "Fighter Array";
		public ?string $iconPath = "NexusLightParticleArray.png";
		
        public string $animation = "trail";
        public array $animationColor = array(30, 170, 255);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 2;
        public int $trailLength = 10;

        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
		public int $priority = 3;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle"; 
        

        function __construct(int|float $startArc, int|float $endArc, int|float $damagebonus, int|float $nrOfShots = 2){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;		


            if ($damagebonus >= 4) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 6) $this->priority++;
            if ($damagebonus >= 8) $this->priority++;

//            if($nrOfShots === 3){
//                $this->iconPath = "pairedParticleGun3.png";
//            }

            parent::__construct(0, 1, 0, $startArc, $endArc);

        }

        public function setSystemDataWindow(int|float|null $turn): void{

            //$this->data["Weapon type"] = "Particle";
            //$this->data["Damage type"] = "Standard";

            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3, 2)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 2+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }

    }



/*fighter-mounted light particle array*/
/*class NexusFighterArray extends Particle{
        public $trailColor = array(30, 170, 255);

        public $name = "NexusFighterArray";
        public $displayName = "Fighter Array";
		public $iconPath = "NexusLightParticleArray.png";
	    
        public $animation = "trail";
        public $animationColor = array(255, 250, 230);
        public $animationExplosionScale = 0.1;
        public $projectilespeed = 15;
        public $animationWidth = 4;
        public $trailLength = 6;
        public $loadingtime = 1;
        public $priority = 4;
        public $intercept = 2;
		public $guns = 1;

        public $rangePenalty = 2; //-1/hex
        public $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

	function __construct($startArc, $endArc, $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage($fireOrder){ return Dice::d(3, 2)+1;   }
        public function setMinDamage(){     $this->minDamage = 3 ;      }
        public function setMaxDamage(){     $this->maxDamage = 7 ;      }
}// endof NexusLightParticleArray
*/


class NexusParticleArray extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusParticleArray";
        public int|string|null $displayName = "Particle Array";
		public ?string $iconPath = "NexusParticleArray.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;
        public int|float $intercept = 2;
		public int|float $guns = 2;

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(3, 2, 2); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(3, 2)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 9 ;      }
}// endof NexusLightParticleArray


class NexusHeavyParticleArray extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusHeavyParticleArray";
        public int|string|null $displayName = "Heavy Particle Array";
		public ?string $iconPath = "NexusHeavyParticleArray.png";
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 5;
        public int|float $intercept = 1;

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(3, 2)+7;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 13 ;      }
}// endof NexusHeavyPartcleArray


class NexusGatlingParticleArray extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusGatlingParticleArray";
        public int|string|null $displayName = "Gatling Particle Array";
		public ?string $iconPath = "NexusGatlingParticleArray.png";
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 5;
        public int|float $intercept = 3;
		public int|float $guns = 2;		

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(3, 2)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 11 ;      }
}// endof NexusGatlingParticleArray



class NexusParticleBolt extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusParticleBolt";
        public int|string|null $displayName = "Particle Bolt";
		public ?string $iconPath = "NexusParticleBolt.png";
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 5;
        public int|float $intercept = 2;

        public int|float $rangePenalty = 2; //-1/hex
        public array $fireControl = array(3, 2, 1); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
}// endof NexusParticleBolt


class NexusTwinBolt extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusTwinBolt";
        public int|string|null $displayName = "Twin Bolt";
		public ?string $iconPath = "NexusTwinBolt.png";
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 5;
        public int|float $intercept = 2;
		public int|float $guns = 2;

        public int|float $rangePenalty = 2; //-1/hex
        public array $fireControl = array(3, 2, 1); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
}// endof NexusTwinBolt


class NexusImprovedParticleBeam extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusImprovedParticleBeam";
        public int|string|null $displayName = "Improved Particle Beam";
		public ?string $iconPath = "NexusImprovedParticleBeam.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;
        public int|float $intercept = 2;

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
}// endof NexusImprovedParticleBeam


class NexusMinigun extends Weapon{

        public ?string $name = "NexusMinigun";
        public int|string|null $displayName = "Minigun";
        public ?string $iconPath = "NexusMinigun.png"; 		
		
        public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(245, 245, 44), 2=>array(245, 245, 44));
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;

	protected int $useDie = 4; //die used for base number of hits
//		public $rof = 3;
		public array $groupingArray = array(1=>25, 2=>0);
		public int|float $maxpulses = 6;
        public array $priorityArray = array(1=>4, 2=>7); // Matter weapon
	public array $defaultShotsArray = array(1=>6, 2=>1); //for Pulse mode it should be equal to maxpulses
        
        public array $loadingtimeArray = array(1=>1, 2=>1);
        public array $rangePenaltyArray = array(1=>2, 2=>2);
        public int|float $intercept = 1;
		public bool $ballisticIntercept = true;
		public array $firingModes = array(1 =>'Burst', 2=>'Concentrated');
        
        public array $fireControlArray = array(1=>array(3, 2, 2), 2=>array(1, 0, 0)); // fighters, <mediums, <capitals
        
        public array $damageTypeArray = array(1=>"Pulse", 2=>"Standard"); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public array $weaponClassArray = array(1=>'Matter', 2=>'Matter');

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Ignores armor, does not overkill.";
			$this->data["Special"] .= "<br>Burst mode: 1d5 +1/25% pulses (max 6) of 4 damage.";
			$this->data["Special"] .= "<br>Concentrated mode:  1d3*4 damage but -10 fire control.";
			$this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
		}

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return 4;
			    			break;
            	case 2:
            	   	return Dice::d(3, 1)*4;
			    			break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 4;
								break;
						case 2:
								$this->minDamage = 4;
								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 4;
								break;
						case 2:
								$this->maxDamage = 12;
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

	//necessary for Pulse mode
        protected function getPulses(int|float $turn): int|float
        {
            return Dice::d(5);
        }
        protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
		
    } // endof NexusMinigun	

/*fighter-mounted variant*/
class NexusMinigunFtr extends Weapon{

        public ?string $name = "NexusMinigunFtr";
        public int|string|null $displayName = "Light Minigun";
        public ?string $iconPath = "NexusMinigun.png"; 		
		
        public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(245, 245, 44), 2=>array(245, 245, 44));
        public int $trailLength = 5;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 18;
        public int|float $animationExplosionScale = 0.10;
        public int $ammunition = 12;

	protected int $useDie = 3; //die used for base number of hits
//		public $rof = 3;
		public array $groupingArray = array(1=>0, 2=>0);
		public int|float $maxpulses = 3;
        public array $priorityArray = array(1=>4, 2=>7); // Matter weapon
	public array $defaultShotsArray = array(1=>3, 2=>1); //for Pulse mode it should be equal to maxpulses
        
        public array $loadingtimeArray = array(1=>1, 2=>1);
        public array $rangePenaltyArray = array(1=>2, 2=>2);
        public int|float $intercept = 1;
		public bool $ballisticIntercept = true;
		public array $firingModes = array(1 =>'Burst', 2=>'Concentrated');
        
        public array $fireControlArray = array(1=>array(0, 0, 0), 2=>array(-2, -2, -2)); // fighters, <mediums, <capitals
        
        public array $damageTypeArray = array(1=>"Pulse", 2=>"Standard"); //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public array $weaponClassArray = array(1=>'Matter', 2=>'Matter');

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Ignores armor, does not overkill.";
			$this->data["Special"] .= "<br>Burst mode: 1d3 pulses of 3 damage.";
			$this->data["Special"] .= "<br>Concentrated mode:  6 damage but -10 fire control.";
			$this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
            $this->data["Ammunition"] = $this->ammunition;
		}
		
        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);
            $ship = $gamedata->getShipById($fireOrder->shooterid);
            $ammo = $this->ammunition;			
            $this->ammunition--; //Deduct round just fired
            //Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()
            foreach ($ship->enhancementOptions as $enhancement) {
                $enhID = $enhancement[0];
                $enhCount = $enhancement[2];
                if($enhCount > 0) {
                    if ($enhID == 'EXT_AMMO') $this->ammunition -= $enhCount;
                }
            }        
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);			
        }

		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return 3;
			    			break;
            	case 2:
            	   	return 6;
			    			break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 3;
								break;
						case 2:
								$this->minDamage = 6;
								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 3;
								break;
						case 2:
								$this->maxDamage = 6;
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

            $strippedSystem->ammunition = $this->ammunition;

			return $strippedSystem;
		}

	//necessary for Pulse mode
        protected function getPulses(int|float $turn): int|float
        {
            return Dice::d(3);
        }
        protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
//		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
		
    } // endof NexusMinigunFtr	
	
	
class NexusAutocannonDefender extends Particle{

        public ?string $name = "NexusAutocannonDefender";
        public int|string|null $displayName = "Autocannon Defender";
        public ?string $iconPath = "NexusAutocannonDefender.png"; 		
        public string $animation = "trail";
        public int $trailLength = 12;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 9;
        public int|float $animationExplosionScale = 0.10;
        
        public int|float|null $loadingtime = 1;
        public int $priority = 4; 
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals
        
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Particle";

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 2)+1; }
        public function setMinDamage(): void{ $this->minDamage = 3 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 13 ; }		
		
    } // endof NexusAutocannonDefender	


    class NexusProtector extends Particle{ 
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusProtector";
        public int|string|null $displayName = "Protector";
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.1;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 3;
        public int $trailLength = 8;
	    public ?string $iconPath = "NexusProtector.png";
		public bool $canInterceptUninterceptable = true; //able to intercept shots that are normally uninterceptable, eg. Lasers

        public int|float $intercept = 2;
        public bool $freeintercept = true; //can intercept fire directed at different unit
        public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal
        public int|float|null $loadingtime = 1;


        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(null, null, null); // fighters, <mediums, <capitals
        public int $priority = 1; //light Standard 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "May intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 3 hexes.";
			$this->data["Special"] .= "<br>Can intercept laser weapons.";
		}
		
		public function canFreeInterceptShot(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
			//target must be within 3 hexes
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 3) return false;
			
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
		}

        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }
    }	//endof class NexusProtector

	
    class NexusInterceptorArray extends Particle{ 
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusInterceptorArray";
        public int|string|null $displayName = "Interceptor Array";
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.1;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 3;
        public int $trailLength = 8;
	    public  ?string $iconPath = "NexusInterceptorArray.png";

        public int|float $intercept = 3;
        public bool $freeintercept = true; //can intercept fire directed at different unit
        public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal
        public int|float|null $loadingtime = 1;


        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(4, 2, 0); // fighters, <mediums, <capitals
        public int $priority = 4; //light Standard 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 2;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "May intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 3 hexes.";
		}
		
		public function canFreeInterceptShot(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
			//target must be within 3 hexes
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 3) return false;
			
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
		}

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3,2)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
    }	//endof class NexusInterceptorArray


/*fighter-mounted weapon*/
class NexusMauler extends Particle{

        public ?string $name = "NexusMauler";
        public int|string|null $displayName = "Mauler";
        public ?string $iconPath = "NexusMauler.png"; 	


        public string $animation = "trail";
        public array $animationColor = array(139, 239, 250);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 9;
        public int|float $animationWidth = 6;
        public int $trailLength = 10;

        public int|float|null $loadingtime = 2;
        public bool $exclusive = true;
        public int $priority = 4; 
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Particle";

	function __construct(int|float $startArc, int|float $endArc, int|float $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 2)+6; }
        public function setMinDamage(): void{ $this->minDamage = 8 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 18 ; }		
		
    } // endof NexusMauler	



    class NexusParticleGrid extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusParticleGrid";
        public int|string|null $displayName = "Particle Grid";
		public ?string $iconPath = "NexusParticleGrid.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(205, 200, 200);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 10;
        public int|float $animationWidth = 3;
        public int $trailLength = 10;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int $priority = 3;

        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(3, 0, 0); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
    }




    class NexusParticleBolter extends Particle{
        public ?string $name = "NexusParticleBolter";
        public int|string|null $displayName = "Particle Bolter";
		public ?string $iconPath = "NexusParticleBolter.png";
	    
        public string $animation = "bolt";
        public array $animationColor = array(204, 122, 0);

        public int|float $intercept = 1;
        public int|float|null $loadingtime = 2;
        public int $priority = 4;

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(1, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int{ return 12;   }
        public function setMinDamage(): void{     $this->minDamage = 12 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
		
    }  //end NexusParticleBolter



// END OF PARTICLE WEAPONS



// MATTER WEAPONS


class NexusSpiker extends Matter{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusSpiker";
        public int|string|null $displayName = "Spiker";
		public ?string $iconPath = "NexusSpiker.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 2;
        public int $priority = 8;
		
        public int $ammunition = 10; //limited number of shots				
 
        public int|float $rangePenalty = 0.5; 
        public array $fireControl = array(-4, 3, 0); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;	
		}
		
        public function getDamage(?FireOrder $fireOrder): int{ return 8; }
		
        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }		

        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }
}// endof NexusSpiker


    class NexusUltralightRailgun extends Matter
    {
        public ?string $name = "NexusUltralightRailgun";
        public int|string|null $displayName = "Ultralight Railgun";
        public string $animation = "trail";
        public ?string $iconPath = "NexusUltralightRailgun.png";
        public array $animationColor = array(250, 250, 190);
        public int $projectilespeed = 30;
        public int|float $animationWidth = 4;
        public int|float $animationExplosionScale = 0.20;
        public int $priority = 6;
        
        public int|float|null $loadingtime = 1;
		
        public int|float $rangePenalty = 2;
        public array $fireControl = array(2, 2, 0); // fighters, <mediums, <capitals
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 1)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }    
    } // endof NexusUltralightRailgun



class NexusHeavyCoilgun extends Matter{
//		intended for base / OSAT use only        
        public array $trailColor = array(226, 26, 20);

        public ?string $name = "NexusHeavyCoilgun";
        public int|string|null $displayName = "Heavy Coilgun";
		public ?string $iconPath = "NexusCoilgun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(250, 191, 190);
        public int|float $animationExplosionScale = 0.25;
        public int $projectilespeed = 30;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 3;
		public int|float $guns = 1;
        public int $priority = 9;

        public int|float $rangePenalty = 0.25; //-1/4 hexes
        public array $fireControl = array(-4, 3, 3); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 12;
            if ( $powerReq == 0 ) $powerReq = 5;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 3)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 33 ;      }
}

// endof NexusHeavyCoilgun



class NexusCoilgun extends Matter{
        public array $trailColor = array(226, 26, 20);

        public ?string $name = "NexusCoilgun";
        public int|string|null $displayName = "Coilgun";
		public ?string $iconPath = "NexusCoilgun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(250, 191, 190);
        public int|float $animationExplosionScale = 0.25;
        public int $projectilespeed = 20;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 3;
		public int|float $guns = 1;
        public int $priority = 9;

        public int|float $rangePenalty = 0.33; //-1/3 hexes
        public array $fireControl = array(-4, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 3)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 33 ;      }
}// endof NexusCoilgun


class NexusLightCoilgun extends Matter{
        public array $trailColor = array(226, 26, 20);

        public ?string $name = "NexusLightCoilgun";
        public int|string|null $displayName = "Light Coilgun";
		public ?string $iconPath = "NexusLightCoilgun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(250, 191, 190);
        public int|float $animationExplosionScale = 0.25;
        public int $projectilespeed = 20;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 2;
		public int|float $guns = 1;
        public int $priority = 9;

        public int|float $rangePenalty = 0.5; // -1 per 2 hexes
        public array $fireControl = array(-4, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }
		
}// endof NexusLightCoilgun



class NexusDualSlugCannon extends Matter{
        public array $trailColor = array(11, 152, 155);

        public ?string $name = "NexusDualSlugCannon";
        public int|string|null $displayName = "Dual Slug Cannon";
		public ?string $iconPath = "NexusDualSlugCannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(189, 250, 251);
        public int|float $animationExplosionScale = 0.25;
        public int $projectilespeed = 25;
        public int|float $animationWidth = 2;
        public int $trailLength = 5;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 2;
        public int $priority = 6;

        public int $ammunition = 40; //limited number of shots

        public int|float $rangePenalty = 2; //-2 /hexes
        public array $fireControl = array(2, 4, 0); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
        
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Ignores armor, no overkill (Ballistic+Matter weapon).";
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function getDamage(?FireOrder $fireOrder): int{
            $dmg = 3;
            return $dmg;
       }

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }


        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 3 ;      }
}// endof NexusDualSlugCannon


class NexusMicroCannon extends Matter{
        public array $trailColor = array(11, 152, 155);

        public ?string $name = "NexusMicroCannon";
        public int|string|null $displayName = "Micro Cannon";
		public ?string $iconPath = "NexusMicroCannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(189, 250, 251);
        public int|float $animationExplosionScale = 0.25;
        public int $projectilespeed = 25;
        public int|float $animationWidth = 2;
        public int $trailLength = 5;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 2;
        public int $priority = 6;

        public int $ammunition = 40; //limited number of shots

        public int|float $rangePenalty = 3; //-2 /hexes
        public array $fireControl = array(2, 4, 0); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 1;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
        
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Ignores armor, no overkill (Ballistic+Matter weapon).";
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function getDamage(?FireOrder $fireOrder): int{
            $dmg = 1;
            return $dmg;
       }

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }
       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }


        public function setMinDamage(): void{     $this->minDamage = 1 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 1 ;      }
}// endof NexusDualSlugCannon



class NexusFletchletteGun extends Pulse{

        public ?string $name = "NexusFletchletteGun";
        public int|string|null $displayName = "Fletchlette Gun";
        public ?string $iconPath = "NexusFletchletteGun.png"; 		
        public string $animation = "trail";
        public int $trailLength = 12;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 9;
        public int|float $animationExplosionScale = 0.10;
        public int $rof = 2;
        public int|float $grouping = 25;
        public int|float $maxpulses = 3;
        
        public int|float|null $loadingtime = 2;
        public int|float $intercept = 2;
        public int $priority = 9; // Matter weapon
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(1, 3, 0); // fighters, <mediums, <capitals
        
        public string $damageType = "Matter"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Pulse";

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+3; }
        public function setMinDamage(): void{ $this->minDamage = 4 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 9 ; }		
		
    } // endof NexusFletchletteGun


class NexusHeavyFletchletteGun extends Pulse{

        public ?string $name = "NexusHeavyFletchletteGun";
        public int|string|null $displayName = "Heavy Fletchlette Gun";
        public ?string $iconPath = "NexusHeavyFletchletteGun.png"; 		
        public string $animation = "trail";
        public int $trailLength = 12;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 9;
        public int|float $animationExplosionScale = 0.10;
        public int $rof = 3;
        public int|float $grouping = 25;
        public int|float $maxpulses = 5;
        
        public int|float|null $loadingtime = 3;
        public int $priority = 9; // Matter weapon
        
        public int|float $rangePenalty = 0.50;
        public array $fireControl = array(0, 4, 0); // fighters, <mediums, <capitals
        
        public string $damageType = "Matter"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Pulse";

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 5;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+6; }
        public function setMinDamage(): void{ $this->minDamage = 7 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 12 ; }		
		
    } // endof NexusHeavyFletchletteGun


class NexusImpactor extends Matter{
        public array $trailColor = array(226, 26, 20);

        public ?string $name = "NexusImpactor";
        public int|string|null $displayName = "Impactor";
		public ?string $iconPath = "NexusImpactor.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(250, 191, 190);
        public int|float $animationExplosionScale = 0.25;
        public int $projectilespeed = 20;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
 
		public int|float|null $loadingtime = 1;
        public int $priority = 9;

        public int|float $rangePenalty = 0.33; //-1/3 hexes
        public array $fireControl = array(-3, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
		
}// endof NexusImpactor


    class NexusLightGaussCannon extends MatterCannon
    {
        public ?string $name = "NexusLightGaussCannon";
        public int|string|null $displayName = "Light Gauss Cannon";
		public ?string $iconPath = "NexusLightGaussCannon.png";
        public string $animation = "trail";
        public array $animationColor = array(250, 250, 190);
        public int $projectilespeed = 28;
        public int|float $animationWidth = 4;
        public int|float $animationExplosionScale = 0.20;
        public int $trailLength = 8;
        
        public int|float|null $loadingtime = 1;
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-2, 2, 1); // fighters, <mediums, <capitals 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 13 ;      }
		
    }  // endof NexusLightGaussCannon


class NexusLightMatterGun extends Matter{

        public ?string $name = "NexusLightMatterGun";
        public int|string|null $displayName = "Light Matter Gun";
        public ?string $iconPath = "NexusLightMatterGun.png"; 		
        public string $animation = "trail";
        public int $trailLength = 12;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 9;
        public int|float $animationExplosionScale = 0.10;

        public int|float|null $loadingtime = 1;
        public int $priority = 9; // Matter weapon
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(-2, 4, 0); // fighters, <mediums, <capitals
        
        public string $damageType = "Matter"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+0; }
        public function setMinDamage(): void{ $this->minDamage = 1 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 6 ; }		
		
    } // endof NexusLightMatterGun


class NexusMatterGun extends Matter{

        public ?string $name = "NexusMatterGun";
        public int|string|null $displayName = "Matter Gun";
        public ?string $iconPath = "NexusMatterGun.png"; 		
        public string $animation = "trail";
        public int $trailLength = 12;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 9;
        public int|float $animationExplosionScale = 0.10;

        public int|float|null $loadingtime = 2;
        public int $priority = 9; // Matter weapon
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-3, 4, 0); // fighters, <mediums, <capitals
        
        public string $damageType = "Matter"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+8; }
        public function setMinDamage(): void{ $this->minDamage = 9 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 17 ; }		
		
    } // endof NexusMatterGun




	/*custom Orieni fighter weapon*/
    class LightGatlingGun extends LinkedWeapon{
        public ?string $name = "LightGatlingGun";
        public int|string|null $displayName = "Light Gatling Guns";
	    public ?string $iconPath = 'pairedGatlingGun.png';
        public string $animation = "trail";
        public array $animationColor = array(250, 250, 190);
        public int $projectilespeed = 24;
        public int|float $animationWidth = 2;
        public int $trailLength = 12;
        public int|float $animationExplosionScale = 0.15;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
        public int $ammunition = 6;
	    
        
        public int|float|null $loadingtime = 1;

        public int|float $intercept = 2;
        public bool $ballisticIntercept = true;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
	    
	    public bool $noOverkill = true;
	    
	    public int $priority = 3;//equivalent of d6+4, due to Matter properties 
		
	    
	    public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!  
	 

        function __construct(int|float $startArc, int|float $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();
    
            $strippedSystem->ammunition = $this->ammunition;
           
            return $strippedSystem;
        }
        
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Ignores armor, does not overkill.";
            $this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
            $this->data["Ammunition"] = $this->ammunition;
        }


        public function getSystemArmourStandard(BaseShip $target, ShipSystem $system, TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int{
            return 0; //Matter ignores armor!
        }



        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }


       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
    
        public function getDamage(?FireOrder $fireOrder): int|float{
            $dmg = Dice::d(3, 1);
            return $dmg;
        }
        public function setMinDamage(): void{     $this->minDamage = 1;      }
        public function setMaxDamage(): void{     $this->maxDamage = 3;      }

    }






// END OF MATTER WEAPONS






// PROJECTILE WEAPONS

    class NexusLightAssaultCannon extends Weapon{
        public array $trailColor = array(190, 75, 20);

        public ?string $name = "NexusLightAssaultCannon";
        public int|string|null $displayName = "Light Assault Cannon";
		public ?string $iconPath = "NexusLightAssaultCannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 11, 11);
        public int|float $animationExplosionScale = 0.3;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 2;
        public int $trailLength = 10;

        public int|float|null $loadingtime = 2;
        public int $priority = 5;

        public int|float $rangePenalty = 0.5; 
        public array $fireControl = array(null, 1, 2); // fighters, <mediums, <capitals

	    public string $damageType = "Standard"; 
	    public string $weaponClass = "Projectile"; 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+7;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 27 ;      }
		
    }












// DUAL-MODE WEAPONS



    class NexusDefenseGun extends Weapon{
        public array $trailColor = array(190, 75, 20);

        public ?string $name = "NexusDefenseGun";
        public int|string|null $displayName = "Defense Gun";
		public ?string $iconPath = "NexusDefenseGun.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 11, 11);
        public int|float $animationExplosionScale = 0.3;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 2;
        public int $trailLength = 10;

        public int|float|null $loadingtime = 1;
        public int $priority = 4;

        public int|float $intercept = 1;

        public int|float $rangePenalty = 2; 
        public array $fireControl = array(3, 1, 0); // fighters, <mediums, <capitals

	    public string $damageType = "Standard"; 
	    public string $weaponClass = "Projectile"; 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
		
    }  //endof class NexusDefenseGun



//class NexusLightAssaultCannon extends Weapon{ 
/*Dual mode weapon based off the EA Heavy Laser-Pulse Array code*/	
/*        public $name = "NexusLightAssaultCannon";
        public $displayName = "Light Assault Cannon";
	    public $iconPath = "NexusLightAssaultCannon.png";
	
	//Unlike EA Heavy Laser-Pulse Array, the Light Assault Cannon is just
	//firing a shell with different warheads. Therefore it uses the same trail
	//animation. However, I will use different animation colors for the 
	//different modes to give visual distinction.
	public $animationArray = array(1=>'trail', 2=>'trail');
        public $animationColorArray = array(1=>array(255, 11, 11), 2=>array(124, 219, 226));
        public $animationWidthArray = array(1=>2, 2=>2);
	public $trailColor = array(190, 75, 20); //not used for Laser animation?...
        public $trailLength = 10;//not used for Laser animation?...
        public $projectilespeed = 12;//not used for Laser animation?...
        public $animationExplosionScaleArray = array(1=>0.3, 2=>2);//not used for Laser animation?...
	
	
	//actual weapons data
    public $priorityArray = array(1=>7, 2=>1);
	public $uninterceptableArray = array(1=>false, 2=>false);
	public $defaultShotsArray = array(1=>1, 2=>1); 
	
        public $loadingtimeArray = array(1=>3, 2=>3); //mode 1 should be the one with longest loading time
        public $rangePenaltyArray = array(1=>0.50, 2=>0.50);
        public $fireControlArray = array( 1=>array(null, 1, 2), 2=>array(null,1,2) ); // fighters, <mediums, <capitals 
	
	public $firingModes = array(1=>'Standard', 2=>'Flash');
	public $damageTypeArray = array(1=>'Standard', 2=>'Flash'); //indicates that this weapon does damage in Pulse mode
    	public $weaponClassArray = array(1=>'Particle', 2=>'Plasma'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	
        function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 6;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 3;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
        public function setSystemDataWindow($turn){
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Can fire as either Standard or High-Explosive (Flash) shot. ';
        }

	
        public function getDamage($fireOrder){ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 2)+7; //Standard shot
				break;
			case 2:
				return Dice::d(10, 2)+2; //High Explosive shot
				break;	
		}
	}
        public function setMinDamage(){ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 9; //Standard shot
				break;
			case 2:
				$this->minDamage = 4; //High Explosive shot
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(){
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 27; //Standard shot
				break;
			case 2:
				$this->maxDamage = 22; //High Explosive shot
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
	
} //endof class NexusLightAssaultCannon
*/

class NexusLightAssaultCannonBattery extends Weapon{ 
/*Dual mode weapon based off the EA Heavy Laser-Pulse Array code*/	
        public ?string $name = "NexusLightAssaultCannonBattery";
        public int|string|null $displayName = "Light Assault Cannon Battery";
	    public ?string $iconPath = "NexusLightAssaultCannonBattery.png";
	
	//Unlike EA Heavy Laser-Pulse Array, the Light Assault Cannon is just
	//firing a shell with different warheads. Therefore it uses the same trail
	//animation. However, I will use different animation colors for the 
	//different modes to give visual distinction.
	public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(255, 11, 11), 2=>array(124, 219, 226));
        public $animationWidthArray = array(1=>2, 2=>2);
	public array $trailColor = array(190, 75, 20); //not used for Laser animation?...
        public int $trailLength = 10;//not used for Laser animation?...
        public int $projectilespeed = 12;//not used for Laser animation?...
        public array $animationExplosionScaleArray = array(1=>0.3, 2=>2);//not used for Laser animation?...
	
	
	//actual weapons data
    public array $priorityArray = array(1=>7, 2=>1);
	public array $uninterceptableArray = array(1=>false, 2=>false);
	public array $defaultShotsArray = array(1=>1, 2=>1); 
	
        public array $loadingtimeArray = array(1=>2, 2=>2); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.50, 2=>0.50);
        public array $fireControlArray = array( 1=>array(null, 1, 2), 2=>array(null,1,2) ); // fighters, <mediums, <capitals 
	
	public array $firingModes = array(1=>'Standard', 2=>'Flash');
	public array $damageTypeArray = array(1=>'Standard', 2=>'Flash'); //indicates that this weapon does damage in Pulse mode
    	public array $weaponClassArray = array(1=>'Particle', 2=>'Plasma'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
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
			$this->data["Special"] = 'Can fire as either Standard or High-Explosive (Flash) shot. ';
        }

	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 2)+7; //Standard shot
				break;
			case 2:
				return Dice::d(10, 2)+2; //High Explosive shot
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 9; //Standard shot
				break;
			case 2:
				$this->minDamage = 4; //High Explosive shot
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 27; //Standard shot
				break;
			case 2:
				$this->maxDamage = 22; //High Explosive shot
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
	
} //endof class NexusLightAssaultCannonBattery



    class NexusAssaultCannon extends Particle{
        public array $trailColor = array(190, 75, 20);

        public ?string $name = "NexusAssaultCannon";
        public int|string|null $displayName = "Assault Cannon";
		public ?string $iconPath = "NexusAssaultCannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 11, 11);
        public int|float $animationExplosionScale = 0.3;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 2;
        public int $trailLength = 10;

        public int|float|null $loadingtime = 4;
        public int $priority = 2;  //Piercing shots go early

        public array $firingModes = array(
            1 => "Piercing"
        );
        public string $damageType = 'Piercing';
        public string $weaponClass = "Projectile"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

        public int|float $rangePenalty = 0.33; 
        public array $fireControl = array(null, 1, 2); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 5;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+24;   }
        public function setMinDamage(): void{     $this->minDamage = 26 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 44 ;      }
    }



//class NexusAssaultCannon extends Weapon{ 
/*Dual mode weapon based off the EA Heavy Laser-Pulse Array code*/	
/*        public $name = "NexusAssaultCannon";
        public $displayName = "Assault Cannon";
	    public $iconPath = "NexusAssaultCannon.png";
	
	//Unlike EA Heavy Laser-Pulse Array, the Assault Cannon is just
	//firing a shell with different warheads. Therefore it uses the same trail
	//animation. However, I will use different animation colors for the 
	//different modes to give visual distinction.
	public $animationArray = array(1=>'trail', 2=>'trail');
        public $animationColorArray = array(1=>array(255, 11, 11), 2=>array(124, 219, 226));
        public $animationWidthArray = array(1=>2, 2=>2);
	public $trailColor = array(190, 75, 20); //not used for Laser animation?...
        public $trailLength = 10;//not used for Laser animation?...
        public $projectilespeed = 12;//not used for Laser animation?...
        public $animationExplosionScaleArray = array(1=>0.3, 2=>2);//not used for Laser animation?...
	
	
	//actual weapons data
        public $priorityArray = array(1=>7, 2=>1);
	public $uninterceptableArray = array(1=>false, 2=>false);
	public $defaultShotsArray = array(1=>1, 2=>1); 
	
        public $loadingtimeArray = array(1=>4, 2=>4); //mode 1 should be the one with longest loading time
        public $rangePenaltyArray = array(1=>0.33, 2=>0.33);
        public $fireControlArray = array( 1=>array(null, 1, 2), 2=>array(null,1,2) ); // fighters, <mediums, <capitals 
	
	public $firingModes = array(1=>'Standard', 2=>'Flash');
	public $damageTypeArray = array(1=>'Standard', 2=>'Flash'); //indicates that this weapon does damage in Pulse mode
    	public $weaponClassArray = array(1=>'Particle', 2=>'Plasma'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	
        function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 8;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 5;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
        public function setSystemDataWindow($turn){
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Can fire as either Standard or High-Explosive (Flash) shot. ';
        }

	
        public function getDamage($fireOrder){ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 2)+12; //Standard shot
				break;
			case 2:
				return Dice::d(10, 2)+6; //High Explosive shot
				break;	
		}
	}
        public function setMinDamage(){ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 14; //Standard shot
				break;
			case 2:
				$this->minDamage = 8; //High Explosive shot
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(){
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 32; //Standard shot
				break;
			case 2:
				$this->maxDamage = 26; //High Explosive shot
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
	
} //endof class NexusAssaultCannon
*/



	class NexusAssaultCannonBattery extends NexusAssaultCannon {

        public ?string $name = "NexusAssaultCannonBattery";
        public int|string|null $displayName = "Assault Cannon Battery";
		public ?string $iconPath = "NexusAssaultCannonBattery.png";

        public int|float|null $loadingtime = 2;

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 16;
            if ( $powerReq == 0 ) $powerReq = 10;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		
	} //end of class NexusAsasultCannonBattery



    class NexusMedAssaultCannon extends Particle{
        public array $trailColor = array(190, 75, 20);

        public ?string $name = "NexusMedAssaultCannon";
        public int|string|null $displayName = "Medium Assault Cannon";
		public ?string $iconPath = "NexusMedAssaultCannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 11, 11);
        public int|float $animationExplosionScale = 0.3;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 2;
        public int $trailLength = 8;

        public int|float|null $loadingtime = 3;
        public int $priority = 2;  //Piercing shots go early

        public array $firingModes = array(
            1 => "Piercing"
        );
        public string $damageType = 'Piercing';
        public string $weaponClass = "Projectile"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

        public int|float $rangePenalty = 0.5; 
        public array $fireControl = array(null, 1, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+20;   }
        public function setMinDamage(): void{     $this->minDamage = 22 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40 ;      }

    } //endof class NexusMedAssaultCannon








class NexusHeavyAssaultCannon extends Weapon{ 
/*Dual mode weapon based off the EA Heavy Laser-Pulse Array code*/	
        public ?string $name = "NexusHeavyAssaultCannon";
        public int|string|null $displayName = "Heavy Assault Cannon";
	    public ?string $iconPath = "NexusHeavyAssaultCannon.png";
	
	//Unlike EA Heavy Laser-Pulse Array, the Assault Cannon is just
	//firing a shell with different warheads. Therefore it uses the same trail
	//animation. However, I will use different animation colors for the 
	//different modes to give visual distinction.
	public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(255, 11, 11), 2=>array(124, 219, 226));
        public $animationWidthArray = array(1=>3, 2=>3);
	public array $trailColor = array(190, 75, 20); //not used for Laser animation?...
        public int $trailLength = 15;//not used for Laser animation?...
        public int $projectilespeed = 12;//not used for Laser animation?...
        public array $animationExplosionScaleArray = array(1=>0.3, 2=>2);//not used for Laser animation?...
	
	
	//actual weapons data
        public array $priorityArray = array(1=>7, 2=>1);
	public array $uninterceptableArray = array(1=>false, 2=>false);
	public array $defaultShotsArray = array(1=>1, 2=>1); 
	
        public array $loadingtimeArray = array(1=>4, 2=>4); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.33, 2=>0.33);
        public array $fireControlArray = array( 1=>array(null, 1, 2), 2=>array(null,1,2) ); // fighters, <mediums, <capitals 
	
	public array $firingModes = array(1=>'Standard', 2=>'Flash');
	public array $damageTypeArray = array(1=>'Standard', 2=>'Flash'); //indicates that this weapon does damage in Pulse mode
    	public array $weaponClassArray = array(1=>'Projectile', 2=>'Plasma'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 10;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 6;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Can fire as either Standard or High-Explosive (Flash) shot. ';
        }

	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 3)+12; //Standard shot
				break;
			case 2:
				return Dice::d(10, 3)+6; //High Explosive shot
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 15; //Standard shot
				break;
			case 2:
				$this->minDamage = 9; //High Explosive shot
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 42; //Standard shot
				break;
			case 2:
				$this->maxDamage = 36; //High Explosive shot
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
	
} //endof class NexusHeavyAssaultCannon


class NexusHeavyAssaultCannonBattery extends Weapon{ 
/*Dual mode weapon based off the EA Heavy Laser-Pulse Array code*/	
        public ?string $name = "NexusHeavyAssaultCannonBattery";
        public int|string|null $displayName = "Heavy Assault Cannon Battery";
	    public ?string $iconPath = "NexusHeavyAssaultCannonBattery.png";
	
	//Unlike EA Heavy Laser-Pulse Array, the Assault Cannon is just
	//firing a shell with different warheads. Therefore it uses the same trail
	//animation. However, I will use different animation colors for the 
	//different modes to give visual distinction.
	public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(255, 11, 11), 2=>array(124, 219, 226));
        public $animationWidthArray = array(1=>3, 2=>3);
	public array $trailColor = array(190, 75, 20); //not used for Laser animation?...
        public int $trailLength = 15;//not used for Laser animation?...
        public int $projectilespeed = 12;//not used for Laser animation?...
        public array $animationExplosionScaleArray = array(1=>0.3, 2=>2);//not used for Laser animation?...
	
	
	//actual weapons data
        public array $priorityArray = array(1=>7, 2=>1);
	public array $uninterceptableArray = array(1=>false, 2=>false);
	public array $defaultShotsArray = array(1=>1, 2=>1); 
	
        public array $loadingtimeArray = array(1=>3, 2=>3); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.33, 2=>0.33);
        public array $fireControlArray = array( 1=>array(null, 1, 2), 2=>array(null,1,2) ); // fighters, <mediums, <capitals 
	
	public array $firingModes = array(1=>'Standard', 2=>'Flash');
	public array $damageTypeArray = array(1=>'Standard', 2=>'Flash'); //indicates that this weapon does damage in Pulse mode
    	public array $weaponClassArray = array(1=>'Projectile', 2=>'Plasma'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 15;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 10;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Can fire as either Standard or High-Explosive (Flash) shot. ';
        }

	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 3)+12; //Standard shot
				break;
			case 2:
				return Dice::d(10, 3)+6; //High Explosive shot
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 15; //Standard shot
				break;
			case 2:
				$this->minDamage = 9; //High Explosive shot
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 42; //Standard shot
				break;
			case 2:
				$this->maxDamage = 36; //High Explosive shot
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
} //endof class NexusHeavyAssaultCannonBattery






// END OF DUAL-MODE WEAPONS



// LASER WEAPONS


    class NexusSmallXrayLaser extends LinkedWeapon{

        public ?string $name = "NexusSmallXrayLaser";
        public ?string $iconPath = "EWLightLaserBeam.png";
        public int|string|null $displayName = "Small X-Ray Laser";
        public string $animation = "bolt";
        public array $animationColor = array(0, 150, 255);
        public int $priority = 3;
        public bool $uninterceptable = true; // This is a laser        

        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;

        public string $damageType = "Standard"; 
        public string $weaponClass = "Laser"; 
        
        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots){
//        function __construct($startArc, $endArc, $damagebonus, $nrOfShots = 2){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;

            if ($damagebonus >= 3) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 5) $this->priority++;
            if ($damagebonus >= 7) $this->priority++;
			
            if($nrOfShots === 1){
                $this->iconPath = "NexusSmallXRayLaser1.png";
            }
            if($nrOfShots >2){//no special icon for more than 3 linked weapons
                $this->iconPath = "NexusSmallXRayLaser3.png";
            }
			
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Laser. Uninterceptable. Able to intercept.';
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }

    }  // endof NexusSmallXrayLaser



    class NexusHeavyMaser extends Laser{
        public array $trailColor = array(140, 210, 255);

        public ?string $name = "NexusHeavyMaser";
        public int|string|null $displayName = "Heavy Maser";
		public ?string $iconPath = "HeavyMaser.png";
		
        public string $animation = "laser";
        public array $animationColor = array(100, 30, 15);
        public int $priority = 6;

        public int|float|null $loadingtime = 2;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(0, 4, 4); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Laser";
        public array $firingModes = array( 1 => "Standard");

        public bool $noOverkill = true;		

        public function getSystemArmourBase(BaseShip $target, ShipSystem $system, TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int|float{ //Maser treats armor as doubled
            $armour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
            $armour = $armour * 2;
            $armour = max(0,$armour);
            return $armour;
        }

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

        public function setSystemDataWindow(int|float|null $turn): void{
            $this->data["Special"] = "<br>Armor is doubled, and damage from turn of firing doubled for criticals/dropout rolls.";
            $this->data["Special"] .= "<br>Forces a critical roll even if armor is not penetrated.";
			$this->data["Special"] .= "<br>Forces critical on any system or fighter hit, even if Maser does not penetrate armor.";
			$this->data["Special"] .= "<br>No overkill damage.";
            parent::setSystemDataWindow($turn);
        }

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor
		$system->critRollMod+=max(0, ($damage-$armour)); //+twice damage to all critical/dropout rolls on system hit this turn
		$system->forceCriticalRoll = true;
	} //endof function onDamagedSystem

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 4)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 44 ;      }  
		
    }  //endof NexusHeavyMaser
	




    class NexusLightMaser extends Laser{
        public array $trailColor = array(140, 210, 255);

        public ?string $name = "NexusLightMaser";
        public int|string|null $displayName = "Light Maser";
		public ?string $iconPath = "LightMaser.png";
		
        public string $animation = "laser";
        public array $animationColor = array(100, 30, 15);
        public int $priority = 2;

        public int|float|null $loadingtime = 1;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(4, 1, 1); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Laser";
        public array $firingModes = array( 1 => "Standard");

        public bool $noOverkill = true;		

        public function getSystemArmourBase(BaseShip $target, ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null){ //Maser treats armor as doubled
            $armour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
            $armour = $armour * 2;
            $armour = max(0,$armour);
            return $armour;
        }

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 4;
            }
            if ( $powerReq == 0 ){
                $powerReq = 2;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            $this->data["Special"] = "<br>Armor is doubled, and damage from turn of firing doubled for criticals/dropout rolls.";
            $this->data["Special"] .= "<br>Forces a critical roll even if armor is not penetrated.";
			$this->data["Special"] .= "<br>Forces critical on any system or fighter hit, even if Maser does not penetrate armor.";
			$this->data["Special"] .= "<br>No overkill damage.";
            parent::setSystemDataWindow($turn);
        }

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor
		$system->critRollMod+=max(0, ($damage-$armour)); //+twice damage to all critical/dropout rolls on system hit this turn
		$system->forceCriticalRoll = true;
	} //endof function onDamagedSystem

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+1;   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 11 ;      }  
		
    }  //endof NexusLightMaser





    class NexusPointDefenseLaser extends Weapon{
        public ?string $name = "NexusPointDefenseLaser";
        public int|string|null $displayName = "Point Defense Laser";
        public ?string $iconPath = "NexusPointDefenseLaser.png"; 
        public array $animationColor = array(255, 30, 30);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.45;
        public int $projectilespeed = 17;
        public int|float $animationWidth = 25;
        public int $trailLength = 25;
        public int $priority = 3; //light Standard weapons
        public bool $uninterceptable = true; // This is a laser

        public int|float|null $loadingtime = 1;

        public int|float $intercept = 1;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 1;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+0; }
        public function setMinDamage(): void{ $this->minDamage = 1 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 10 ; }

    } //endof class NexusPointDefenseLaser


    class NexusTwinXRayLaser extends Weapon{
        public ?string $name = "NexusTwinXRayLaser";
        public int|string|null $displayName = "Twin X-Ray Laser";
        public ?string $iconPath = "NexusTwinXRayLaser.png"; 
        public array $animationColor = array(0, 150, 255);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.45;
        public int $projectilespeed = 17;
        public int|float $animationWidth = 25;
        public int $trailLength = 25;
        public int $priority = 5; //light Standard weapons
		public int|float $guns = 2;
		public bool $uninterceptable = true; // This is a laser

        public int|float|null $loadingtime = 1;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(0, 2, 3); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 2)+4; }
        public function setMinDamage(): void{ $this->minDamage = 6 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 16 ; }

    } //endof class NexusTwinXRayLaser


    class NexusDualXRayLaser extends Weapon{
        public ?string $name = "NexusDualXRayLaser";
        public int|string|null $displayName = "Dual X-Ray Laser";
        public ?string $iconPath = "NexusDualXRayLaser.png"; 
        public array $animationColor = array(0, 150, 255);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.45;
        public int $projectilespeed = 17;
        public int|float $animationWidth = 25;
        public int $trailLength = 25;
        public int $priority = 4; //light Standard weapons
		public int|float $guns = 2;
        public bool $uninterceptable = true; // This is a laser

        public int|float|null $loadingtime = 1;


        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+6; }
        public function setMinDamage(): void{ $this->minDamage = 7 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 13 ; }

    } //endof class NexusDualXRayLaser


    class NexusLightXRayLaser extends Weapon{
        public ?string $name = "NexusLightXRayLaser";
        public int|string|null $displayName = "Light X-Ray Laser";
        public ?string $iconPath = "NexusLightXRayLaser.png"; 
        public array $animationColor = array(0, 150, 255);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.45;
        public int $projectilespeed = 17;
        public int|float $animationWidth = 25;
        public int $trailLength = 25;
        public int $priority = 4; 
        public bool $uninterceptable = true; // This is a laser

        public int|float|null $loadingtime = 1;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(4, 2, 1); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+6; }
        public function setMinDamage(): void{ $this->minDamage = 7 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 12 ; }

    } //endof class NexusLightXRayLaser
	
	
    class NexusXRayLaser extends Weapon{
        public ?string $name = "NexusXRayLaser";
        public int|string|null $displayName = "X-Ray Laser";
        public ?string $iconPath = "NexusXRayLaser.png"; 
        public array $animationColor = array(0, 150, 255);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.45;
        public int $projectilespeed = 17;
        public int|float $animationWidth = 25;
        public int $trailLength = 25;
        public int $priority = 5; 
        public bool $uninterceptable = true; // This is a laser

        public int|float|null $loadingtime = 2;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-1, 1, 3); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+10; }
        public function setMinDamage(): void{ $this->minDamage = 11 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 16 ; }

    } //endof class NexusXRayLaser	
	

    class NexusHeavyXRayLaser extends Weapon{
        public ?string $name = "NexusHeavyXRayLaser";
        public int|string|null $displayName = "Heavy X-Ray Laser";
        public ?string $iconPath = "NexusHeavyXRayLaser.png"; 
        public array $animationColor = array(0, 150, 255);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.45;
        public int $projectilespeed = 17;
        public int|float $animationWidth = 25;
        public int $trailLength = 25;
        public int $priority = 6;
        public bool $uninterceptable = true; // This is a laser

        public int|float|null $loadingtime = 2;

        public int|float $rangePenalty = 0.50;
        public array $fireControl = array(-3, 2, 3); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 2)+12; }
        public function setMinDamage(): void{ $this->minDamage = 14 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 24 ; }

    } //endof class NexusHeavyXRayLaser

	

    class NexusLightChemicalLaser extends Laser{
        public ?string $name = "NexusLightChemicalLaser";
        public int|string|null $displayName = "Light Chemical Laser";
        public ?string $iconPath = "NexusLightChemicalLaser.png"; 		
        public string $animation = "laser";
        public array $animationColor = array(220, 60, 120);
//        public $animationWidth = 5;
//        public $animationWidth2 = 0.5;
        public int $priority = 8;

        public int|float|null $loadingtime = 2;

        public int $raking = 8;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(-2, 1, 1); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+3; }
        public function setMinDamage(): void{ $this->minDamage = 5 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 23 ; }
    } // endof NexusLightChemicalLaser
	
	
	class NexusMediumChemicalLaser extends Laser{
        public ?string $name = "NexusMediumChemicalLaser";
        public int|string|null $displayName = "Medium Chemical Laser";
        public ?string $iconPath = "NexusMediumChemicalLaser.png"; 		
        public string $animation = "laser";
        public array $animationColor = array(220, 60, 120);
//        public $animationWidth = 5;
//        public $animationWidth2 = 0.5;
        public int $priority = 8;

        public int|float|null $loadingtime = 3;

        public int $raking = 8;

        public int|float $rangePenalty = 0.66;
        public array $fireControl = array(-4, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 3)+4; }
        public function setMinDamage(): void{ $this->minDamage = 7 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 34 ; }

    } // endof NexusMediumChemicalLaser


//fighter mounted variant//
	class NexusMedChemicalLaserFtr extends Laser{
        public ?string $name = "NexusMedChemicalLaserFtr";
        public int|string|null $displayName = "Medium Chemical Laser";
        public ?string $iconPath = "NexusMediumChemicalLaser.png"; 		
        public string $animation = "laser";
        public array $animationColor = array(220, 60, 120);
//        public $animationWidth = 5;
//        public $animationWidth2 = 0.5;
        public int $ammunition = 6;
        public int $priority = 8;

        public int|float|null $loadingtime = 3;

        public int $raking = 8;

        public int|float $rangePenalty = 0.66;
        public array $fireControl = array(-4, 0, 0); // fighters, <mediums, <capitals

		function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Scores damage in raking (8).";
            $this->data["Ammunition"] = $this->ammunition;
		}

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 3)+4; }
        public function setMinDamage(): void{ $this->minDamage = 7 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 34 ; }

		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->data = $this->data;
            $strippedSystem->ammunition = $this->ammunition;

			return $strippedSystem;
		}

    } // endof NexusMedChemicalLaserFtr



    class NexusHeavyChemicalLaser extends Laser{
        public ?string $name = "NexusHeavyChemicalLaser";
        public int|string|null $displayName = "Heavy Chemical Laser";
        public ?string $iconPath = "NexusHeavyChemicalLaser.png"; 		
        public string $animation = "laser";
        public array $animationColor = array(220, 60, 120);
//        public $animationWidth = 5;
//        public $animationWidth2 = 0.5;
        public int $priority = 8;

        public int|float|null $loadingtime = 4;

        public int $raking = 8;

        public int|float $rangePenalty = 0.50;
        public array $fireControl = array(-6, 2, 2); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 4)+6; }
        public function setMinDamage(): void{ $this->minDamage = 10 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 46 ; }
    } // endof NexusHeavyChemicalLaser


    class NexusLightLaserCutter extends Laser{
     
        public ?string $name = "NexusLightLaserCutter";
        public int|string|null $displayName = "Light Laser Cutter";  
	    public ?string $iconPath = "NexusLightLaserCutter.png";
	    
        public string $animation = "laser";
        public array $animationColor = array(255, 91, 91);
//        public $animationExplosionScale = 0.16;
//        public $animationWidth = 3;
//        public $animationWidth2 = 0.3;
        public int $priority = 8;
        
        public int|float|null $loadingtime = 2;
        
        public int $raking = 6;
        
        public int|float $rangePenalty = 1; //-1 / hexes
        public array $fireControl = array(1, 1, 1); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 4;
            }
            if ( $powerReq == 0 ){
                $powerReq = 3;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 24 ;      }
    } //endof NexusLightLaserCutter


    class NexusHeavyLaserCutter extends Laser{
     
        public ?string $name = "NexusHeavyLaserCutter";
        public int|string|null $displayName = "Heavy Laser Cutter";  
	    public ?string $iconPath = "NexusHeavyLaserCutter.png";
	    
        public string $animation = "laser";
        public array $animationColor = array(255, 91, 91);
//        public $animationExplosionScale = 0.16;
//        public $animationWidth = 3;
//        public $animationWidth2 = 0.3;
        public int $priority = 8;
        
        public int|float|null $loadingtime = 4;
        
        public int $raking = 6;
        
        public int|float $rangePenalty = 0.5; //-1/2 hexes
        public array $fireControl = array(-2, 1, 3); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 8;
            }
            if ( $powerReq == 0 ){
                $powerReq = 5;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 5)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 54 ;      }
    } //endof NexusHeavyLaserCutter



    class NexusInterceptLaser extends Weapon{
        public ?string $name = "NexusInterceptLaser";
        public int|string|null $displayName = "Intercept Laser";
        public ?string $iconPath = "NexusInterceptLaser.png"; 
        public array $animationColor = array(255, 30, 30);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.45;
        public int $projectilespeed = 17;
        public int|float $animationWidth = 25;
        public int $trailLength = 25;
        public int $priority = 3; //light Standard weapons
        public int|float $intercept = 2; 
        public int|float|null $loadingtime = 1;
        public bool $uninterceptable = true; // This is a laser

        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 0, 0); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+1; }
        public function setMinDamage(): void{ $this->minDamage = 2 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 11 ; }

    } //endof class NexusInterceptLaser


    class NexusDualInterceptLaser extends Weapon{
        public ?string $name = "NexusDualInterceptLaser";
        public int|string|null $displayName = "Dual Intercept Laser";
        public ?string $iconPath = "NexusDualInterceptLaser.png"; 
        public array $animationColor = array(255, 30, 30);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.45;
        public int $projectilespeed = 17;
        public int|float $animationWidth = 25;
        public int $trailLength = 25;
        public int $priority = 3; //light Standard weapons
        public int|float $intercept = 2; 
        public int|float|null $loadingtime = 1;
		public int|float $guns = 2;
        public bool $uninterceptable = true; // This is a laser

        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 0, 0); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+1; }
        public function setMinDamage(): void{ $this->minDamage = 2 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 11 ; }

    } //endof class NexusDualInterceptLaser


    class NexusLargeDefenseLaser extends Laser{ 
        public ?string $name = "NexusLargeDefenseLaser";
        public int|string|null $displayName = "Large Defense Laser";
        public string $animation = "laser";
        public int|float $animationExplosionScale = 0.1;
        public array $animationColor = array(255, 58, 31);
        public int|float $animationWidth = 3;
        public int|float $animationWidth2 = 0.2;
	    public ?string $iconPath = "NexusLargeDefenseLaser.png";

        public int|float $intercept = 2;
        public bool $freeintercept = true; //can intercept fire directed at different unit
        public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal
        public int|float|null $loadingtime = 2;

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(3, 2, 2); // fighters, <mediums, <capitals
        public int $priority = 4; //light Standard 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 2;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Uninterceptable. May intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 3 hexes.";
		}
		
		public function canFreeInterceptShot(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
			//target must be within 3 hexes
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 3) return false;
			
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
		}

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 13 ;      }
    }	//endof class NexusLargeDefenseLaser





    class NexusLaserSpear extends LaserLance{

        public ?string $name = "NexusLaserSpear";
        public int|string|null $displayName = "Laser Spear";
	    public ?string $iconPath = "NexusLaserSpear.png";
        public string $animation = "laser";
        public array $animationColor = array(64, 123, 168);
//        public $animationWidth = 3;
//        public $animationWidth2 = 0.3;
        public int $priority = 8;
        public array $priorityArray = array(1=>8, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

        public int|float|null $loadingtime = 3;
        public bool $overloadable = false;

        public int $raking = 10;

            public array $firingModes = array(
                1 => "Raking",
                2 => "Piercing"
            );
        
            public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
            public array $fireControlArray = array( 1=>array(-5, 2, 3), 2=>array(null,-1,-1) ); //Raking and Piercing mode

        public int|float $rangePenalty = 0.66;

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 3;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 3)+3; }
        public function setMinDamage(): void{ $this->minDamage = 6 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 33 ; }
		
    }  // endof class NexusLaserSpear

    class NexusHeavyLaserSpear extends LaserLance{

        public ?string $name = "NexusHeavyLaserSpear";
        public int|string|null $displayName = "Heavy Laser Spear";
	    public ?string $iconPath = "NexusHeavyLaserSpear.png";
        public string $animation = "laser";
        public array $animationColor = array(64, 123, 168);
//        public $animationWidth = 3;
//        public $animationWidth2 = 0.3;
        public int $priority = 8;
        public array $priorityArray = array(1=>8, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

        public int|float|null $loadingtime = 4;
        public bool $overloadable = false;

        public int $raking = 10;

            public array $firingModes = array(
                1 => "Raking",
                2 => "Piercing"
            );
        
            public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
            public array $fireControlArray = array( 1=>array(-5, 2, 3), 2=>array(null,-1,-1) ); //Raking and Piercing mode

        public int|float $rangePenalty = 0.66;

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 4;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 4)+4; }
        public function setMinDamage(): void{ $this->minDamage = 8 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 44 ; }
		
    }  // endof class NexusHeavyLaserSpear


    class NexusIndustrialLaser extends Laser{
     
        public ?string $name = "NexusIndustrialLaser";
        public int|string|null $displayName = "Industrial Laser";  
	    public ?string $iconPath = "NexusIndustrialLaser.png";
	    
        public string $animation = "laser";
        public array $animationColor = array(255, 91, 91);
//        public $animationExplosionScale = 0.16;
//        public $animationWidth = 3;
//        public $animationWidth2 = 0.3;
        public int $priority = 7;
        
        public int|float|null $loadingtime = 3;
        
        public int $raking = 6;
        
        public int|float $rangePenalty = 0.66; //-2 / 3 hexes
        public array $fireControl = array(-3, 0, 2); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 6;
            }
            if ( $powerReq == 0 ){
                $powerReq = 3;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 36 ;      }
    } //endof NexusIndustrialLaser



    class NexusLightIndustrialLaser extends Laser{
     
        public ?string $name = "NexusLightIndustrialLaser";
        public int|string|null $displayName = "Light Industrial Laser";  
	    public ?string $iconPath = "NexusLightIndustrialLaser.png";
	    
        public string $animation = "laser";
        public array $animationColor = array(255, 91, 91);
//        public $animationExplosionScale = 0.16;
//        public $animationWidth = 3;
//        public $animationWidth2 = 0.3;
        public int $priority = 7;
        
        public int|float|null $loadingtime = 2;
        
        public int $raking = 6;
        
        public int|float $rangePenalty = 1.0; //-1 / hex
        public array $fireControl = array(-3, 0, 2); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 4;
            }
            if ( $powerReq == 0 ){
                $powerReq = 2;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 24 ;      }

    } //endof NexusLightIndustrialLaser




// END OF LASER WEAPONS



// PLASMA WEAPONS


class NexusLightMagGun extends Plasma{
	public ?string $name = "NexusLightMagGun";
	public int|string|null $displayName = "Light Mag Gun";
	public string $animation = "bolt";
	public array $animationColor = array(255, 105, 0);

	public int $priority = 2;
		        
	public int|float|null $loadingtime = 3;
			
	public int|float $rangePenalty = 1;
	public array $fireControl = array(null, 2, 6); // fighters, <=mediums, <=capitals 

	public string $damageType = "Flash"; 
	public string $weaponClass = "Plasma"; 
	public array $firingModes = array( 1 => "Flash"); 

	
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}
	
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
	}
		
	public function getDamage(?FireOrder $fireOrder): int|float{   
		return Dice::d(10,4)+10;   
	}
	public function setMinDamage(): void{     $this->minDamage = 14;      }
	public function setMaxDamage(): void{     $this->maxDamage = 50;      }
}//endof class MagGun




class NexusLightPlasmaGun extends Plasma{
    	public ?string $name = "NexusLightPlasmaGun";
        public int|string|null $displayName = "Light Plasma Gun";
		public ?string $iconPath = "NexusLightPlasmaaGun.png";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
    	public array $trailColor = array(75, 250, 90);
    	public int $projectilespeed = 15;
        public int|float $animationWidth = 5;
    	public int|float $animationExplosionScale = 0.30;
    	public int $trailLength = 20;
    	public int|float $rangeDamagePenalty = 0.5;
    		        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 2;
        public array $fireControl = array(-3, 1, 2); // fighters, <=mediums, <=capitals 


        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 3;
            }
            if ( $powerReq == 0 ){
                $powerReq = 1;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 1)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 /*- $this->dp*/;      }

}  // endof NexusLightPlasmaGun


class NexusMediumPlasmaGun extends Plasma{
    	public ?string $name = "NexusMediumPlasmaGun";
        public int|string|null $displayName = "Medium Plasma Gun";
		public ?string $iconPath = "NexusLightPlasmaaGun.png";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
    	public array $trailColor = array(75, 250, 90);
    	public int $projectilespeed = 15;
        public int|float $animationWidth = 5;
    	public int|float $animationExplosionScale = 0.30;
    	public int $trailLength = 20;
    	public int|float $rangeDamagePenalty = 0.5;
    		        
        public int|float|null $loadingtime = 2;
			
        public int|float $rangePenalty = 1.5;
        public array $fireControl = array(-4, 1, 2); // fighters, <=mediums, <=capitals 


        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 4;
            }
            if ( $powerReq == 0 ){
                $powerReq = 2;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 /*- $this->dp*/;      }

}  // endof NexusMediumPlasmaGun



class NexusHeavyPlasmaGun extends Plasma{
    	public ?string $name = "NexusHeavyPlasmaGun";
        public int|string|null $displayName = "Heavy Plasma Gun";
		public ?string $iconPath = "NexusHeavyPlasmaaGun.png";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
    	public array $trailColor = array(75, 250, 90);
    	public int $projectilespeed = 15;
        public int|float $animationWidth = 5;
    	public int|float $animationExplosionScale = 0.30;
    	public int $trailLength = 20;
    	public int|float $rangeDamagePenalty = 0.5;
    		        
        public int|float|null $loadingtime = 3;
			
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-5, 1, 2); // fighters, <=mediums, <=capitals 


        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 6;
            }
            if ( $powerReq == 0 ){
                $powerReq = 4;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,3)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 7 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 34 /*- $this->dp*/;      }

}  // endof NexusHeavyPlasmaGun




class NexusChargedPlasmaGun extends Plasma{
    	public ?string $name = "NexusChargedPlasmaGun";
        public int|string|null $displayName = "Charged Plasma Gun";
		public ?string $iconPath = "NexusChargedPlasmaGun.png";
		
    	public array $trailColor = array(75, 250, 90);
        public string $animation = "ball";
        public array $animationColor = array(75, 250, 90);
    	public int $projectilespeed = 10;
        public int|float $animationWidth = 4;
    	public int|float $animationExplosionScale = 0.9;
    	public int $trailLength = 8;
    	public int|float $rangeDamagePenalty = 0.33;
		public int|float $intercept = 0;

		public $rangeDamagePenaltyHCPG = 0.33;  // -1 / 3 hexes, but only after 6 hexes!

		public int $priority = 1; //Flash weapon
		
		public $addedDice;

        public int|float|null $loadingtime = 2;

		public int|bool $boostable = true;
        public $boostEfficiency = 3;
        public ?int $maxBoostLevel = 1;
			
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(null, 2, 3); // fighters, <=mediums, <=capitals 
		
		public string $damageType = "Flash"; 
		public string $weaponClass = "Plasma"; 		

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

// Code using Gravitic Pulsar to obtain cooldown due to boosting weapon
	public function setSystemDataWindow(int|float|null $turn): void{
            $boost = $this->getExtraDicebyBoostlevel($turn);            
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
//original                $this->data["Special"] .= '<br>';
                $this->data["Special"] = '<br>';
            } 
		$this->data["Special"] .= "Plasma weapon. Armor treated as half.";
		$this->data["Special"] .= "<br>Loses -1 damage per 3 hexes after the first 10 hexes.";
		$this->data["Special"] .= "<br>+3 power = +2d10 damage and 1 turn cooldown.";
//		$this->data["Special"] .= "<br>+4 power = +d10 damage and 2 turns cooldown.";
		$this->data["Boostlevel"] = $boost;
		$this->normalload = $this->loadingtime;
		parent::setSystemDataWindow($turn);		
	}

        private function getExtraDicebyBoostlevel($turn): int{
            $add = 0;
            switch($this->getBoostLevel($turn)){
                case 1:
                    $add = 2;
                    break;
//                case 2:
//                    $add = 2;
//                    break;
                default:
                    break;
            }
            return $add;
        }

	protected function applyCooldown(TacGamedata $gamedata): void{
		$currBoostlevel = $this->getBoostLevel($gamedata->turn);
		//if boosted, cooldown (1 or 2 tuns)
		if($currBoostlevel > 0){
			$cooldownLength = $currBoostlevel ;
			$finalTurn = $gamedata->turn + $cooldownLength;
			$crit = new ForcedOfflineForTurns(-1, $this->unit->id, $this->id, "ForcedOfflineForTurns", $gamedata->turn, $finalTurn);
			$crit->updated = true;
			$this->criticals[] =  $crit;
		} 
	}

         private function getBoostLevel($turn): int{
            $boostLevel = 0;
            foreach ($this->power as $i){
                if ($i->turn != $turn){
                   continue;
                }
//                if ($i->type == 2){
//                    $boostLevel += $i->amount;
//                }
            }
            return $boostLevel;
        }

// Variable damage reduction with range from the Descari Plasma Bolter

	//skip first 10 hexes when calculating the damage modifier
	protected function getDamageMod($damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata)
	{
		parent::getDamageMod($damage, $shooter, $target, $pos, $gamedata);
					if ($pos != null) {
					$sourcePos = $pos;
					} 
					else {
					$sourcePos = $shooter->getHexPos();
					}
			$dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);				
			if ($dis <= 10) {
				$damage -= 0;
				}
			else {
				$damage -= round(($dis - 10) * $this->rangeDamagePenaltyHCPG * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		

// Code for adding extra dice of damage. Based on Fusion Agitator
        public function getDamage(?FireOrder $fireOrder): int|float{
            $add = $this->getExtraDicebyBoostlevel($fireOrder->turn);
            $dmg = Dice::d(10, (2 + $add))+4;
            return $dmg;
        }

		public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
			parent::fire($gamedata, $fireOrder);
			$this->applyCooldown($gamedata);
		}

        public function getAvgDamage(): int|float{
            $this->setMinDamage();
            $this->setMaxDamage();

            $min = $this->minDamage;
            $max = $this->maxDamage;
            $avg = round(($min+$max)/2);
            return $avg;
        }
		
        public function setMinDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
            $this->minDamage = 2 + ($boost * 1) + 4;
        }   

        public function setMaxDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
            $this->maxDamage = 20 + ($boost * 10) + 4;
        }  

}  // endof NexusChargedPlasmaGun




class NexusHeavyChargedPlasmaGun extends Plasma{
    	public ?string $name = "NexusHeavyChargedPlasmaGun";
        public int|string|null $displayName = "Heavy Charged Plasma Gun";
		public ?string $iconPath = "NexusHeavyChargedPlasmaGun.png";
		
    	public array $trailColor = array(75, 250, 90);
        public string $animation = "ball";
        public array $animationColor = array(75, 250, 90);
    	public int $projectilespeed = 10;
        public int|float $animationWidth = 5;
    	public int|float $animationExplosionScale = 1;
    	public int $trailLength = 10;
    	public int|float $rangeDamagePenalty = 0.5;
		public int|float $intercept = 0;

		public $rangeDamagePenaltyHCPG = 0.5;  // -1 / 2 hexes, but only after 10 hexes!

		public int $priority = 1; //Flash weapon
		
		public $addedDice;

        public int|float|null $loadingtime = 3;

		public int|bool $boostable = true;
        public $boostEfficiency = 3;
        public ?int $maxBoostLevel = 2;
			
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(null, 2, 3); // fighters, <=mediums, <=capitals 
		
		public string $damageType = "Flash"; 
		public string $weaponClass = "Plasma"; 		

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

// Code using Gravitic Pulsar to obtain cooldown due to boosting weapon
	public function setSystemDataWindow(int|float|null $turn): void{
            $boost = $this->getExtraDicebyBoostlevel($turn);            
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
//original                $this->data["Special"] .= '<br>';
                $this->data["Special"] = '<br>';
            } 
		$this->data["Special"] .= "Plasma weapon. Armor treated as half.";
		$this->data["Special"] .= "<br>Loses -1 damage per 2 hexes after the first 10 hexes.";
		$this->data["Special"] .= "<br>+3 power = +1d10 damage and 1 turn cooldown.";
		$this->data["Special"] .= "<br>+6 power = +2d10 damage and 2 turns cooldown.";
		$this->data["Boostlevel"] = $boost;
		$this->normalload = $this->loadingtime;
		parent::setSystemDataWindow($turn);		
	}

        private function getExtraDicebyBoostlevel($turn): int{
            $add = 0;
            switch($this->getBoostLevel($turn)){
                case 1:
                    $add = 1;
                    break;
                case 2:
                    $add = 2;
                    break;
                default:
                    break;
            }
            return $add;
        }

	protected function applyCooldown(TacGamedata $gamedata): void{
		$currBoostlevel = $this->getBoostLevel($gamedata->turn);
		//if boosted, cooldown (1 or 2 tuns)
		if($currBoostlevel > 0){
			$cooldownLength = $currBoostlevel ;
			$finalTurn = $gamedata->turn + $cooldownLength;
			$crit = new ForcedOfflineForTurns(-1, $this->unit->id, $this->id, "ForcedOfflineForTurns", $gamedata->turn, $finalTurn);
			$crit->updated = true;
			$this->criticals[] =  $crit;
		} 
	}

         private function getBoostLevel($turn){
            $boostLevel = 0;
            foreach ($this->power as $i){
                if ($i->turn != $turn){
                   continue;
                }
                if ($i->type == 2){
                    $boostLevel += $i->amount;
                }
            }
            return $boostLevel;
        }

// Variable damage reduction with range from the Descari Plasma Bolter

	//skip first 10 hexes when calculating the damage modifier
	protected function getDamageMod($damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata)
	{
		parent::getDamageMod($damage, $shooter, $target, $pos, $gamedata);
					if ($pos != null) {
					$sourcePos = $pos;
					} 
					else {
					$sourcePos = $shooter->getHexPos();
					}
			$dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);				
			if ($dis <= 10) {
				$damage -= 0;
				}
			else {
				$damage -= round(($dis - 10) * $this->rangeDamagePenaltyHCPG * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		

// Code for adding extra dice of damage. Based on Fusion Agitator
        public function getDamage(?FireOrder $fireOrder): int|float{
            $add = $this->getExtraDicebyBoostlevel($fireOrder->turn);
            $dmg = Dice::d(10, (2 + $add))+4;
            return $dmg;
        }

		public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
			parent::fire($gamedata, $fireOrder);
			$this->applyCooldown($gamedata);
		}

        public function getAvgDamage(): int|float{
            $this->setMinDamage();
            $this->setMaxDamage();

            $min = $this->minDamage;
            $max = $this->maxDamage;
            $avg = round(($min+$max)/2);
            return $avg;
        }
		
        public function setMinDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
            $this->minDamage = 2 + ($boost * 1) + 4;
        }   

        public function setMaxDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
            $this->maxDamage = 20 + ($boost * 10) + 4;
        }  

}  // endof NexusHeavyChargedPlasmaGun



    class NexusEarlyPlasmaWave extends Torpedo{
        public ?string $name = "NexusEarlyPlasmaWave";
        public int|string|null $displayName = "Early Plasma Wave";
        public ?string $iconPath = "plasmaWaveTorpedo.png";
        public int|float $range = 20;
        public int|float|null $loadingtime = 3;
        
        public string $weaponClass = "Plasma"; //deals Plasma, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Flash"; 
        
        public array $fireControl = array(null, 0, 2); // fighters, <mediums, <capitals 
        
        public array $trailColor = array(75, 230, 90);
        public string $animation = "torpedo";
        public array $animationColor = array(75, 230, 90);
        public int|float $animationExplosionScale = 0.3;
        public int $projectilespeed = 11;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;
        public int $priority = 1; //Flash! should strike first (?)
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 7;
            }
            if ( $powerReq == 0 ){
                $powerReq = 4;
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
        
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20;      }
    
    }//endof class NexusEarlyPlasmaWave




    class NexusRangedEarlyPlasmaWave extends Torpedo{
		// for bases and OSATs
        public ?string $name = "NexusRangedEarlyPlasmaWave";
        public int|string|null $displayName = "Ranged Early Plasma Wave";
        public ?string $iconPath = "plasmaWaveTorpedo.png";
        public int|float $range = 40;
        public int|float|null $loadingtime = 3;
        
        public string $weaponClass = "Plasma"; //deals Plasma, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Flash"; 
        
        public array $fireControl = array(null, 0, 2); // fighters, <mediums, <capitals 
        
        public array $trailColor = array(75, 230, 90);
        public string $animation = "torpedo";
        public array $animationColor = array(75, 230, 90);
        public int|float $animationExplosionScale = 0.3;
        public int $projectilespeed = 11;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;
        public int $priority = 1; //Flash! should strike first (?)
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 7;
            }
            if ( $powerReq == 0 ){
                $powerReq = 4;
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
        
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20;      }
    
    }//endof class NexusRangedEarlyPlasmaWave



    class NexusRangedPlasmaWave extends Torpedo{
        public ?string $name = "NexusRangedPlasmaWave";
        public int|string|null $displayName = "Ranged Plasma Wave";
        public ?string $iconPath = "plasmaWaveTorpedo.png";
        public int|float $range = 60;
        public int|float|null $loadingtime = 3;
        
        public string $weaponClass = "Plasma"; //deals Plasma, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Flash"; 
        
        public array $fireControl = array(null, 0, 2); // fighters, <mediums, <capitals 
        
        public array $trailColor = array(75, 230, 90);
        public string $animation = "torpedo";
        public array $animationColor = array(75, 230, 90);
        public int|float $animationExplosionScale = 0.3;
        public int $projectilespeed = 11;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;
        public int $priority = 1; //Flash! should strike first (?)
        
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3);   }
        public function setMinDamage(): void{     $this->minDamage = 3;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30;      }
    
    }//endof class NexusRangedPlasmaWave



class NexusHeavyEnhPlasma extends Plasma{
	public ?string $name = "NexusHeavyEnhPlasma";
	public int|string|null $displayName = "Heavy Enhanced Plasma";
	public ?string $iconPath = "NexusHeavyEnhPlasma.png";
	public int $priority = 6;
	
	public int|float $rangeDamagePenalty = 0;
	public int|float $rangeDamagePenaltyPBolter = 0.5;
	public int|float|null $loadingtime = 3;
	public int|float $rangePenalty = 0.5;
	public array $fireControl = array(-4, 1, 3);


		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
				if ( $maxhealth == 0 ) $maxhealth = 9;
				if ( $powerReq == 0 ) $powerReq = 5;
				parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

	protected function getDamageMod(int|float|null $damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata): int|float
	{
		parent::getDamageMod($damage, $shooter, $target, $pos, $gamedata);
					if ($pos != null) {
					$sourcePos = $pos;
					} 
					else {
					$sourcePos = $shooter->getHexPos();
					}
			$dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);				
			if ($dis <= 12) {
				$damage -= 0;
				}
			else {
				$damage -= round(($dis - 12) * $this->rangeDamagePenaltyPBolter * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		
	
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "No range damage penalty up to a distance of 12 hexes.";
			$this->data["Special"] .= "<br>After 12 hexes, damage reduced by 0.5 per hex.";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 12 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30 ;      }
    

}// End of class NexusHeavyEnhPlasma	




class NexusMedEnhPlasma extends Plasma{
	public ?string $name = "NexusMedEnhPlasma";
	public int|string|null $displayName = "Medium Enhanced Plasma";
	public ?string $iconPath = "NexusMediumEnhPlasma.png";
	public int $priority = 5;
	
	public int|float $rangeDamagePenalty = 0;
	public int|float $rangeDamagePenaltyPBolter = 0.66;
	public int|float|null $loadingtime = 2;
	public int|float $rangePenalty = 0.66;
	public array $fireControl = array(-4, 1, 3);


		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
				if ( $maxhealth == 0 ) $maxhealth = 6;
				if ( $powerReq == 0 ) $powerReq = 4;
				parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

	protected function getDamageMod(int|float|null $damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata): int|float
	{
		parent::getDamageMod($damage, $shooter, $target, $pos, $gamedata);
					if ($pos != null) {
					$sourcePos = $pos;
					} 
					else {
					$sourcePos = $shooter->getHexPos();
					}
			$dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);				
			if ($dis <= 7) {
				$damage -= 0;
				}
			else {
				$damage -= round(($dis - 7) * $this->rangeDamagePenaltyPBolter * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		
	
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "No range damage penalty up to a distance of 7 hexes.";
			$this->data["Special"] .= "<br>After 7 hexes, damage reduced by 0.66 per hex.";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+7;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 27 ;      }
    

}// End of class NexusLightEnhPlasma	




class NexusLightEnhPlasma extends Plasma{
	public ?string $name = "NexusLightEnhPlasma";
	public int|string|null $displayName = "Light Enhanced Plasma";
	public ?string $iconPath = "NexusLightEnhPlasma.png";
	public int $priority = 4;
	
	public int|float $rangeDamagePenalty = 0;
	public int|float $rangeDamagePenaltyPBolter = 1;
	public int|float|null $loadingtime = 1;
	public int|float $rangePenalty = 1;
	public array $fireControl = array(-4, 1, 3);


		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
				if ( $maxhealth == 0 ) $maxhealth = 5;
				if ( $powerReq == 0 ) $powerReq = 2;
				parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

	protected function getDamageMod(int|float|null $damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata): int|float
	{
		parent::getDamageMod($damage, $shooter, $target, $pos, $gamedata);
					if ($pos != null) {
					$sourcePos = $pos;
					} 
					else {
					$sourcePos = $shooter->getHexPos();
					}
			$dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);				
			if ($dis <= 3) {
				$damage -= 0;
				}
			else {
				$damage -= round(($dis - 3) * $this->rangeDamagePenaltyPBolter * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		
	
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "No range damage penalty up to a distance of 3 hexes.";
			$this->data["Special"] .= "<br>After 3 hexes, damage reduced by 1 per hex.";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 15 ;      }
    

}// End of class NexusLightEnhPlasma	



class NexusLtEnhPlasmaFtr extends LinkedWeapon{
	public ?string $name = "NexusLtEnhPlasmaFtr";
	public int|string|null $displayName = "Light Enhanced Plasma";
	public ?string $iconPath = "lightPlasmalinked.png";
    public array $animationColor = array(75, 250, 90); //needed as this doesn't inherit from Plasma...

    public int|float $intercept = 0; //no interception for this weapon!
	public int|float|null $loadingtime = 1;
	public int|float|null $shots = 2;
    public int|float $defaultShots = 2;
    public int|float $rangePenalty = 2;
    public array $fireControl = array(0, 0, 0);
    
    public int|float $rangeDamagePenalty = 0;
	public int|float $rangeDamagePenaltyPBolter = 1;    
    public int|float $damageBonus = 0;
	
   	public string $damageType = "Standard"; 
   	public string $weaponClass = "Plasma"; 	

		function __construct(int $startArc, int $endArc, int $nrOfShots = 2){
			$this->defaultShots = $nrOfShots;
			$this->shots = $nrOfShots;

			parent::__construct(0, 1, 0, $startArc, $endArc);
		}	

	protected function getDamageMod(int|float|null $damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata): int|float
	{
		parent::getDamageMod($damage, $shooter, $target, $pos, $gamedata);
					if ($pos != null) {
					$sourcePos = $pos;
					} 
					else {
					$sourcePos = $shooter->getHexPos();
					}
			$dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);				
			if ($dis <= 2) {
				$damage -= 0;
				}
			else {
				$damage -= round(($dis - 2) * $this->rangeDamagePenaltyPBolter * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "No range damage penalty up to a distance of 2 hexes.";
			$this->data["Special"] .= "<br>After 2 hexes, damage reduced by 1 point per hex.";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 7 ;      }

}// End of class NexusLtEnhPlasmaFtr	






// END OF PLASMA WEAPONS



// ION WEAPONS

class NexusIonBeam extends Raking{
    public array $trailColor = array(30, 170, 255);

    public ?string $name = "NexusIonBeam";
    public int|string|null $displayName = "Ion Beam";
    //public $animation = "trail";
	public ?string $iconPath = "NexusIonBeam.png";
    public string $animation = "laser"; //more fitting for Raking, and faster at long range
    public array $animationColor = array(127, 0, 255);
//    public $animationExplosionScale = 0.25;
//    public $animationWidth = 3;//4;
//    public $animationWidth2 = 0.3;
    public int $trailLength = 24;
    public int $priority = 8;
    
    public int|float|null $loadingtime = 2;
    public int|float|null $shots = 1;

    public int|float $rangePenalty = 0.33;
    public array $fireControl = array(-2, 2, 2); // fighters, <mediums, <capitals 
    
    public string $damageType = "Raking"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    public string $weaponClass = "Ion"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

        public array $firingModes = array( 1 => "Raking");

    
    
    function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
    {
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+5;  }
    public function setMinDamage(): void{     $this->minDamage = 7 ;      }
    public function setMaxDamage(): void{     $this->maxDamage = 25 ;      }

} // endof NexusIonBeam



    class NexusIonGun extends Weapon{
        public ?string $name = "NexusIonGun";
        public int|string|null $displayName = "Ion Gun";
        public ?string $iconPath = "NexusIonGun.png";
        
        public string $animation = "trail";
        public array $animationColor = array(127, 0, 255);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 16;
        public int|float $animationWidth = 3;
        public int $trailLength = 3;
        
        public int $priority = 3; //damage output 8 is very light
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
        public int|float $rangePenalty = 1;
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Ion"; 
        
        public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 6;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6 ;      }
		
    } // endof NexusIonGun


    class NexusTwinIonGun extends Weapon{
        public ?string $name = "NexusTwinIonGun";
        public int|string|null $displayName = "Twin Ion Gun";
        public ?string $iconPath = "dualIonBolter.png";
        
        public string $animation = "trail";
        public array $animationColor = array(127, 0, 255);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 16;
        public int|float $animationWidth = 3;
        public int $trailLength = 3;
        
        public int $priority = 3; //damage output 8 is very light
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
        public int|float $rangePenalty = 1;
        public int|float $guns = 2;
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Ion"; 
        
        public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 6;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6 ;      }
		
    } // endof NexusTwinIonGun






class NexusLightIonGun extends LinkedWeapon {
        public ?string $name = "NexusLightIonGun";
        public int|string|null $displayName = "Light Ion Gun";
		public array $animationColor = array(127, 0, 255); 
	
        public int|float $intercept = 2; 
        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
		public int|float $damageBonus = 0;
		public int $priority = 3;

    	public string $damageType = "Standard"; 
    	public string $weaponClass = "Ion"; 

	function __construct(int $startArc, int $endArc, int $damageBonus=0, int $nrOfShots = 2){
            $this->shots = $nrOfShots;
            $this->defaultShots = $nrOfShots;
	    $this->damageBonus = $damageBonus;
            $this->intercept = $nrOfShots;	
	    
        if($nrOfShots === 1){
			$this->iconPath = "NexusFtrIon.png";
		}
		if($nrOfShots >= 2){
			$this->iconPath = "NexusFtrTwinIon.png";
							}    
           
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }      

         public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return 5 +$this->damageBonus;   }
        public function setMinDamage(): void{     $this->minDamage = 5 +$this->damageBonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 5 +$this->damageBonus ;      }
    }



    class NexusIonBolter extends Weapon{
        public ?string $name = "NexusIonBolter";
        public int|string|null $displayName = "Ion Bolter";
        public ?string $iconPath = "NexusIonBolter.png";
        
        public string $animation = "trail";
        public array $animationColor = array(127, 0, 255);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 16;
        public int|float $animationWidth = 3;
        public int $trailLength = 3;
        
        public int $priority = 3; //damage output 8 is very light
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
        public int|float $rangePenalty = 1;
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Ion"; 
        
        public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 8;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }
		
    } // endof NexusIonBolter
	








class NexusLightIonBolter extends LinkedWeapon {
        public ?string $name = "NexusLightIonBolter";
        public int|string|null $displayName = "Light Ion Bolter";
		public array $animationColor = array(127, 0, 255); 
	
        public int|float $intercept = 2; 
        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
		public int|float $damageBonus = 0;
		public int $priority = 3;

    	public string $damageType = "Standard"; 
    	public string $weaponClass = "Ion"; 

	function __construct(int $startArc, int $endArc, int $damageBonus=0, int $nrOfShots = 2){
            $this->shots = $nrOfShots;
            $this->defaultShots = $nrOfShots;
	    $this->damageBonus = $damageBonus;
            $this->intercept = $nrOfShots;	
	    
        if($nrOfShots === 1){
			$this->iconPath = "NexusFtrIon.png";
		}
		if($nrOfShots >= 2){
			$this->iconPath = "NexusFtrTwinIon.png";
							}    
           
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }      

         public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return 7 +$this->damageBonus;   }
        public function setMinDamage(): void{     $this->minDamage = 7 +$this->damageBonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 7 +$this->damageBonus ;      }
    }
	
	


// END OF ION WEAPONS



// ELECTROMAGNETIC WEAPONS



class NexusLightBurstBeam extends Weapon{
	public ?string $name = "NexusLightBurstBeam";
	public int|string|null $displayName = "Light Burst Beam";
	public ?string $iconPath = "NexusLightBurstBeam.png";	
	public string $animation = "laser";
	public array $animationColor = array(158, 240, 255);
	public array $trailColor = array(158, 240, 255);
	public int $projectilespeed = 15;
	public int|float $animationWidth = 2;
	public int|float $animationWidth2 = 0.2;
	public int|float $animationExplosionScale = 0.10;
	public int $trailLength = 30;
	public bool $noOverkill = true;
		        
	public int|float|null $loadingtime = 1;
	public int $priority = 10; //as antiship weapon, going last
	public array $priorityAFArray = array(1=>3); //as antifighter weapon, going early
			
	public int|float $rangePenalty = 1;
	public array $fireControl = array(4, null, null); // fighters, <=mediums, <=capitals 
	
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 4;
            }
            if ( $powerReq == 0 ){
                $powerReq = 2;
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
		$this->data["Special"] .= "Targets fighters only.";    
		$this->data["Special"] .= "<br>Causes immediate dropout (excluding superheavy)."; 
		$this->data["Special"] .= "<br>Automatically hits EM shield if interposed.";
		$this->data["Special"] .= "<br>Does not affect units protected by Advanced Armor.";  	
	}
	
	//Burst Beams ignore armor; advanced armor halves effect (due to weapon being Electromagnetic)
	public function getSystemArmourBase(BaseShip $target, ShipSystem $system, TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos = null): int|float{
		if (WeaponEM::isTargetEMResistant($target,$system)){
			$returnArmour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
			$returnArmour = floor($returnArmour/2);
			return $returnArmour;
		}else{
			return 0;
		}
	}
	
	protected function beforeDamage(BaseShip $target, BaseShip $shooter, FireOrder $fireOrder, ?OffsetCoordinate $pos, TacGamedata $gamedata): void{ //if target is protected by EM shield, that shield is hit automatically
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
		
	public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
	public function setMinDamage(): void{     $this->minDamage = 0;      }
	public function setMaxDamage(): void{     $this->maxDamage = 0;      }
}//endof class NexusLightBurstBeam


    class NexusLightChargeCannon extends Weapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusLightChargeCannon";
        public int|string|null $displayName = "Light Charge Cannon";
		public ?string $iconPath = "NexusLightChargeCannon.png";
		public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int|float $animationWidth = 2;
        public int|float $animationWidth2 = 0.2;

        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public int $priority = 3;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(3, 2, 2); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Electromagnetic";
        public array $firingModes = array( 1 => "Standard");
        
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 4;
            }
            if ( $powerReq == 0 ){
                $powerReq = 1;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            $this->data["Special"] = 'Treats armor as if it was 1 point lower.';
            $this->data["Special"] .= '<br>+2 to all critical/dropout rolls made by system hit this turn.';
            parent::setSystemDataWindow($turn);
        }

		//ignores 1 point of armor; advanced armor ignores this effect
        public function getSystemArmourBase(BaseShip $target, ShipSystem $system, TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int|float{ //standard part of armor - reduce by 1!
			if (WeaponEM::isTargetEMResistant($target,$system)){
				return $armor;
			}else{
				$armour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
				$armour = $armour - 1;
				$armour = max(0,$armour);
				return $armour;
			}
        }

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor
		$system->critRollMod+=2; //+2 to all critical/dropout rolls on system hit this turn
	} //endof function onDamagedSystem

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 2)+0;   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }  
		
    }  //endof NexusLightChargeCannon



    class NexusChargeCannon extends Weapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusChargeCannon";
        public int|string|null $displayName = "Charge Cannon";
		public ?string $iconPath = "NexusChargeCannon.png";
		public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int|float $animationWidth = 2;
        public int|float $animationWidth2 = 0.2;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int $priority = 5;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(5, 2, 2); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Electromagnetic";
        public array $firingModes = array( 1 => "Standard");
        
        
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 6;
            }
            if ( $powerReq == 0 ){
                $powerReq = 2;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            $this->data["Special"] = 'Treats armor as if it was 1 point lower.';
            $this->data["Special"] = '<br>+3 to all critical/dropout rolls made by system hit this turn.';
            parent::setSystemDataWindow($turn);
        }

		//ignores 1 point of armor; advanced armor ignores this effect
        public function getSystemArmourBase(BaseShip $target, ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null){ //standard part of armor - reduce by 1!
			if (WeaponEM::isTargetEMResistant($target,$system)){
				return $armor;
			}else{
				$armour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
				$armour = $armour - 1;
				$armour = max(0,$armour);
				return $armour;
			}
        }

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor
		$system->critRollMod+=3; //+3 to all critical/dropout rolls on system hit this turn
	} //endof function onDamagedSystem

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      } 
		
    }  //endof NexusChargeCannon







// END OF ELECTROMAGNETIC WEAPONS




// PULSE WEAPONS


class NexusSwarmTorpedo extends Pulse{

        public ?string $name = "NexusSwarmTorpedo";
        public int|string|null $displayName = "Swarm Torpedo";
		public ?string $iconPath = "NexusSwarmTorpedo.png";
        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
		public int|float $range = 25;
//		public $distanceRange = 35;		
        public string $animation = "trail";
        public array $animationColor = array(192, 192, 192);
    	public array $trailColor = array(215, 126, 111);
        public int $trailLength = 45;
        public int|float $animationWidth = 2;
        public int $projectilespeed = 5;
        public int|float $animationExplosionScale = 0.15;
        public int $rof = 2;
        public int|float $grouping = 25;
        public int|float $maxpulses = 4;
        public int $priority = 4;
	protected int $useDie = 3; //die used for base number of hits	
        
        public int|float|null $loadingtime = 2;
        
        public int|float $rangePenalty = 0;
        public array $fireControl = array(-1, 2, 2); // fighters, <mediums, <capitals 

		public $firingMode = "Ballistic";
        public string $damageType = "Pulse"; 
        public string $weaponClass = "Pulse"; 
        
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

        public function setSystemDataWindow(int|float|null $turn): void{            
            parent::setSystemDataWindow($turn);
//            $this->data["Pulses"] = 'D2';            
//			$this->data["Special"] .= '<br>Max 4 pulse. +1 per 25%';			
			$this->data["Special"] .= '<br>Benefits from offensive EW.';			
        }

	
        public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
    }  // endof NexusSwarmTorpedo



class NexusRangedSwarmTorpedo extends Pulse{

        public ?string $name = "NexusRangedSwarmTorpedo";
        public int|string|null $displayName = "Ranged Swarm Torpedo";
		public ?string $iconPath = "NexusSwarmTorpedo.png";
        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
		public int|float $range = 50;
//		public $distanceRange = 35;		
        public string $animation = "trail";
        public array $animationColor = array(192, 192, 192);
    	public array $trailColor = array(215, 126, 111);
        public int $trailLength = 45;
        public int|float $animationWidth = 2;
        public int $projectilespeed = 5;
        public int|float $animationExplosionScale = 0.15;
        public int $rof = 2;
        public int|float $grouping = 25;
        public int|float $maxpulses = 4;
        public int $priority = 4;
	protected int $useDie = 3; //die used for base number of hits	
        
        public int|float|null $loadingtime = 2;
        
        public int|float $rangePenalty = 0;
        public array $fireControl = array(-1, 2, 2); // fighters, <mediums, <capitals 

		public $firingMode = "Ballistic";
        public string $damageType = "Pulse"; 
        public string $weaponClass = "Pulse"; 
        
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

        public function setSystemDataWindow(int|float|null $turn): void{            
            parent::setSystemDataWindow($turn);
//            $this->data["Pulses"] = 'D2';            
//			$this->data["Special"] .= '<br>Max 4 pulse. +1 per 25%';			
			$this->data["Special"] .= '<br>Benefits from offensive EW.';			
        }
	
        public function getDamage(?FireOrder $fireOrder): int{        return 12;   }
    }  

// endof NexusRangedSwarmTorpedo


class NexusHeavySwarmTorpedo extends Pulse{

        public ?string $name = "NexusHeavySwarmTorpedo";
        public int|string|null $displayName = "Heavy Swarm Torpedo";
		public ?string $iconPath = "NexusHeavySwarmTorpedo.png";
        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
		public int|float $range = 25;
//		public $distanceRange = 35;		
        public string $animation = "trail";
        public array $animationColor = array(192, 192, 192);
    	public array $trailColor = array(215, 126, 111);
        public int $trailLength = 45;
        public int|float $animationWidth = 2;
        public int $projectilespeed = 5;
        public int|float $animationExplosionScale = 0.15;
        public int $rof = 2;
        public int|float $grouping = 25;
        public int|float $maxpulses = 6;
        public int $priority = 4;
	protected int $useDie = 3; //die used for base number of hits	
        
        public int|float|null $loadingtime = 2;
        
        public int|float $rangePenalty = 0;
        public array $fireControl = array(0, 3, 3); // fighters, <mediums, <capitals 

		public $firingMode = "Ballistic";
        public string $damageType = "Pulse"; 
        public string $weaponClass = "Pulse"; 
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 7;
            }
            if ( $powerReq == 0 ){
                $powerReq = 4;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{            
            parent::setSystemDataWindow($turn);
            $this->data["Pulses"] = 'D 3';   
			$this->data["Special"] = '<br>Benefits from offensive EW.';						
        }

	
        public function getDamage(?FireOrder $fireOrder): int{        return 12;   }
    }  // endof NexusHeavySwarmTorpedo



class NexusDefensePulsar extends Pulse{

        public ?string $name = "NexusDefensePulsar";
        public int|string|null $displayName = "Defense Pulsar";
		public ?string $iconPath = "NexusDefensePulsar.png";
		
        public string $animation = "trail";
        public int $trailLength = 12;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 9;
        public int|float $animationExplosionScale = 0.10;
		
		protected int $useDie = 2; //die used for the number of hits
        public int $rof = 3;
        public int|float $grouping = 25;
        public int|float $maxpulses = 3;
        
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
        public int $priority = 3;
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 2, 1); // fighters, <mediums, <capitals
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int{ return 6; }
        public function setMinDamage(): void{ $this->minDamage = 6 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 6 ; }		
		
    }  // endof NexusDefensePulsar



// END OF PULSE WEAPONS



class NexusWaterCaster extends Weapon implements DefensiveSystem{        
        public ?string $name = "NexusWaterCaster";
        public int|string|null $displayName = "Water Caster";
		public ?string $iconPath = "NexusWaterCaster.png";
 	    public string $animation = "ball";
        public int|float $animationExplosionScale = 0.5;
        public array $animationColor = array(0, 0, 0);   //Don't really want to see a projectile, so let's make it have no colour.
        public string $animationExplosionType = "AoE";        
        public array $explosionColor = array(75, 250, 90);   //Tried to make explosion green, but I don't think this variable actually works...                         
		
        public bool $ballistic = false;
        public bool $hextarget = true;
        public bool $hidetarget = false;
        public int $priority = 1; //to show effect quickly
/// 	   	public $priorityArray = array(1=>1, 2=>2);        
                
	public bool $noProjectile = true; //Marker for front end to make projectile invisible for weapons that shouldn't have one.  
        public bool $uninterceptable = true; //just so nothing tries to actually intercept this weapon
        public bool $doNotIntercept = true; //do not intercept this weapon, period
		public bool $canInterceptUninterceptable = true; //able to intercept shots that are normally uninterceptable, eg. Lasers
        public bool $useOEW = false; //not important, really
        		
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 0; 

	    public int|float|string|null $tohitPenalty = 0;
	    public int|float|string|null $damagePenalty = 0;        
         		
		public int|float $range = 100;
///        public $rangeArray = array(1=>100, 2=>3); //range is essentially unlimited for Defensive, but limited for Offensive.
		public int|float $rangePenalty= 0;
///		public $rangePenaltyArray = array(1=>0, 2=>0); //no range penalty in either mode                  
        
///        public $boostable = true;
///        public $boostEfficiency = 1;
///        public $maxBoostLevel = 1;     
		
///		public $weaponClassArray = array(1=>'Standard', 2=>'Standard');
///		public $damageTypeArray = array(1=>'Standard', 2=>'Standard'); //indicates that this weapon does Plasma damage in Offensive mode    	
		public string $weaponClass = "Standard";
		public string $damageType = "Standard";     	
    	public $firingMode = "Defensive";
	public array $firingModes = array(
			1 => "Water Caster",
	);
///        public $firingModes = array(
///            1 => "Defensive",
///			2 => "Offensive",			
///        );
    
///        public $fireControlArray = array( 1=>array(50,50,50), 2=>array(50, null, null)); // fighters, <mediums, <capitals 
        public array $fireControl = array(50, 50, 50); // fighters, <mediums, <capitals 
		
		private static $alreadyEngaged = array(); //units that were already engaged by a Water Caster this turn (multiple Webs do not stack).

    protected array $possibleCriticals = array(
            17=>array("OutputReduced1", "ReducedDamage"));  //Provding Outputreduced1 works then replace reduced range from TT with reduced damage for Offensive mode

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

//Defensive system functions

public function getDefensiveType(): string
    {
        return "Shield";
    }
    
public function getDefensiveHitChangeMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{

//variable initialization    	
          $output = 0;
          $targetpos = null;
		                		
//checking whether the weapon is actually ordered to intercept
        foreach ($this->fireOrders as $fire) 
            if ($fire->firingMode == "1" && $fire->turn == $turn) {
                $targetpos = new OffsetCoordinate($fire->x, $fire->y);
                $output = 2;
              } 
//No point doing location checks if output already 0                 	 		          
     if ($output == 0) return 0;  
	
//Determining position the shot is coming from
  	if(!$weapon->ballistic){ //direct fire
		$pos = $shooter->getHexPos();
		} else { //ballistic
		   	$movement = $shooter->getLastTurnMovement($fire->turn); 
		    $pos = $movement->position;
				}
				
//if Caster is ordered to intercept somewhere else - cannot intercept this shot
    if ($pos != $targetpos) $output = 0;			
 			
//return actual value
    return $output;
            } //end of getDefensiveHitChangeMod



public function getDefensiveDamageMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{

		//variable initialization
          $output = 0;
          $targetpos = null;

		//Water Caster damage reduction works against most types of weapon.
        if($weapon->weaponClass != 'Laser' && $weapon->weaponClass != 'Antimatter' && $weapon->weaponClass != 'Particle' && $weapon->weaponClass != 'Projectile' && $weapon->weaponClass != 'Matter' && $weapon->weaponClass != 'Electromagnetic' && $weapon->weaponClass != 'Plasma' && $weapon->weaponClass != 'Ion' && $weapon->name != 'AntimatterTorpedo') return 0;
        	  
		//checking whether the weapon is actually ordered to intercept		        		               		
	    foreach ($this->fireOrders as $fire) 
            if ($fire->firingMode == "1" && $fire->turn == $turn) {
            	$targetpos = new OffsetCoordinate($fire->x, $fire->y);
                $output = 2;
              }  
            
		//No point doing location checks if output already 0   	
        if ($output == 0) return 0;  //No point doing location checks if output already zero  

	//Determining position the shot is coming from        	
	  	if(!$weapon->ballistic){ //direct fire
			$pos = $shooter->getHexPos();
			} else { //ballistic
			   	$movement = $shooter->getLastTurnMovement($fire->turn); 
			    $pos = $movement->position;
					}        
	        	   
	 	//if Web is ordered to intercept somewhere else - cannot intercept this shot
	 	if ($pos != $targetpos) $output = 0;			
					
		//return actual value
		return $output;					
				} //End of getDefensiveDamageMod
			
//end Defensive system functions


		public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
		{
			$this->changeFiringMode($fireOrder->firingMode);
			//	if ($fireOrder->targetid == -1) {				
					$fireOrder->needed = 100;	//just so no one tries to intercept it				
					$fireOrder->updated = true;
					$fireOrder->shots = 1;					
					$fireOrder->notes .= 'Water Caster aiming shot, not resolved.';
				
					if ($fireOrder->targetid != -1) {
						$targetship = $gamedata->getShipById($fireOrder->targetid);
						//insert correct target coordinates: last turns' target position
 						$targetpos = $targetship->getHexPos();
						$fireOrder->x = $targetpos->q;
						$fireOrder->y = $targetpos->r;
						$fireOrder->targetid = -1; //correct the error
						$fireOrder->calledid = -1; //just in case
					} 		
		}		
		
		
	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
							
		switch($this->firingMode){
			case 1:	
				$rolled = Dice::d(100);
				$fireOrder->rolled = $rolled; ///and auto-hit 😉
				$fireOrder->shotshit++;
											
				$fireOrder->pubnotes .= "Damage and hit chance reduction applied to appropriate weapons fired at Water Caster-launching ship from target hex. "; //just information for player				
						break;
									
/*			case 2:		
				$shooter = $gamedata->getShipById($fireOrder->shooterid);			
					
				//$this->calculateHit($gamedata, $fireOrder); //already calculated!
				$rolled = Dice::d(100);
				$fireOrder->rolled = $rolled; ///and auto-hit ;)
				$fireOrder->shotshit++;
				$fireOrder->pubnotes .= "All fighters in target hex take damage, unless previously hit by a Water Caster this turn" ; //just information for player, actual applying was done in calculateHitBase method		

				//deal damage!
				$target = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
				$ships1 = $gamedata->getShipsInDistance($target); //all ships on target hex
				foreach ($ships1 as $targetShip) if ($targetShip instanceOf FighterFlight) {
					$this->AOEdamage($targetShip, $shooter, $fireOrder, $gamedata);
				}
			
				//draw power from batteries - unless the weapon was boosted
				if ($this->getBoostLevel(TacGamedata::$currentTurn) <=0 ) { //not boosted...
					PlasmaBattery::shipDrawPower($this->unit);
				}
				break;     */
		}  
		

				
		TacGamedata::$lastFiringResolutionNo++;    //note for further shots
		$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;//mark order in which firing was handled!		
		$fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case it wasn't marked yet!
			
						
	} //endof function fire		

/*
	private function getBoostLevel($turn){
		$boostLevel = 0;
		foreach ($this->power as $i){
				if ($i->turn != $turn) continue;
				if ($i->type == 2){
						$boostLevel += $i->amount;
				}
		}
		return $boostLevel;
	}
*/	

//and now actual damage dealing for Offensive Mode - and we already know fighter is hit (fire()) doesn't pass anything else)
//source hex will be taken from firing unit, damage will be individually rolled for each fighter hit
/*
	public function AOEdamage($target, $shooter, $fireOrder, $gamedata)    {
        if ($target->isDestroyed()) return; //no point allocating
        	
        if (isset(NexusWaterCaster::$alreadyEngaged[$target->id])) return; //hex already engaged by a previous Water Caster
        	
            foreach ($target->systems as $fighter) {
                if ($fighter == null || $fighter->isDestroyed()) {
                    continue;
                }
         //roll (and modify as appropriate) damage for this particular fighter:
        $damage = $this->getDamage($fireOrder);
        $damage = $this->getDamageMod($damage, $shooter, $target, null, $gamedata);
        $damage -= $target->getDamageMod($shooter, null, $gamedata->turn, $this);

              $this->doDamage($target, $shooter, $fighter, $damage, $fireOrder, null, $gamedata, false);
                
        NexusWaterCaster::$alreadyEngaged[$target->id] = true;//mark engaged        
			}
		}
*/
		
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= 'Defensive mode: automatically hits the target hex. Enemy fire from that hex suffers -10 intercept rating, and Antimatter, Electromagnetic, Ion, Laser, Matter, Particle, Plasma, and Projectile attacks lose 2 damage.';
			$this->data["Special"] .= '<br>Against ballistics, target the hex they were launched from.';
///			$this->data["Special"] .= '<br>Offensive Mode targets a hex within 3 hexes of firing unit and deals D6+2 damage to all fighters in that hex.';
///			$this->data["Special"] .= '<br>Offensive Mode requires 1 additional power either from boosting in Initial Orders phase or from power currently stored in plasma batteries during Firing Phase.';
			$this->data["Special"] .= '<br>Not cumulative: several Water Casters on one hex apply only once.';
	 }
               
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return 0; 
			    			break;
///            	case 2:
///            	   	return Dice::d(6,1)+2;
///			    			break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 0;
								break;
///						case 2:
///								$this->minDamage = 3;
///								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 0;
								break;
///						case 2:
///								$this->maxDamage = 8;
///								break;
				}
				$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
		}

	} //end of class NexusWaterCaster






class NexusLightRadCannon extends Weapon{
    /*Radiation Cannon - Cascor weapon (with LOTS of specials; essentially it's all special, with no base damage effect whatsover*/
	public ?string $name = "NexusLightRadCannon";
	public int|string|null $displayName = "Light Rad Cannon";
	public ?string $iconPath = "LightRadCannon.png";
	
	public string $animation = "bolt";//behaves like a bolt
	public array $animationColor = array(150, 10, 10); //make it deep red...
	public int|float $animationExplosionScale = 0.3; //will be recalculated anyway
	
	public int|float|null $loadingtime = 2;
	public bool $noOverkill = true; //does not overkill
        
	public int|float $rangePenalty = 0.66; //-1/2hexes
	public array $fireControl = array(null, 1, 2); // fighters, <mediums, <capitals 
	
	public int|float $intercept = 0;
	public int $priority = 2;// should go first/very early due to ignoring actual durability of system hit
		
	public array $firingModes = array(1=>'Irradiate'); //just a convenient name
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Ion"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
		
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
	{
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ) $maxhealth = 6;
		if ( $powerReq == 0 ) $powerReq = 4;
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		
		$this->animationExplosionScale = $this->dynamicScale(24);//scale weapon using Heavy Bolter damage output - this seems appropriate (effect is lesser but, let's say, encompassing, deserves recognition)
	}
	
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);  
		$this->data["Special"] = "Deals no damage except as below. Automatically hits shields if interposed.";
		$this->data["Special"] .= "<br>Effect depends on system hit:";
		$this->data["Special"] .= "<br> - Structure: 6 boxes marked destroyed (regardless of armor).";
		$this->data["Special"] .= "<br> - Shield: system destroyed (a Gravitic Shield also reduces generator output by 1).";
		$this->data["Special"] .= "<br> - Weapon, Thruster or Jump Engine: system destroyed.";
		$this->data["Special"] .= "<br> - C&C: critical roll forced (at +1).";
		$this->data["Special"] .= "<br> - Scanner: output reduced by 1.";
		$this->data["Special"] .= "<br> - Engine: output reduced by 1.";
		//and disable a tendril on diffuser, but there's no diffuser in game to disable at the moment
		$this->data["Special"] .= "<br>No effect on other systems. Armor and shields do not reduce these effects.";
		$this->data["Special"] .= "<br>Does not affect ships of advanced species (Ancient-born or older).";
	}	
	
	//don't care about armor whatsover - due to "marking damage boxes destroyed" rather than dealing true damage
	//due to that ignore Adaptive Armor as well effectively
	public function getSystemArmourComplete(BaseShip $target, ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos = null): int{
		return 0;
	}
	
	protected function beforeDamage(BaseShip $target, BaseShip $shooter, FireOrder $fireOrder, ?OffsetCoordinate $pos, TacGamedata $gamedata): void{
		//fighters are untargetable, so we know it's a ship
		//hit shield if active in arc and not destroyed (proceed to onDamagedSystem directly) (use instanceof Shield to determine!)
		
		//no effect on advanced ships!
		if($target->factionAge > 2) return;
		
		//first - find bearing from target to firing ship (needed to determine whether shield interacts with incoming shot)
		$relativeBearing = $target->getBearingOnUnit($shooter);

		//are there any active shields affecting shot?
		$affectingShields = array();
		foreach($target->systems as $shield){
			if( ($shield instanceOf Shield)  //this is an actual shield!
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
		}
	}//endof function beforeDamage
	
	//weapon formally always does 0 damage; now apply appropriate effect depending on system hit!
	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{
		if ($ship->isDestroyed()) return; //no point allocating
		if ($system->isDestroyed()) return; //no point allocating
		$shooter = $gamedata->getShipById($fireOrder->shooterid);
		$shooterID = $shooter->id;
		$remHealth = $system->getRemainingHealth();
		
		if($system instanceOf Structure) { //Structure: mark 6 damage (but no more than Structure actually possesses!)
            $destroyed = false;
			$dmgToDo = min(6,$remHealth);			
			if($dmgToDo >= $remHealth) $destroyed = true;	
			if($dmgToDo > 0 ) {			
				$damageEntry = new DamageEntry(-1, $ship->id, -1, $fireOrder->turn, $system->id, $dmgToDo, 0, 0, $fireOrder->id, $destroyed, false, "", $this->weaponClass, $shooterID, $this->id);
				$damageEntry->updated = true;
				$system->damage[] = $damageEntry;
			}
		} else if($system instanceOf Shield) { //Shield: destroy; if Gravitic Shield - find generator and apply -1 output 
			$damageEntry = new DamageEntry(-1, $ship->id, -1, $fireOrder->turn, $system->id, $remHealth, 0, 0, $fireOrder->id, true, false, "", $this->weaponClass, $shooterID, $this->id);
			$damageEntry->updated = true;
			$system->damage[] = $damageEntry;
			if($system instanceOf GraviticShield){ //if Gravitic Shield - find generator and apply -1 output 
				foreach( $ship->systems as $generator){
					if( ($generator instanceOf ShieldGenerator)
					  && (!$generator->isDestroyed())
					){
						$crit = new OutputReduced1(-1, $ship->id, $generator->id, "OutputReduced1", $gamedata->turn);
						$crit->updated = true;
						$crit->inEffect = false;
						$generator->criticals[] =  $crit;
						break; //don't look for further Generators
					}
				}
			}
		} else if( ($system instanceOf Weapon)    //weapon, thruster, jump drive - destroy outright
			or ($system instanceOf Thruster)
			or ($system instanceOf JumpEngine)
		) {
			$damageEntry = new DamageEntry(-1, $ship->id, -1, $fireOrder->turn, $system->id, $remHealth, 0, 0, $fireOrder->id, true, false, "", $this->weaponClass, $shooterID, $this->id);
			$damageEntry->updated = true;
			$system->damage[] = $damageEntry;
		} else if($system instanceOf CnC) { //C&C: critical roll forced (at +2).
			$system->forceCriticalRoll = true;
			$system->critRollMod += 1;
		} else if($system instanceOf Scanner) { //Scanner: output reduced by 1.
			$crit = new OutputReduced1(-1, $ship->id, $system->id, "OutputReduced1", $gamedata->turn);
			$crit->updated = true;
			$crit->inEffect = false;
			$system->setCritical($crit); //$system->criticals[] =  $crit;
		} else if($system instanceOf Engine) { //Engine: output reduced by 2.
			$crit = new OutputReduced1(-1, $ship->id, $system->id, "OutputReduced1", $gamedata->turn);
			$crit->updated = true;
			$crit->inEffect = false;
			$system->setCritical($crit); //$system->criticals[] =  $crit;
		} //other systems: no effect!			 
	}//endof function onDamagedSystem
			
	public function getDamage(?FireOrder $fireOrder): int|float|null{       return 0; /*no actual damage, just various effects*/  return null; }
	public function setMinDamage(): void{     $this->minDamage = 6 ; /*mark as 6 damage for display and interception purposes, it actually does as much on Structure...*/     }
	public function setMaxDamage(): void{     $this->maxDamage = 6 ;      }
} //endof class NexusLightRadCannon










/*fighter-mounted variant*/
    class LightParticleBeamFtr extends Particle{
//        public $trailColor = array(30, 170, 255);

        public ?string $name = "LightParticleBeamFtr";
        public int|string|null $displayName = "Light Particle Beam";
		public ?string $iconPath = "lightParticleBeamShip.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.12;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 3;
        public int $trailLength = 8;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;

        public int|float $rangePenalty = 2 ; //-2 / hex
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
	}// endof LightParticleBeamFtr


/*fighter-mounted variant*/
    class HvyParticleGunFtr extends Particle{
//        public $trailColor = array(30, 170, 255);

        public ?string $name = "HvyParticleGunFtr";
        public int|string|null $displayName = "Heavy Particle Gun";
		public ?string $iconPath = "lightParticleBeamShip.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.12;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 3;
        public int $trailLength = 8;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;

        public int|float $rangePenalty = 2 ; //-2 / hex
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
	}// endof LightParticleBeamFtr

	

/*fighter-mounted variant*/
    class NexusParticleGridFtr extends Particle{
//        public $trailColor = array(30, 170, 255);

        public ?string $name = "NexusParticleGridFtr";
        public int|string|null $displayName = "Particle Grid";
		public ?string $iconPath = "NexusParticleGrid.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.12;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 3;
        public int $trailLength = 8;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;

        public int|float $rangePenalty = 2 ; //-2 / hex
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
	}// endof NexusParticleGridFtr


/*fighter-mounted variant*/
    class StdParticleBeamFtr extends Particle{
//        public $trailColor = array(30, 170, 255);

        public ?string $name = "StdParticleBeamFtr";
        public int|string|null $displayName = "Standard Particle Beam";
		public ?string $iconPath = "stdParticleBeam.png";
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 102, 0);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 3;
        public int $trailLength = 10;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int $priority = 5;

        public int|float $rangePenalty = 1 ; 
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16 ;      }
	}// endof StdParticleBeamFtr


/*fighter-mounted variant*/
    class TwinArrayFtr extends Particle{
//        public $trailColor = array(30, 170, 255);

        public ?string $name = "TwinArrayFtr";
        public int|string|null $displayName = "Twin Array";
		public ?string $iconPath = "twinArray.png";
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 163, 26);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 3;
        public int $trailLength = 10;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 2;
        public int $priority = 4;

        public int|float $rangePenalty = 2 ; 
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

        public int|float $range = 5;

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
	}// endof TwinArrayFtr


	class TAFtr8 extends TwinArrayFtr{

		public int|float $range = 8;
		
	}



/*fighter-mounted variant*/
    class NexusLightDefenseGun extends LinkedWeapon{
//        public $trailColor = array(30, 170, 255);

        public ?string $name = "NexusLightDefenseGun";
        public int|string|null $displayName = "Light Defense Gun";
		public ?string $iconPath = "NexusLightDefenseGunSingle.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 11, 11);
        public int|float $animationExplosionScale = 0.12;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 3;
        public int $trailLength = 8;
        public int $ammunition = 6;

        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;

        public int|float $rangePenalty = 2 ; //-2 / hex
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

	    public string $damageType = "Standard"; 
	    public string $weaponClass = "Projectile"; 

		function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();
    
            $strippedSystem->ammunition = $this->ammunition;
           
            return $strippedSystem;
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);
            $ship = $gamedata->getShipById($fireOrder->shooterid);
            $ammo = $this->ammunition;			
            $this->ammunition--; //Deduct round just fired
            //Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()
            foreach ($ship->enhancementOptions as $enhancement) {
                $enhID = $enhancement[0];
                $enhCount = $enhancement[2];
                if($enhCount > 0) {
                    if ($enhID == 'EXT_AMMO') $this->ammunition -= $enhCount;
                }
            }        
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 1)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 9 ;      }
		
	}// endof NexusLightDefenseGun



/*fighter-mounted variant*/
class LtPlasmaCannonFtr extends LinkedWeapon{
		public ?string $name = "LtPlasmaCannonFtr";
		public int|string|null $displayName = "Light Plasma Cannon";
		public ?string $iconPath = "lightPlasma.png";
		public array $animationColor = array(75, 250, 90); //...it's not inheriting from Plasma, so needs to have proper color declared

        public int|float $intercept = 0; //no interception for this weapon!
        public int|float|null $loadingtime = 3;
        public int|float|null $shots = 1;
        public int|float $defaultShots = 1;
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-5, 0, 0); // fighters, <mediums, <capitals
        public int|float $rangeDamagePenalty = 0.5; //-1/2 hexes!
		public int $priority = 5;

    	public string $damageType = "Standard"; 
    	public string $weaponClass = "Plasma"; 

        function __construct(int $startArc, int $endArc, int $shots = 1){
            $this->shots = $shots;
            $this->defaultShots = $shots;
            
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }
		
    } //endof LtPlasmaCannonFtr






/*fighter-mounted variant*/
class MedPlasmaCannonFtr extends LinkedWeapon{
	/*dedicated anti-ship weapon for mines*/
        public ?string $name = "MedPlasmaCannonFtr";
        public int|string|null $displayName = "Medium Plasma Cannon";
	public ?string $iconPath = "mediumPlasma.png";
    public array $animationColor = array(75, 250, 90); //...it's not inheriting from Plasma, so needs to have proper color declared
	/*
        public $animation = "trail";
        public $animationColor = array(75, 250, 90);
        public $trailColor = array(75, 250, 90);
        public $projectilespeed = 10;
        public $animationWidth = 4;
        public $trailLength = 13;
        public $animationExplosionScale = 0.23;
*/

        public int|float $intercept = 0; //no interception for this weapon!
        public int|float|null $loadingtime = 3;
        public int|float|null $shots = 1;
        public int|float $defaultShots = 1;
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-5, 0, 0); // fighters, <mediums, <capitals
        public int|float $rangeDamagePenalty = 0.5; //-1/2 hexes!
		public int $priority = 6;

    	public string $damageType = "Standard"; 
    	public string $weaponClass = "Plasma"; 

        function __construct(int $startArc, int $endArc, int $shots = 1){
            $this->shots = $shots;
            $this->defaultShots = $shots;
            
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{    
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Does less damage over distance (".$this->rangeDamagePenalty." per hex)";
			$this->data["Special"] .= "<br>Ignores half of armor."; //handled by standard routines for Plasma weapons now
        }


        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,3)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 34 ;      }
    } //endof MedPlasmaCannonFtr


class MatterCannonFtr extends Matter {
    /*fighter version of Matter Cannon*/
    /*NOT done as linked weapon!*/
    /*limited ammo*/
        public ?string $name = "MatterCannonFtr";
        public int|string|null $displayName = "Matter Cannon";
		public ?string $iconPath = "matterCannon.png";
        public string $animation = "bolt";
        public array $animationColor = array(250, 250, 190);
        public int $priority = 9; //Matter weapon
        
        public int|float|null $loadingtime = 2;
        public bool $exclusive = false; //this is not an exclusive weapon!
        
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 

        public int|float $range = 6;

        function __construct(int $startArc, int $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
	
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+2;   }
        public function setMinDamage(): int{   return  $this->minDamage = 4 ;      }
        public function setMaxDamage(): int{   return  $this->maxDamage = 22 ;      }
}//MatterCannonFtr


class MCFtr8 extends MatterCannonFtr {
	
	public int|float $range = 8;
	
}

class BattleLaserFtr extends BattleLaser {
	
	public ?string $name = "BattleLaserFtr";
	public int|string|null $displayName = "Battle Laser";
	public ?string $iconPath = "battleLaser.png";
    public string $animation = "laser";
    public array $animationColor = array(255, 58, 31);
	public int $priority = 7;
	
    public array $fireControlArray = array( 1=>array(0, 0, 0), 2=>array(null,-6, -6) ); //Raking and Piercing mode

	public int|float $range = 12;

        function __construct(int $startArc, int $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 16 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 52 ;      }

	
} 

/*fighter-mounted variant*/
    class GatlingGunFtr extends LinkedWeapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "GatlingGunFtr";
        public int|string|null $displayName = "Gatling Gun"; //it's not 'paired' in any way, except being usually mounted twin linked - like most fighter weapons...
        public ?string $iconPath = "pairedParticleGun.png";
        public string $animation = "trail";
        public array $animationColor = array(30, 170, 255);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 2;
        public int $trailLength = 10;
        public int|float $intercept = 2;
        public bool $ballisticIntercept = true;
        public int $ammunition = 6;
		
        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
		public int $priority = 2; //correct for d6+2 and lighter

        public int|float $rangePenalty = 3;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";         

        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 2){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;		

            if ($damagebonus >= 3) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 5) $this->priority++;
            if ($damagebonus >= 7) $this->priority++;

            if($nrOfShots === 1){
                $this->iconPath = "particleGun.png";
            }
            if($nrOfShots >2){//no special icon for more than 3 linked weapons
                $this->iconPath = "pairedParticleGun3.png";
            }

            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();
    
            $strippedSystem->ammunition = $this->ammunition;
           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
//            $this->data["Special"] = "Ignores armor, does not overkill.";
            $this->data["Special"] = "Can intercept ballistic weapons only.";
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);

			$ship = $gamedata->getShipById($fireOrder->shooterid);
            $this->ammunition--;//Deduct round just fired!			
			//Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()			
			foreach ($ship->enhancementOptions as $enhancement) {
			    $enhID = $enhancement[0];
				$enhCount = $enhancement[2];		        
				if($enhCount > 0) {		            
			        if ($enhID == 'EXT_AMMO') $this->ammunition -= $enhCount;     	
				}
			}		
			Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }

    } //endof GatlingGunFtr



    class NexusRailgunAccelerator extends Matter{
		public ?string $name = "NexusRailgunAccelerator";
        public int|string|null $displayName = "Railgun Accelerator";
		public ?string $iconPath = "NexusRGAccelerator.png";
        
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 3;
		
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-3, 2, 2); // fighters, <=mediums, <=capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 6;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);   
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}	    		
		$this->data["Special"] .= "Can fire accelerated for less damage";  
		$this->data["Special"] .= "<br> - 1 turn: 1d10+1"; 
		$this->data["Special"] .= "<br> - 2 turns: 2d10+2"; 
		$this->data["Special"] .= "<br> - 3 turns (full): 3d10+3"; 
	}

	public function getDamage(?FireOrder $fireOrder): int|float|null{
            switch($this->turnsloaded){
                case 0:
                case 1:
                    return Dice::d(10)+1;
			    	break;
                case 2:
                    return Dice::d(10, 2)+2;
			    	break;
                default:
                    return Dice::d(10,3)+3;
			    	break;
            }
	return null; }
        
        public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 2 ;
                    break;
                case 2:
                    $this->minDamage = 4 ;  
                    break;
                default:
                    $this->minDamage = 6 ;  
                    break;
            }
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 11 ;
                    break;
                case 2:
                    $this->maxDamage = 22 ;  
                    break;
                default:
                    $this->maxDamage = 33 ;  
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

}//endof class NexusRailgunAccelerator




class NexusSandCaster extends Weapon{ 
    public ?string $name = "NexusSandCaster";
    public int|string|null $displayName = "Sand Caster";
	public  ?string $iconPath = "FlakCannon.png";

	public string $animation = "bolt";
    public array $animationColor = array(255, 250, 230);
    public int|float $animationExplosionScale = 0.5;
        
    public int $priority = 1;
    public int|float $intercept = 3;
    public bool $freeintercept = true; //can intercept fire directed at different unit
    public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal
    public int|float|null $loadingtime = 1;
	public bool $canInterceptUninterceptable = true;

    public int|float $rangePenalty = 2;    
    public array $fireControl = array(4, null, null); // fighters, <mediums, <capitals 	
	public array $firingModes = array(1=>'Anti-Fighter');    
	public string $damageType = 'Flash';    
    public string $weaponClass = 'Matter'; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	    
	protected bool $autoHit = false;//To show 100% hit chance in front end.    
	
    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 2;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Intercepts all shots from an enemy ship automatically if not fired.";
			$this->data["Special"] .= "<br>Can intercept uninterceptable weapons at 50% effectiveness.";			
	}

	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void{
			$this->changeFiringMode($fireOrder->firingMode);  //needs to be outside the switch routine

			switch($this->firingMode){
				case 1:
		
				parent::calculateHitBase($gamedata, $fireOrder);
				break;
		
			case 2: 		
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
			}
	}//endof function calculateHitBase

	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void { 

			switch($this->firingMode){
				case 1:
					parent::fire($gamedata, $fireOrder);
					break;
				//Leave old manual method for legacy games
				case 2:
					$shooter = $gamedata->getShipById($fireOrder->shooterid);
					$movement = $shooter->getLastTurnMovement($fireOrder->turn);
					$posLaunch = $movement->position;//at moment of launch!!!		
					$rolled = Dice::d(100);
					$fireOrder->rolled = $rolled; ///and auto-hit ;)
					$fireOrder->shotshit++;
					$fireOrder->pubnotes .= "<br>Interception applied to all weapons on target unit that are firing at Flak Cannon-firing ship. ";

					$fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case it wasn't marked yet!
					TacGamedata::$lastFiringResolutionNo++;    //note for further shots
					$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;//mark order in which firing was handled!

					break;
			}
	} //endof function fire
/*			
	public function canFreeInterceptShot($gamedata, $fireOrder, $shooter, $target, $interceptingShip, $firingWeapon){
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 5) return false;//target must be within 5 hexes			
			if ($firingWeapon->uninterceptable) return false; //Cannot free intercept lasers etc.  Only matters for first shot.
								
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
			
	}//endof function canFreeInterceptShot
*/

	public function getInterceptionMod(?TacGamedata $gamedata, FireOrder $fireOrder): int|float{
		
		$interceptMod = parent::getInterceptionMod($gamedata, $fireOrder);

        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        $firingweapon = $shooter->getSystemById($fireOrder->weaponid);		

		if($firingweapon->uninterceptable) $interceptMod = $interceptMod/2;	//It is marked uninterceptable e.g. lasers 50 % effectiveness.	
		
		return $interceptMod;
	}
	
	//on weapon being ordered to intercept - note which shot (fireorder, actually) was intercepted and intercept others at same target!
	public function fireDefensively(?TacGamedata $gamedata, ?FireOrder $intercepted): void //Gamedata and a fireOrder passed.
	{		
        $shooter = $gamedata->getShipById($intercepted->shooterid);
		$ship = $this->getUnit();      					

		$allOrders = $shooter->getAllFireOrders($gamedata->turn);
		
			foreach($allOrders as $subOrder) {
				//Now intercept everything else fired by Shooter at protected unit - but not original shot!								
				if (($subOrder->targetid == $intercepted->targetid) && ($subOrder->id != $intercepted->id) ){ 
					$subWeapon = $shooter->getSystemById($subOrder->weaponid);
					if(!$subWeapon->doNotIntercept){//Can be intercepted e.g. not Ramming / Mass Driver.
							if(!$subWeapon->uninterceptable){//Not marked uninterceptable, no further checks.		
								$subOrder->totalIntercept += $this->getInterceptionMod($gamedata, $subOrder);
								$subOrder->numInterceptors++;						
							}else{//It is marked uninterceptable e.g. lasers
								if($subOrder->targetid == $ship->id){ //Has shooter targeted ship with the Flak Cannon e.g. Not free intercept!, if so intercept at 50% effectiveness.
									$subOrder->totalIntercept += $this->getInterceptionMod($gamedata, $subOrder);//50% effectiveness handled here.
									$subOrder->numInterceptors++;
								}
							}
					}					
				}
			}					
	}//endof function fireDefensively	

    public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
		return Dice::d(10, 1)+5; //Anti-fighter shot
				break;	

			case 2:
				return 0; //Manual intercept
				break;
		}
	return null; }
	
    public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 6; //Anti-fighter shot
				break;	
			case 2: //Leave old manual method for legacy games
				$this->minDamage = 0; //Manual intercept
				break;
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
	
    public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 15; //Anti-fighter shot
				break;	
			case 2: //Leave old manual method for legacy games
				$this->maxDamage = 0; //Manual intercept
				break;
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            return $strippedSystem;
		}

}	//endof class NexusSandCaster































class AmmoMag extends Weapon {

    public ?string $name = "AmmoMag";
    public int|string|null $displayName = "Ammo Magazine";
    public ?string $iconPath = "AmmoMagazine.png";

    public array $fireControl = array(null, null, null); // this is a weapon in name only, it cannot actually fire!
    
    //public $isPrimaryTargetable = false; //can this system be targeted by called shot if it's on PRIMARY?	
    //public $isTargetable = false; //false means it cannot be targeted at all by called shots! - good for technical systems :)
   
    //it can explode, too...
    //public $weapon = false; //well, it can't be actually fired BUT if marked, explosions will not be shown in log!
    public string $damageType = 'Flash'; //needed to simulate that it's a weapon
    public string $weaponClass = 'Ballistic';
    private int $rackExplosionDamage = 40; //how much damage will this weapon do in case of catastrophic explosion (80 missiles... that's devastating)
    private int $rackExplosionThreshold = 20; //how high roll is needed for rack explosion    
	
	protected array $possibleCriticals = array(); //Reload Rack does not suffer any criticals (barring catastrophic explosion)
	
    function __construct(int|float|array $armour, int|float $maxhealth){
        //parent::__construct($armour, $maxhealth, 0, 0); //that's for extending ShipSystem
        parent::__construct($armour, $maxhealth, 0, 0, 0);//that's for extending Weapon
		
		$this->data["Special"] = 'Magazine for ammunition-based weapons. No actual effect in FV.';
		
		if ($this->rackExplosionThreshold < 21) { //can explode - inform player!
			$chance = (21 - $this->rackExplosionThreshold) * 5; //percentage chance of explosion
			$this->data["Special"] .= '<br>Can explode if damaged or destroyed, dealing ' . $this->rackExplosionDamage . ' damage in Flash mode (' . $chance . '% chance).';
		}
    }

	public function getDamage(?FireOrder $fireOrder): int{ return 0; }
	public function setMinDamage(): void{ 
		$this->minDamage = 0; 
	}
	public function setMaxDamage(): void{
		$this->maxDamage = 0; 
	}	
	
	public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{ //add testing for ammo explosion!
	
		parent::criticalPhaseEffects($ship, $gamedata);//Call parent to apply effects like Limpet Bore.
	
		if(!$this->isDamagedOnTurn($gamedata->turn)) return; //if there is no damage this turn, then no testing for explosion
        $explodes = false;
        $roll = Dice::d(20)+20;
        if ($roll >= $this->rackExplosionThreshold) $explodes = true;
        		
        if($explodes){
            $this->ammoExplosion($ship, $gamedata, $this->rackExplosionDamage, $roll);  
        }
    } //endof function testCritical
    public function ammoExplosion(BaseShip $ship, TacGamedata $gamedata, int $damage, int|float $roll): void{
        //first, destroy self if not yet done...
        if (!$this->isDestroyed()){
            $this->noOverkill = true;
            $fireOrder =  new FireOrder(-1, "normal", $ship->id,  $ship->id, $this->id, -1, 
                    $gamedata->turn, 1, 100, 1, 1, 1, 0, null, null, 'ballistic');//needed, rolled, shots, shotshit, intercepted
			$fireOrder->addToDB = true;
			$fireOrder->pubnotes = "Ammunition magazine explosion (roll $roll)!";
			$this->fireOrders[] = $fireOrder;							
            $dmgToSelf = 1000; //rely on $noOverkill instead of counting exact amount left - 1000 should be more than enough...
            $this->doDamage($ship, $ship, $this, $dmgToSelf, $fireOrder, null, $gamedata, true, $this->location);
        }        
        //then apply damage potential as a hit... should be Raking by the rules, let's do it as Flash instead (not quite the same, but easier to do)
        if($damage>0){
            $this->noOverkill = false;
            $this->damageType = 'Flash'; //should be Raking by the rules, but Flash is much easier to do - and very fitting for explosion!
            $fireOrder =  new FireOrder(-1, "normal", $ship->id,  $ship->id, $this->id, -1, 
                    $gamedata->turn, 1, 100, 1, 1, 1, 0, null, null, 'ballistic');
			$fireOrder->addToDB = true;
			$fireOrder->pubnotes = "Ammunition magazine explosion (roll $roll)!";
			$this->fireOrders[] = $fireOrder;					
            $this->doDamage($ship, $ship, $this, $damage, $fireOrder, null, $gamedata, false, $this->location); //show $this as target system - this will ensure its destruction, and Flash mode will take care of the rest
        }
    }

}





class NexusTestBlaster extends Weapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusTestBlaster";
        public int|string|null $displayName = "Test Blaster";
		public ?string $iconPath = "NexusParticleBolt.png";
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 5;
        public int|float $intercept = 2;

        public int|float $rangePenalty = 2; //-1/hex
        public array $fireControl = array(3, 2, 1); // fighters, <mediums, <capitals

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }




        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";
        public array $firingModes = array( 1 => "Standard");


        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Does up to three pulses of 1 damage, combined into a single hit.";
        }


        public int|float $grouping = 25;
        public int|float $maxpulses = 3;
		protected int $useDie = 1; //die used for base number of hits	

        protected function getPulses(int|float|null $turn): int|float
        {
            return Dice::d($this->useDie) + $this->fixedBonusPulses;
        }
	
        protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	
		public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float{
			$pulses = $this->getPulses($turn);
			$pulses+= $this->getExtraPulses($needed, $rolled);
			$pulses=min($pulses,$this->maxpulses);
			return $pulses;
		}

        public function getDamage(?FireOrder $fireOrder): int|float{
			$damage = 0;
			$damage+=(($this->rollPulses($turn, $needed, $rolled)) * 1);
			return $damage;
		}

        public function setMinDamage(): void{     $this->minDamage = 1 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 3 ;      }
		
}// endof NexusTestBlaster


class Enveloper extends Weapon{
    /*Testing the creation of an enveloping weapon that does not damage the primary section.*/
	/*Using the Ipsha Resonance Generator as the template*/
	public ?string $name = "Enveloper";
	public int|string|null $displayName = "Enveloper";
	public ?string $iconPath = "ResonanceGenerator.png";
	
	public string $animation = "laser"; //described as beam in nature, standard damage is resonance effect and not direct
	public array $animationColor = array(125, 125, 230);
	public int|float $animationExplosionScale = 0.6; //make it look really large - while singular damage is low, it's repeated on every structure block - eg. all-encompassing

	public int|float|null $loadingtime = 1;
	
	public int|float $rangePenalty = 1; //-1/hex
	public array $fireControl = array(null, 2, 2); // fighters, <mediums, <capitals 
	
	public int|float $intercept = 0;
	public int $priority = 1;// as it attacks every section, should go first!
	
	public bool $noPrimaryHits = true; //outer section hit will NOT be able to roll PRIMARY result!
	
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
	
	function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc, $aftFacing=false)
	{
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
		$this->data["Special"] = "Attacks all sections (so a capital ship will sufer 5 attacks, while MCV only 1).";  //MCV should suffer 2, but for technical reasons I opted for going for Section = Structure block		    
		$this->data["Special"] .= "<br>Ignores armor."; 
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
	
	public function isTargetAmbiguous(TacGamedata $gamedata, FireOrder $fireOrder): bool{//targat always ambiguous - just so enveloping weapon is not used to decide target section!
		return true;
	}
	
	/*attacks every not destroyed (as of NOW!) ship section*/
	protected function beforeDamage(BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, ?OffsetCoordinate $pos, TacGamedata $gamedata): void{
		//fighters are untargetable, so we know it's a ship
		if ($target->isDestroyed()) return; //no point allocating
		$activeStructures = $target->getSystemsByName("Structure",false);//list of non-destroyed Structure blocks
		foreach($activeStructures as $struct){
			$fireOrder->chosenLocation = $struct->location;			
			$damage = $this->getFinalDamage($shooter, $target, $pos, $gamedata, $fireOrder);
			$this->damage($target, $shooter, $fireOrder,  $gamedata, $damage, false);//force PRIMARY location!
		}
	}//endof function beforeDamage
		
	public function getDamage(?FireOrder $fireOrder): int{       return 10;   }
	public function setMinDamage(): void{     $this->minDamage = 10 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
	
} //endof class Enveloper


// Uses MultiMissileLauncher code

class MultiDefenseLauncher extends Weapon {
	public ?string $name = "MultiDefenseLauncher";
    public int|string|null $displayName = "ToBeSetInConstructor";
    public bool $useOEW = false;
    public bool $ballistic = true;
    public string $animation = "trail";
    public array $animationColor = array(50, 50, 50);
	/*
    public $trailColor = array(141, 240, 255);
    public $animationExplosionScale = 0.4;
    public $projectilespeed = 8;
    public $animationWidth = 4;
    public $trailLength = 100;
	*/
//    public $range = 20;
//    public $distanceRange = 60;
    public $firingMode = 1;
    public int|float $rangeMod = 0;
    public int $priority = 6;
	public array $hits = array();
    public int|float|null $loadingtime = 1;
    public ?string $iconPath = "ClassDMissileRack.png";    
//    public $loadingtimeArray = array(1=>1, 2=>1, 3=>1); //mode 1 should be the one with longest loading time

    public array $priorityArray = array(1=>1, 2=>1, 3=>4);
    public int|float $intercept = 6;
    public bool $ballisticIntercept = true;

    private int $rackExplosionDamage = 50; //how much damage will this weapon do in case of catastrophic explosion
    private int $rackExplosionThreshold = 20; //how high roll is needed for rack explosion    

	private static $alreadyEngaged = array(); //units that were already engaged by a Chaff Missile	this turn (multiple Webs do not stack).

    public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    public string $weaponClass = "Ballistic"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set! 

//NOTE: The 'Intercceptor' mode, while only serving as an anti-missile misile if you do nothing
//needs to be listed as its own mode. Otherwise, it takes out the defensive shield characteristic
//of the chaff missile and allows it to provider intercept against more than one incoming missile.	
	public array $firingModes = array(1=>'Interceptor', 2=>'Chaff', 3=>'AntiFighter'); //equals to available missiles; data is basic - if launcher is special, constructor will modify it
	public array $damageTypeArray = array(1=>'Standard', 2=>'Standard', 3=>'Standard'); //indicates that this weapon does damage in Pulse mode
    public array $fireControlArray = array( 1=>array(null, null, null), 2=>array(6, 6, 6), 3=>array(9, 6, 6) ); // fighters, <mediums, <capitals ; INCLUDES MISSILE WARHEAD (and FC if present)! as effectively it is the same and simpler
    public array $rangeArray = array(1=>20, 2=>20, 3=>15); //distanceRange remains fixed, as it's improbable that anyone gets out of missile range and this would need more coding
	public array $distanceRangeArray = array(1=>60, 2=>60, 3=>45);
    //typical (class-S) launcher is FC 3/3/3 and warhead +3 - which would mean 6/6/6!

    /*ATYPICAL constructor: doesn't take health and power usage, but takes desired launcher type - and does appropriate modifications*/
        function __construct(int|float|array $armour, $launcherType, int|float $startArc, int|float $endArc, $base=false)
        {
		switch($launcherType){ //modifications dependent on launcher type...
			default: 
				$this->displayName = "Class-D Missile Rack";
				$maxhealth = 6;
				$this->iconPath = "ClassDMissileRack.png";
//				$this->loadingtime = 1; //fires every turn
				$this->rackExplosionThreshold = 20; //how high roll is needed for rack explosion 
				break;	
		}

		if ($base){ //mounted on base (or other stable platform): +40 launch range (launch range = distance range)
			foreach ($this->rangeArray as $key=>$rng) {
		    		$this->rangeArray[$key] += 40; 
			}         
		}

		$this->range = $this->rangeArray[1]; //base range = first range

		parent::__construct($armour, $maxhealth, 0, $startArc, $endArc);
        }

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
//		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor

//		$allFire = $ship->getAllFireOrders($gamedata->turn);

		$this->changeFiringMode($fireOrder->firingMode);  //needs to be outside the switch routine

		switch($this->firingMode){

		case 1:

			break;

		case 2:

			if (isset(MultiDefenseLauncher::$alreadyEngaged[$ship->id])) return; //target already engaged by a previous Chaff Missile

			$effectHit = 3; 
			$effectHit5 = $effectHit * 5;
			$fireOrder->pubnotes .= "<br> All non-ballistic weapon's fire by target reduced by $effectHit5 percent.";

			$allFire = $ship->getAllFireOrders($gamedata->turn);
			foreach($allFire as $fireOrder) {
				if ($fireOrder->type == 'normal') {
					if ($fireOrder->rolled > 0) {
					}else{
						$fireOrder->needed -= 3 *5; //$needed works on d100
						$fireOrder->pubnotes .= "; Chaff Missile impact, -15% to hit."; //note why hit chance does not match
						MultiDefenseLauncher::$alreadyEngaged[$ship->id] = true;
					}
				}
			}

			if ($ship instanceof FighterFlight){  //place effect on first fighter, even if it's already destroyed!
				$firstFighter = $ship->getSampleFighter();
				MultiDefenseLauncher::$alreadyEngaged[$ship->id] = true;//mark engaged        
				if($firstFighter){
					for($i=1; $i<=$effectHit;$i++){
						$crit = new tmphitreduction(-1, $ship->id, $firstFighter->id, 'tmphitreduction', $gamedata->turn, $gamedata->turn); 
						$crit->updated = true;
							$firstFighter->criticals[] =  $crit;
					}
				}
			}else{ //ship - place effcet on C&C!   */
				$CnC = $ship->getSystemByName("CnC");
				MultiDefenseLauncher::$alreadyEngaged[$ship->id] = true;//mark engaged        
				if($CnC){
					for($i=0; $i<=$effectHit;$i++){
						$crit = new tmphitreduction(-1, $ship->id, $CnC->id, 'tmphitreduction', $gamedata->turn, $gamedata->turn); 
						$crit->updated = true;
							$CnC->criticals[] =  $crit;
					}
				}
			}

			break;

		case 3:

			break;
		}

	} //endof function onDamagedSystem

	public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1: //Anti-missile
				return 0; 
				break;
			case 2: //Chaff
				return 0; 
				break;
			case 3: //Anti-Fighter
				return 15; 
				break;
			default: 
				return 0; 
				break;	
		}
	return null; }
	public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1: //Anti-missile
				$this->minDamage = 0; 
				break;
			case 2: //Chaff
				$this->minDamage = 0; 
				break;
			case 3: //Anti-Fighter
				$this->minDamage = 15; 
				break;

			default: 
				$this->minDamage = 0; 
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
	public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1: //Anti-missile
				$this->maxDamage = 0; 
				break;
			case 2: //Chaff
				$this->maxDamage = 0; 
				break;
			case 3: //Anti-Fighter
				$this->maxDamage = 15; 
				break;

			default: 
				$this->maxDamage = 0; 
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}

	public function setSystemDataWindow(int|float|null $turn): void{
		$this->data["Range"] = $this->range . '/' . $this->distanceRange;
		$this->data["Special"] = 'Multiple munitions available. This weapon may explode when damaged.';
		$this->data["Special"] .= '<br>Available munitions:';
		$this->data["Special"] .= '<br> - Anti-missile: Default mode, -30 intercept against ballistics.';
		$this->data["Special"] .= '<br> - Chaff: Range 20, Target has -15% to hit for all non-ballistics. Not cumulative.';
		$this->data["Special"] .= '<br> - Anti-Fighter: range 15, +15 FC vs fighters, dmg 15';
		parent::setSystemDataWindow($turn);
        }

    public function isInDistanceRange(?BaseShip $shooter, ?BaseShip $target, FireOrder $fireOrder): bool{
        $movement = $shooter->getLastTurnMovement($fireOrder->turn);    
        if(mathlib::getDistanceHex($movement->position,  $target) > $this->distanceRange)
        {
            $fireOrder->pubnotes .= " FIRING SHOT: Target moved out of distance range.";
            return false;
        }
        return true;
    }

    public function testCritical(BaseShip $ship, TacGamedata $gamedata, array $crits, int|float $add = 0): array{ //add testing for ammo explosion!
        $explodes = false;
        $roll = Dice::d(20);
        if ($roll >= $this->rackExplosionThreshold) $explodes = true;

        if($explodes){
            $this->ammoExplosion($ship, $gamedata, $this->rackExplosionDamage);            
            $this->addMissileCritOnSelf($ship->id, "AmmoExplosion", $gamedata);
        }else{
            $crits = parent::testCritical($ship, $gamedata, $crits, $add);
        }

        return $crits;
    } //endof function testCritical

    public function ammoExplosion(BaseShip $ship, TacGamedata $gamedata, int $damage): void{
        //first, destroy self if not yet done...
        if (!$this->isDestroyed()){
            $this->noOverkill = true;
            $fireOrder =  new FireOrder(-1, "ammoExplosion", $ship->id,  $ship->id, $this->id, -1, 
                    $gamedata->turn, 'standard', 100, 1, 1, 1, 0, null, null, 'ballistic');
            $dmgToSelf = 1000; //rely on $noOverkill instead of counting exact amount left - 1000 should be more than enough...
            $this->doDamage($ship, $ship, $this, $dmgToSelf, $fireOrder, $pos, $gamedata, true, $this->location);
        }

        //then apply damage potential as a hit...
        if($damage>0){
            $this->noOverkill = false;
            $this->damageType = 'Flash'; //should be Raking by the rules, but Flash is much easier to do - and very fitting for explosion!
            $fireOrder =  new FireOrder(-1, "ammoExplosion", $ship->id,  $ship->id, $this->id, -1, 
                    $gamedata->turn, 'flash', 100, 1, 1, 1, 0, null, null, 'ballistic');
            $this->doDamage($ship, $ship, $this, $damage, $fireOrder, null, $gamedata, false, $this->location); //show $this as target system - this will ensure its destruction, and Flash mode will take care of the rest
        }
    }

    public function addMissileCritOnSelf(?int $shipid, string $phpclass, TacGamedata $gamedata): void{
        $crit = new $phpclass(-1, $shipid, $this->id, $phpclass, $gamedata->turn);
        $crit->updated = true;
        $this->criticals[] =  $crit;
    }        

} //endof class MultiDefenseLauncher












class TestGun1 extends Weapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "NexusImprovedParticleBeam";
        public int|string|null $displayName = "Improved Particle Beam";
		public ?string $iconPath = "NexusImprovedParticleBeam.png";
	    
        public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 4;
        public int $trailLength = 10;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;
        public int|float $intercept = 2;

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals

	    public string $damageType = "Standard"; 
	    public string $weaponClass = "Matter"; 

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int{ return 5;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 5 ;      }
		
}// endof TestGun1


class TestGun2a extends TestGun1{
	
		public string $weaponClass = "Laser";
		
} // endof TestGun2a

class TestGun3 extends TestGun1{
	
		public string $weaponClass = "Antimatter";
		
} // endof TestGun3

class TestGun4 extends TestGun1{
	
		public string $weaponClass = "Projectile";
		
} // endof TestGun4


class TestGun5 extends TestGun1{
	
		public string $weaponClass = "Plasma";
		
} // endof TestGun5

class TestGun6 extends TestGun1{
	
		public string $weaponClass = "Electromagnetic";
		
} // endof TestGun6

class TestGun7 extends TestGun1{
	
		public string $weaponClass = "Molecular";
		
} // endof TestGun7

	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
?>
