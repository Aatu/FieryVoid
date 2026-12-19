<?php declare(strict_types=1);
/*file for Star Wars - Clone Wars universe weapons*/

    class CWHeavyTurbolaser extends Weapon{
     
        public ?string $name = "CWHeavyTurbolaser";
        public int|string|null $displayName = "Heavy Turbolaser";  
	    public ?string $iconPath = "HeavyParticleBeam.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 6;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 18;
        public int $priority = 7;
        public int|float|null $loadingtime = 2;
        public int|float $intercept = 1;
        
        public int|float $rangePenalty = 0.5; //-1 / 2 hexes
        public array $fireControl = array(-4, 2, 4); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 6;
            }
            if ( $powerReq == 0 ){
                $powerReq = 4;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 26 ;      }
    } //endof CWHeavyTurbolaser


    class CWTwinHeavyTurbolaser extends Weapon{
     
        public ?string $name = "CWTwinHeavyTurbolaser";
        public int|string|null $displayName = "Twin Heavy Turbolaser";  
	    public ?string $iconPath = "heavyArray.png";
	    
        public string $animation = "bolt";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 6;
//        public $animationWidth2 = 0.3;
        public int $projectilespeed = 20;
		public int $trailLength = 18;
        public int $priority = 7;
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 1;
        
        public int|float $rangePenalty = 0.5; //-1 / 2 hexes
        public array $fireControl = array(-4, 2, 4); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 26 ;      }
    } //endof CWTwinHeavyTurbolaser


    class CWQuadHeavyTurbolaser extends Weapon{
     
        public ?string $name = "CWQuadHeavyTurbolaser";
        public int|string|null $displayName = "Quad Heavy Turbolaser";  
	    public ?string $iconPath = "quadParticleBeam.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 6;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 18;
        public int $priority = 7;
        public int|float|null $loadingtime = 1;
		public int|float $guns = 2;
        
        public int|float $rangePenalty = 0.5; //-1 / 2 hexes
        public array $fireControl = array(-4, 2, 4); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 10;
            }
            if ( $powerReq == 0 ){
                $powerReq = 6;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 26 ;      }
    } //endof CWQuadHeavyTurbolaser


    class CWTurbolaser extends Weapon{
     
        public ?string $name = "CWTurbolaser";
        public int|string|null $displayName = "Turbolaser";  
	    public ?string $iconPath = "stdParticleBeam.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 6;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 18;
        public int $priority = 6;
        public int|float|null $loadingtime = 2;
        public int|float $intercept = 1;
        
        public int|float $rangePenalty = 0.66; //-2 / 3 hexes
        public array $fireControl = array(-2, 2, 3); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16 ;      }

    } //endof CWTurbolaser


    class CWTwinTurbolaser extends Weapon{
     
        public ?string $name = "CWTwinTurbolaser";
        public int|string|null $displayName = "Twin Turbolaser";  
	    public ?string $iconPath = "twinArray.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 6;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 18;
        public int $priority = 6;
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 1;
        
        public int|float $rangePenalty = 0.66; //-2 / 3 hexes
        public array $fireControl = array(-2, 2, 3); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16 ;      }

    } //endof CWTwinTurbolaser


    class CWQuadTurbolaser extends Weapon{
     
        public ?string $name = "CWQuadTurbolaser";
        public int|string|null $displayName = "Quad Turbolaser";  
	    public ?string $iconPath = "starwars/clonewars/quad_turbolaser.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 6;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 18;
        public int $priority = 6;
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 1;
		public int|float $guns = 2;
		
        public int|float $rangePenalty = 0.66; //-2 / 3 hexes
        public array $fireControl = array(-2, 2, 3); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16 ;      }

    } //endof CWQuadTurbolaser


    class CWLaserCannon extends Weapon{
     
        public ?string $name = "CWLaserCannon";
        public int|string|null $displayName = "Laser Cannon";  
	    public ?string $iconPath = "lightLaser.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 6;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 18;
        public int $priority = 5;
        public int|float|null $loadingtime = 2;
        public int|float $intercept = 1;
        
        public int|float $rangePenalty = 1; //-1 / hex
        public array $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 2;
            }
            if ( $powerReq == 0 ){
                $powerReq = 1;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }

    } //endof CWLaserCannon


    class CWTwinLaserCannon extends Weapon{
     
        public ?string $name = "CWTwinLaserCannon";
        public int|string|null $displayName = "Twin Laser Cannon";  
	    public ?string $iconPath = "EWTwinLaserCannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 5;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 18;
        public int $priority = 6;
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 1;
        
        public int|float $rangePenalty = 1; //-1 / hex
        public array $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }

    } //endof CWTwinLaserCannon


    class CWQuadLaserCannon extends Weapon{
     
        public ?string $name = "CWQuadLaserCannon";
        public int|string|null $displayName = "Quad Laser Cannon";  
	    public ?string $iconPath = "EWTwinLaserCannon.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 6;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 18;
        public int $priority = 5;
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 1;
		public int|float $guns = 2;
		
        public int|float $rangePenalty = 1; //-1 / hex
        public array $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }

    } //endof CWQuadLaserCannon


    class CWPointDefenseLaser extends Weapon{
     
        public ?string $name = "CWPointDefenseLaser";
        public int|string|null $displayName = "Point Defense Laser";  
	    public ?string $iconPath = "NexusPointDefenseLaser.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(245, 0, 0);
		public array $trailColor = array(245, 0, 0);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 6;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 18;
        public int $priority = 4;
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
        
        public int|float $rangePenalty = 2; //-2 / hex
        public array $fireControl = array(4, null, null); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        public bool $uninterceptable = true; // This is a laser

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }

    } //endof CWPointDefenseLaser


class CWConcussionMissile extends Torpedo{
        public ?string $name = "CWConcussionMissile";
        public int|string|null $displayName = "Concussion Missile";
		    public ?string $iconPath = "starwars/mjsCapConcussion1.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = false; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 15;
		public int|float $guns = 1;
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(null, 1, 3); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 7; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 0;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Benefits from offensive EW.';			
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 30;   }
        public function setMinDamage(): void{     $this->minDamage = 30;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30;      }

}//endof CWConcussionMissile


class CWProtonTorpedo extends Torpedo{
        public ?string $name = "CWProtonTorpedo";
        public int|string|null $displayName = "Proton Torpedo";
		    public ?string $iconPath = "starwars/mjsCapProton1.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 30;
		public int|float $guns = 1;
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(null, 1, 3); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 7; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Benefits from offensive EW.';			
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 15;   }
        public function setMinDamage(): void{     $this->minDamage = 15;      }
        public function setMaxDamage(): void{     $this->maxDamage = 15;      }

}//endof CWConcussionMissile


class CWIonCannon extends Weapon{
	public ?string $name = "CWIonCannon";
	public int|string|null $displayName = "Ion Cannon";
    public ?string $iconPath = "starwars/mjsIonMedium1.png";
		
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
//	public $noOverkill = true;
		        
	public int|float|null $loadingtime = 2;
	public int $priority = 10; //as antiship weapon, going last
	public array $priorityAFArray = array(1=>3); //as antifighter weapon, going early
			
	public int|float $rangePenalty = 1;
	public array $fireControl = array(-1, 3, 3); // fighters, <=mediums, <=capitals 
	
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}	      
		$this->data["Special"] .= "Effect depends on system hit:";    
		$this->data["Special"] .= "<br> - Structure: Reactor output reduced by 2."; 
		$this->data["Special"] .= "<br> - Powered system: forced shutdown next turn."; 
		$this->data["Special"] .= "<br> - Other system: critical roll forced (at +4)."; 
		$this->data["Special"] .= "<br> - Fighter: immediate dropout (excluding superheavy)."; 
//		$this->data["Special"] .= "<br>Automatically hits EM shield if interposed.";
		$this->data["Special"] .= "<br>Does not affect units protected by Advanced Armor.";  	
	}	
	
	//Burst Beams ignore armor; advanced armor halves effect (due to weapon being Electromagnetic)
//	public function getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos = null){
//		if (WeaponEM::isTargetEMResistant($target,$system)){
//			$returnArmour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
//			$returnArmour = floor($returnArmour/2);
//			return $returnArmour;
//		}else{
//			return 0;
//		}
//	}
	
		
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
				$reactor = $ship->getSystemByName("Reactor");
				$loss = 'OutputReduced' . WeaponEM::powerLoss($ship, 2); //EM hardening: one point less (tabletop)
				$crit = new $loss(-2, $ship->id, $reactor->id, $loss, $gamedata->turn);
				$crit->updated = true;
				$reactor->criticals[] =  $crit;
			}else if ($system->powerReq > 0 || $system->canOffLine ){
				if (!WeaponEM::resistsShutdown($ship, $fireOrder)) $system->addCritical($ship->id, "ForcedOfflineOneTurn", $gamedata); //EM hardening: a d6 of 1 resists the shutdown (tabletop)
			} else { //force critical roll at +4
				$system->forceCriticalRoll = true;
				$system->critRollMod += 4;
			}
		}
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);        
	}		

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+6;   }
	public function setMinDamage(): void{     $this->minDamage = 7;      }
	public function setMaxDamage(): void{     $this->maxDamage = 16;      }

}//endof class CWIonCannon


class CWHeavyIonCannon extends Weapon{
	public ?string $name = "CWHeavyIonCannon";
	public int|string|null $displayName = "Heavy Ion Cannon";
    public ?string $iconPath = "starwars/mjsIonHvy1.png";
		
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
//	public $noOverkill = true;
		        
	public int|float|null $loadingtime = 3;
	public int $priority = 10; //as antiship weapon, going last
	public array $priorityAFArray = array(1=>3); //as antifighter weapon, going early
			
	public int|float $rangePenalty = 0.66;
	public array $fireControl = array(-2, 3, 3); // fighters, <=mediums, <=capitals 
	
	public string $damageType = "Standard"; //(first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
	public string $weaponClass = "Electromagnetic"; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}	      
		$this->data["Special"] .= "Effect depends on system hit:";    
		$this->data["Special"] .= "<br> - Structure: Reactor output reduced by 4."; 
		$this->data["Special"] .= "<br> - Powered system: forced shutdown next turn."; 
		$this->data["Special"] .= "<br> - Other system: critical roll forced (at +4)."; 
		$this->data["Special"] .= "<br> - Fighter: immediate dropout (excluding superheavy)."; 
//		$this->data["Special"] .= "<br>Automatically hits EM shield if interposed.";
		$this->data["Special"] .= "<br>Does not affect units protected by Advanced Armor.";  	
	}	
	
	//Burst Beams ignore armor; advanced armor halves effect (due to weapon being Electromagnetic)
//	public function getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos = null){
//		if (WeaponEM::isTargetEMResistant($target,$system)){
//			$returnArmour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
//			$returnArmour = floor($returnArmour/2);
//			return $returnArmour;
//		}else{
//			return 0;
//		}
//	}
	
		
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
				$reactor = $ship->getSystemByName("Reactor");
				$loss = 'OutputReduced' . WeaponEM::powerLoss($ship, 4); //EM hardening: one point less (tabletop)
				$crit = new $loss(-4, $ship->id, $reactor->id, $loss, $gamedata->turn);
				$crit->updated = true;
				$reactor->criticals[] =  $crit;
			}else if ($system->powerReq > 0 || $system->canOffLine ){
				if (!WeaponEM::resistsShutdown($ship, $fireOrder)) $system->addCritical($ship->id, "ForcedOfflineOneTurn", $gamedata); //EM hardening: a d6 of 1 resists the shutdown (tabletop)
			} else { //force critical roll at +4
				$system->forceCriticalRoll = true;
				$system->critRollMod += 4;
			}
		}
	}		

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+6;   }
	public function setMinDamage(): void{     $this->minDamage = 8;      }
	public function setMaxDamage(): void{     $this->maxDamage = 26;      }

}//endof class CWHeavyIonCannon


class CWShield extends Shield implements DefensiveSystem{
    public ?string $name = "CWShield";
    public int|string|null $displayName = "Shield";
    public ?string $iconPath = "shield.png";
//    public $boostable = true; //$this->boostEfficiency and $this->maxBoostLevel in __construct() 
//    public $baseOutput = 0; //base output, before boost
	
	
 	protected array $possibleCriticals = array( //different than usual B5Wars shield
            16=>"OutputReduced1",
            23=>array("OutputReduced1", "OutputReduced1")
	);
	
    function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $shieldFactor, int|float $startArc, int|float $endArc){
        // shieldfactor is handled as output.
        parent::__construct($armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc);
//	$this->baseOutput = $shieldFactor;
//	$this->boostEfficiency = $powerReq;
//	$this->maxBoostLevel = min(2,$shieldFactor); //maximum of +2 effect, costs $powerReq each - but can't more than double shield!
    }
	
//    public function onConstructed($ship, $turn, $phase){
//        parent::onConstructed($ship, $turn, $phase);
//		$this->tohitPenalty = 0;
//		$this->damagePenalty = $this->getOutput();
//    }
	
    public function getDefensiveHitChangeMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{ //no defensive hit chance change
            return 0;
    }
    private function checkIsFighterUnderShield(BaseShip $target, BaseShip $shooter, ShipSystem $weapon): bool{ //no flying under SW shield
        return false;
    }
	
    public function getDefensiveDamageMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
        if($this->isDestroyed($turn-1) || $this->isOfflineOnTurn()) return 0; //destroyed shield gives no protection
        $output = $this->output; //+ $this->getBoostLevel($turn);
		//Ballistic, Matter, SWIon - passes through!
		//if($weapon->weaponClass == 'Ballistic' || $weapon->weaponClass == 'Matter' || $weapon->weaponClass == 'SWIon' || $weapon->weaponClass == 'Ramming') $output = 0;
		//BALANCE CHANGE - Matter weapons are affected at half efficiency (important vs eg. Orieni and Belt Alliance)
//		$output += $this->outputMod; //outputMod itself is negative!
//		if($weapon->weaponClass == 'Ballistic' || $weapon->weaponClass == 'SWIon' || $weapon->weaponClass == 'Ramming') $output = 0;
//		if($weapon->weaponClass == 'Matter') $output = ceil($output/2);
//		if($weapon->damageType == 'Raking') $output = 2*$output;//Raking - double effect!
		$output=max(0,$output); //no less than 0!
        return $output;
    }
	
    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		//$this->output = $this->baseOutput + $this->getBoostLevel($turn); //handled in front end
//		$this->data["Basic Strength"] = $this->baseOutput;    
		/* standard shield text is misleading!	
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		*/
		$this->data["Special"] = "Reduces damage done by incoming shots (by shield rating), but does not decrease profile."; 
		$this->data["Special"] .= "<br>Cannot be flown under."; 
//		$this->data["Special"] .= "<br>Does not protect from Ramming, Ballistic, StarWars Ion damage."; 
//		$this->data["Special"] .= "<br>Doubly effective vs Raking weapons."; 
//		$this->data["Special"] .= "<br>Half efficiency (round up) vs Matter weapons (game balance, irrelevant in-universe)."; 
//		$this->data["Special"] .= "<br>Can be boosted."; 
	}
	  
//        private function getBoostLevel($turn){
//            $boostLevel = 0;
//            foreach ($this->power as $i){
//                    if ($i->turn != $turn) continue;
//                    if ($i->type == 2){
//                            $boostLevel += $i->amount;
//                    }
//            }
 //           return $boostLevel;
//        }
	
} //endof class CWShield




    class CWLaserCannonsFtr extends LinkedWeapon{

        public ?string $name = "CWLaserCannonsFtr";
        public ?string $iconPath = "EWLightLaserBeam.png";
        public int|string|null $displayName = "Laser Cannons";
		
        public string $animation = "trail";
        public array $animationColor = array(220, 60, 120);
		public array $trailColor = array(220, 60, 120);
        public int|float $animationExplosionScale = 0.1;
        public int|float $animationWidth = 3;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 10;
        public bool $uninterceptable = true; // This is a laser        
        public int|float $intercept = 2;
		public bool $ballisticIntercept = true;
		
        public int $priority = 3;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Laser"; 
        private int|float $damagebonus = 0;
        
        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 2){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;

            if ($damagebonus >= 3) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 5) $this->priority++;
            if ($damagebonus >= 7) $this->priority++;
			
            if($nrOfShots === 1){
                $this->iconPath = "EWLightLaserBeamSingle.png";
            }
            if($nrOfShots >2){//no special icon for more than 3 linked weapons
                $this->iconPath = "lightParticleBeam3.png";
            }
			
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Laser. Uninterceptable. Able to intercept ballistics.';
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }

    }  // endof CWLaserCannonsFtr




class CWFighterTorpedoLauncher extends FighterMissileRack
{
    public ?string $name = "NexusFighterTorpedoLauncher";
    public int|string|null $displayName = "Fighter Torpedo Launcher";
    public int|float|null $loadingtime = 1;
    public ?string $iconPath = "fighterTorpedo.png";
    public int|float $rangeMod = 0;
    public $firingMode = 1;
    public int|float|array $maxAmount = 0;
    protected int $distanceRangeMod = 0;
	public string $weaponClass = "Standard";
    public int $priority = 4; //priority: typical fighter weapon (correct for Light Ballistic Torpedo's 2d6)

    public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 
    
    public array $firingModes = array(
        1 => "FCM"
    );
    
    function __construct(int $maxAmount, int $startArc, int $endArc){
        parent::__construct($maxAmount, $startArc, $endArc);
        
        $FCM = new CWConcussionFtr($startArc, $endArc, $this->fireControl);
        
        $this->missileArray = array(
            1 => $FCM
        );
        
        $this->maxAmount = $maxAmount;
    }
    
}


class CWConcussionFtr extends MissileFB
{
    public ?string $name = "CWConcussionFtr";
    public string $missileClass = "FCM";
    public int|string|null $displayName = "Fighter Concussion Missile";
    public int|float $cost = 8;
    //public $surCharge = 0;
	public int $warheadDamage = 12;
    public $amount = 0;
    public int|float $range = 6;
    public int $distanceRange = 18;
    public int|float $hitChanceMod = 0;
    public int $priority = 3;
	public string $damageType = "Standard";
	public string $weaponClass = "Standard";
	
    function __construct(int|float $startArc, int|float $endArc, ?array $fireControl=null){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage(?FireOrder $fireOrder): int{        return 12;   }
    public function setMinDamage(): void{     $this->minDamage = 12;      }
    public function setMaxDamage(): void{     $this->maxDamage = 12;      }        
	
} // end CWConcussionFtr


class CWFighterProtonLauncher extends FighterMissileRack
{
    public ?string $name = "NexusFighterTorpedoLauncher";
    public int|string|null $displayName = "Fighter Torpedo Launcher";
    public int|float|null $loadingtime = 1;
    public ?string $iconPath = "fighterTorpedo.png";
    public int|float $rangeMod = 0;
    public $firingMode = 1;
    public int|float|array $maxAmount = 0;
    protected int $distanceRangeMod = 0;
	public string $weaponClass = "Standard";
    public int $priority = 4; //priority: typical fighter weapon (correct for Light Ballistic Torpedo's 2d6)

    public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 
    
    public array $firingModes = array(
        1 => "FPT"
    );
    
    function __construct(int $maxAmount, int $startArc, int $endArc){
        parent::__construct($maxAmount, $startArc, $endArc);
        
        $FPT = new CWProtonFtr($startArc, $endArc, $this->fireControl);
        
        $this->missileArray = array(
            1 => $FPT
        );
        
        $this->maxAmount = $maxAmount;
    }
    
}

class CWProtonFtr extends MissileFB
{
    public ?string $name = "CWProtonFtr";
    public string $missileClass = "FPT";
    public int|string|null $displayName = "Fighter Proton Torpedo";
    public int|float $cost = 8;
    //public $surCharge = 0;
	public int $warheadDamage = 10;
    public $amount = 0;
    public int|float $range = 10;
    public int $distanceRange = 30;
    public int|float $hitChanceMod = 0;
    public int $priority = 3;
	public string $damageType = "Standard";
	public string $weaponClass = "Standard";
	
    function __construct(int|float $startArc, int|float $endArc, ?array $fireControl=null){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
    public function setMinDamage(): void{     $this->minDamage = 10;      }
    public function setMaxDamage(): void{     $this->maxDamage = 10;      }        
	
} // end CWProtonFtr



/* class CWFtrConcussion extends FighterMissileRack
{
    public $name = "CWFtrConcussion";
    public $displayName = "Concussion Missile Launcher";
    public $loadingtime = 1;
    public $iconPath = "starwars/mjsLightConcussion1.png";
    public $rangeMod = 0;
    public $firingMode = 1;
    public $maxAmount = 0;
    public $cost = 8;
    public $damage = 12;
    public $amount = 0;
    public $range = 8;
    protected $distanceRangeMod = 0;

    public $priority = 3; //priority: typical fighter weapon (correct for Light Ballistic Torpedo's 2d6)

    public $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 
    
    public $firingModes = array(
        1 => "Con"
    );
    
    function __construct($maxAmount, $startArc, $endArc){
        parent::__construct($maxAmount, $startArc, $endArc);
        
        $ConM = new CWFtrConcussion($startArc, $endArc, $this->fireControl);
        
        $this->missileArray = array(
            1 => $ConM
        );
        
        $this->maxAmount = $maxAmount;
    }
    
}  */




?>