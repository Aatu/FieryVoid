<?php declare(strict_types=1);
/*file for Escalation Wars universe weapons*/

// PARTICLE WEAPONS

class EWParticleLance extends Raking{
        public ?string $name = "EWParticleLance";
        public int|string|null $displayName = "Particle Lance";
	    public ?string $iconPath = "EWParticleLance.png";
	
	public array $animationArray = array(1=>'laser', 2=>'laser');
        public array $animationColor = array(255, 250, 230);
//        public $animationWidthArray = array(1=>5, 2=>3);
//        public $animationExplosionScale = 0.25;
   	    	      
	//actual weapons data
   		public array $priorityArray = array(1=>8, 2=>8);
    	public array $gunsArray = array(1=>1, 2=>2); //one Lance, but two Beam shots!
	
        public int|float $intercept = 1;	
        public array $loadingtimeArray = array(1=>2, 2=>2); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.33, 2=>0.5);
        public array $fireControlArray = array( 1=>array(2, 4, 5), 2=>array(2, 4, 5) ); 
	
		public array $weaponClassArray = array(1=>'Particle', 2=>'Particle');
		public array $firingModes = array(1=>'Lance', 2=>'Particle Cannons');
		public array $damageTypeArray = array(1=>'Raking', 2=>'Raking'); 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
			//maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ){
				$maxhealth = 12;
			}
			if ( $powerReq == 0 ){
				$powerReq = 14;
			}
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Can fire as either a Particle Lance or two Particle Cannons.';
        }
	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 3)+20; //ParticleLance
				break;
			case 2:
				return Dice::d(10, 2)+15; //ParticleCannon
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 23; //ParticleLance
				break;
			case 2:
				$this->minDamage = 17; //ParticleCannon
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 50; //ParticleLance
				break;
			case 2:
				$this->maxDamage = 35; //LightParticleCannon
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}	
	
} //end of EWParticleLance


    class EWParticleGun extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "EWParticleGun";
        public int|string|null $displayName = "Particle Gun";
		public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.15;
        public int|float $animationWidth = 2;
        public int|float $animationWidth2 = 0.2;

        public int|float $intercept = 1;
        public int|float|null $loadingtime = 2;
        public int $priority = 4;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";
        public array $firingModes = array( 1 => "Standard");
        
        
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


        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+0;   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 ;      }
    }  //endof EWParticleGun


    class EWLightParticleGun extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "EWLightParticleGun";
        public int|string|null $displayName = "Light Particle Gun";
		public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.10;
        public int|float $animationWidth = 1.5;
        public int|float $animationWidth2 = 0.2;

        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public int $priority = 3;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(1, 1, 0); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";
        public array $firingModes = array( 1 => "Standard");
        
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 2;
            }
            if ( $powerReq == 0 ){
                $powerReq = 1;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }


        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+1;   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 11 ;      }
    }  //endof EWLightParticleGun


    class EWParticleMaul extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "EWParticleMaul";
        public int|string|null $displayName = "Particle Maul";
	    public ?string $iconPath = "EWParticleMaul.png";		
		public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.10;
        public int|float $animationWidth = 1.5;
        public int|float $animationWidth2 = 0.2;

        public int|float|null $loadingtime = 3;
        public int $priority = 5;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-1, 1, 2); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";
        public array $firingModes = array( 1 => "Standard");
        
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 8;
            }
            if ( $powerReq == 0 ){
                $powerReq = 3;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }


        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 13 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }
    }  //endof EWParticleMaul
	
	
	    class EWGatlingParticleBeam extends Particle{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "EWGatlingParticleBeam";
        public int|string|null $displayName = "Gatling Particle Beam";
	    public ?string $iconPath = "EWGatlingParticleBeam.png";		
		public string $animation = "beam";
        public array $animationColor = array(255, 250, 230);
        public int|float $animationExplosionScale = 0.10;
        public int|float $animationWidth = 1.5;
        public int|float $animationWidth2 = 0.2;
		public int|float $guns = 3;

        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public int $priority = 4;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(5, 2, 2); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";
        public array $firingModes = array( 1 => "Standard");
        
        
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


        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
    }  //endof EWGatlingParticleBeam



// END PARTICLE WEAPONS


// LASER WEAPONS


class EWGatlingLaser extends Pulse{

        public ?string $name = "EWGatlingLaser";
        public int|string|null $displayName = "Gatling Laser";
		public ?string $iconPath = "EWGatlingLaser.png"; 
        public string $animation = "bolt";
        public int $trailLength = 12;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 9;
        public int|float $animationExplosionScale = 0.10;
        public int $rof = 2;
        public int|float $grouping = 20;
        public int|float $maxpulses = 5;
        public bool $uninterceptable = true; // This is a laser        
        public int|float|null $loadingtime = 2;
        public int|float $intercept = 2; 
		public bool $ballisticIntercept = true;
        public int $priority = 4; //light Standard
	protected int $useDie = 3; //die used for base number of hits

        public int|float $rangePenalty = 1;
        public array $fireControl = array(1, 1, 2); // fighters, <mediums, <capitals

		public $firingMode = "Pulse";
        public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] .= "<br>Uninterceptable";
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4; }
        public function setMinDamage(): void{ $this->minDamage = 5 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 14 ; }		
		
    } // endof EWGatlingLaser


class EWHeavyGatlingLaser extends Pulse{

        public ?string $name = "EWHeavyGatlingLaser";
        public int|string|null $displayName = "Heavy Gatling Laser";
		public ?string $iconPath = "EWHeavyGatlingLaser.png"; 
        public string $animation = "bolt";
        public int $trailLength = 12;
        public int|float $animationWidth = 4;
        public int $projectilespeed = 9;
        public int|float $animationExplosionScale = 0.10;
        public int $rof = 2;
        public int|float $grouping = 20;
        public int|float $maxpulses = 5;
        public bool $uninterceptable = true; // This is a laser        
        public int|float|null $loadingtime = 2;
        public int|float $intercept = 2; 
		public bool $ballisticIntercept = true;
        public int $priority = 6; // 
	protected int $useDie = 3; //die used for base number of hits

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(1, 1, 2); // fighters, <mediums, <capitals

		public $firingMode = "Pulse";
        public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 6;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] .= "<br>Uninterceptable";
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+5; }
        public function setMinDamage(): void{ $this->minDamage = 7 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 25 ; }		
		
    } // endof EWHeavyGatlingLaser


    class EWLightLaserBeam extends LinkedWeapon{

        public ?string $name = "EWLightLaserBeam";
        public ?string $iconPath = "EWLightLaserBeam.png";
        public int|string|null $displayName = "Light Laser Beam";
        public string $animation = "laser";
        public array $animationColor = array(220, 100, 30);
//        public $animationExplosionScale = 0.1;
//        public $animationWidth = 1;
//        public $animationWidth2 = 0.2;
        public int $priority = 3;
        public bool $uninterceptable = true; // This is a laser        
		

        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;

        public int|float $rangePenalty = 1.5;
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
			$this->data["Special"] = 'Laser. Uninterceptable. Able to intercept.';
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }

    }  // endof EWLightLaserBeam




    class EWLaserBoltFtr extends LinkedWeapon{

        public ?string $name = "EWLaserBoltFtr";
        public ?string $iconPath = "EWLightLaserBeam.png";
        public int|string|null $displayName = "Ultralight Laser Bolt";
		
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

    }  // endof EWLaserBoltFtr



    class EWTwinLaserCannon extends Laser{
     
        public ?string $name = "EWTwinLaserCannon";
        public int|string|null $displayName = "Twin Laser Cannon";  
	    public ?string $iconPath = "EWTwinLaserCannon.png";
	    
        public string $animation = "laser";
        public array $animationColor = array(255, 91, 91);
//        public $animationExplosionScale = 0.16;
//        public $animationWidth = 3;
//        public $animationWidth2 = 0.3;
        public int $priority = 8;
        public int|float|null $loadingtime = 2;
        
        public int $raking = 10;
        
        public int|float $rangePenalty = 0.5; //-1 / 2 hexes
        public array $fireControl = array(-2, 2, 3); // fighters, <mediums, <capitals 
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+14;   }
        public function setMinDamage(): void{     $this->minDamage = 16 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 34 ;      }
		
    } //endof EWTwinLaserCannon



    class EWProtoMedLaser extends Laser{
     
        public ?string $name = "EWProtoMedLaser";
        public int|string|null $displayName = "Proto Medium Laser";  
	    public ?string $iconPath = "mediumLaser.png";
	    
        public string $animation = "laser";
        public array $animationColor = array(255, 91, 91);
//        public $animationExplosionScale = 0.16;
//        public $animationWidth = 3;
//        public $animationWidth2 = 0.3;
        public int $priority = 8;
        public int|float|null $loadingtime = 3;
        
        public int $raking = 10;
        
        public int|float $rangePenalty = 0.5; //-1 / 2 hexes
        public array $fireControl = array(-5, 1, 2); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 6;
            }
            if ( $powerReq == 0 ){
                $powerReq = 6;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 13 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40 ;      }
		
    } //endof EWProtoMedLaser




    class EWRoyalLaser extends Laser{

        public ?string $name = "EWRoyalLaser";
        public int|string|null $displayName = "Royal Laser";
	    public ?string $iconPath = "EWRoyalLaser.png";

        public string $animation = "laser";
        public array $animationColor = array(220, 60, 120);
//        public $animationWidth = 4;
//        public $animationWidth2 = 0.2;

        public int|float|null $loadingtime = 3;

        public int $raking = 10;
        public int $priority = 8;
        
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-5, 2, 3); // fighters, <mediums, <capitals 
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 36 ;      }
        
        
    }  //endof EWRoyalLaser




    class EWSovereignLaser extends Laser{

        public ?string $name = "EWSovereignLaser";
        public int|string|null $displayName = "Sovereign Laser";
	    public ?string $iconPath = "EWSovereignLaser.png";

        public string $animation = "laser";
        public array $animationColor = array(220, 60, 120);
//        public $animationWidth = 6;
//        public $animationWidth2 = 0.6;

        public int|float|null $loadingtime = 4;

        public int $raking = 10;
        public int $priority = 9;
        
        public int|float $rangePenalty = 0.25;
        public array $fireControl = array(-5, 3, 4); // fighters, <mediums, <capitals 
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 14 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 50 ;      }
        
        
    }  //endof EWSovereignLaser




    class EWLaserBolt extends Weapon{
     
        public ?string $name = "EWLaserBolt";
        public int|string|null $displayName = "Laser Bolt";  
	    public ?string $iconPath = "EWLaserBolt.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(220, 60, 120);
		public array $trailColor = array(220, 60, 120);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 3;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 10;
        public int $priority = 4;
        public int|float|null $loadingtime = 1;
        public bool $uninterceptable = true; //just so nothing tries to actually intercept this weapon
        
        public int|float $rangePenalty = 1.0; //-1 / hex
        public array $fireControl = array(3, 2, 0); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
    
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
            $this->data["Special"] = "Uninterceptable.";
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
    } //endof EWLaserBolt


    class EWDualLaserBolt extends Weapon{
     
        public ?string $name = "EWDualLaserBolt";
        public int|string|null $displayName = "Dual Laser Bolt";  
	    public ?string $iconPath = "EWDualLaserBolt.png";
	    
        public string $animation = "trail";
        public array $animationColor = array(220, 60, 120);
		public array $trailColor = array(220, 60, 120);
        public int|float $animationExplosionScale = 0.16;
        public int|float $animationWidth = 3;
//        public $animationWidth2 = 0.3;
		public int $trailLength = 10;
        public int $priority = 4;
        public int|float|null $loadingtime = 1;
        public int|float $guns = 2;
        public bool $uninterceptable = true; //just so nothing tries to actually intercept this weapon
        
        public int|float $rangePenalty = 1.0; //-1 / hex
        public array $fireControl = array(3, 2, 0); // fighters, <mediums, <capitals 

		public $firingMode = "Standard";
        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
    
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

		public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Uninterceptable.";
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
    } //endof EWLaserBolt


    class EWDefenseLaser extends Weapon{
        public ?string $name = "EWDefenseLaser";
        public int|string|null $displayName = "Defense Laser";
        public ?string $iconPath = "EWDefenseLaser.png"; 
        public array $animationColor = array(255, 30, 30);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 25;
        public int|float $animationWidth = 10;
        public int $trailLength = 5;
        public int $priority = 3; //very light Standard weapons
        public bool $uninterceptable = true; // This is a laser

        public int|float|null $loadingtime = 1;

        public int|float $intercept = 2;
		public bool $ballisticIntercept = true;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, null, null); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+2; }
        public function setMinDamage(): void{ $this->minDamage = 3 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 12 ; }

    } //endof class EWDefenseLaser

    class EWDefenseLaser2 extends EWDefenseLaser{
        public ?string $name = "EWDefenseLaser2";
        public int|string|null $displayName = "Defense Laser II";
        public ?string $iconPath = "EWDefenseLaser.png"; 
        public array $animationColor = array(255, 30, 30);
        public string $animation = "bolt"; //a bolt, not beam
        public int|float $animationExplosionScale = 0.15;
        public int $projectilespeed = 25;
        public int|float $animationWidth = 10;
        public int $trailLength = 5;
        public int $priority = 3; //very light Standard weapons
        public bool $uninterceptable = true; // This is a laser

        public int|float|null $loadingtime = 1;

        public int|float $intercept = 2;
		public bool $ballisticIntercept = true;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(4, 0, 0); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable and can intercept.'; 
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+2; }
        public function setMinDamage(): void{ $this->minDamage = 3 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 12 ; }

    } //endof class EWDefenseLaser2

    class EWHETLaser extends Laser{
     
        public ?string $name = "EWHETLaser";
        public int|string|null $displayName = "HET Laser";  
	    public ?string $iconPath = "EWHETLaser.png";
	    
        public string $animation = "laser";
        public array $animationColor = array(255, 91, 91);
        public int $priority = 8;
        public int|float|null $loadingtime = 4;

        public int $ammunition = 6; //limited number of shots
        
        public int $raking = 10;
        
        public int|float $rangePenalty = 0.33; //-1 / 3 hexes
        public array $fireControl = array(-4, 1, 2); // fighters, <mediums, <capitals 
    
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 10;
            }
            if ( $powerReq == 0 ){
                $powerReq = 5;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
 
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Uses ammunition.";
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
 
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 13 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40 ;      }
		
    } //endof EWHETLaser


// END LASER WEAPONS



// PLASMA WEAPONS


    class EWPlasmaGun extends LinkedWeapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "EWPlasmaGun";
        public ?string $iconPath = "EWPlasmaGun.png";
        public int|string|null $displayName = "Plasma Gun";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 1;
        public int $trailLength = 5;
        public int $priority = 3;
    	public int|float $rangeDamagePenalty = 1;

        public int|float $intercept = 1;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 1;
        public int|float $defaultShots = 1;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;

        public string $damageType = "Standard"; 
        public string $weaponClass = "Plasma"; 
        
        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 2){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;

            if ($damagebonus >= 3) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 5) $this->priority++;
            if ($damagebonus >= 7) $this->priority++;
			
            if($nrOfShots === 1){
                $this->iconPath = "EWPlasmaGun.png";
            }
            if($nrOfShots >2){//no special icon for more than 3 linked weapons
                $this->iconPath = "lightParticleBeam3.png";
            }
			
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Plasma weapon: loses 1 damage per hex of distance. Ignores half of armor.';
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }

    }  // endof EWPlasmaGun
	
	
	    class EWUltralightPlasmaGun extends LinkedWeapon{
        public array $trailColor = array(30, 170, 255);

        public ?string $name = "EWUltralightPlasmaGun";
        public ?string $iconPath = "EWUltralightPlasmaGun.png";
        public int|string|null $displayName = "Ultralight Plasma Gun";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
        public int|float $animationExplosionScale = 0.10;
        public int $projectilespeed = 15;
        public int|float $animationWidth = 1;
        public int $trailLength = 5;
        public int $priority = 3;
    	public int|float $rangeDamagePenalty = 1;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;

        public string $damageType = "Standard"; 
        public string $weaponClass = "Plasma"; 
        
        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 2){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;

            if ($damagebonus >= 3) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 5) $this->priority++;
            if ($damagebonus >= 7) $this->priority++;
			
            if($nrOfShots === 1){
                $this->iconPath = "EWUltralightPlasmaGun.png";
            }
            if($nrOfShots >2){//no special icon for more than 3 linked weapons
                $this->iconPath = "lightParticleBeam3.png";
            }
			
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 3+$this->damagebonus ;      }

    }  // endof EWUltralightPlasmaGun


class EWPointPlasmaGun extends Plasma{
    	public ?string $name = "EWPointPlasmaGun";
        public int|string|null $displayName = "Point Plasma Gun";
		public ?string $iconPath = "EWPointPlasmaGun.png";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
    	public array $trailColor = array(75, 250, 90);
    	public int $projectilespeed = 15;
        public int|float $animationWidth = 1;
    	public int|float $animationExplosionScale = 0.10;
    	public int $trailLength = 10;
        public int $priority = 4;
    	public int|float $rangeDamagePenalty = 1;
        public int|float $guns = 2;

        public int|float $intercept = 2;
//		public $ballisticIntercept = true;
    		        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 1, 1); // fighters, <=mediums, <=capitals 


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 3;
            }
            if ( $powerReq == 0 ){
                $powerReq = 2;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 2)+0;   }
        public function setMinDamage(): void{     $this->minDamage = 2 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 /*- $this->dp*/;      }

}  // endof EWPointPlasmaGun

class EWHeavyPointPlasmaGun extends Plasma{
    	public ?string $name = "EWHeavyPointPlasmaGun";
        public int|string|null $displayName = "Heavy Point Plasma Gun";
		public ?string $iconPath = "EWHeavyPointPlasmaGun.png";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
    	public array $trailColor = array(75, 250, 90);
    	public int $projectilespeed = 15;
        public int|float $animationWidth = 5;
    	public int|float $animationExplosionScale = 0.30;
    	public int $trailLength = 20;
        public int $priority = 5;		
    	public int|float $rangeDamagePenalty = 1;
        public int|float $guns = 2;

        public int|float $intercept = 2;
//		public $ballisticIntercept = true;
    		        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 2;
        public array $fireControl = array(4, 3, 2); // fighters, <=mediums, <=capitals 


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 7;
            }
            if ( $powerReq == 0 ){
                $powerReq = 3;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+0;   }
        public function setMinDamage(): void{     $this->minDamage = 2 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 /*- $this->dp*/;      }

}  // endof EWHeavyPointPlasmaGun


class EWHeavyPlasmaGun extends Plasma{
    	public ?string $name = "EWHeavyPlasmaGun";
        public int|string|null $displayName = "Heavy Plasma Gun";
		public ?string $iconPath = "EWHeavyPlasmaGun.png";
        public string $animation = "trail";
        public array $animationColor = array(75, 250, 90);
    	public array $trailColor = array(75, 250, 90);
    	public int $projectilespeed = 10;
        public int|float $animationWidth = 3;
    	public int|float $animationExplosionScale = 0.20;
    	public int $trailLength = 15;
        public int $priority = 5;		
    	public int|float $rangeDamagePenalty = 1;
        public int|float $guns = 1;

        public int|float|null $loadingtime = 3;
			
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-5, 1, 2); // fighters, <=mediums, <=capitals 


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 5;
            }
            if ( $powerReq == 0 ){
                $powerReq = 3;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 8 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 26 /*- $this->dp*/;      }

}  // endof EWHeavyPlasmaGun



class EWPlasmaMine extends Plasma{
        public ?string $name = "EWPlasmaMine";
        public int|string|null $displayName = "Plasma Mine";
		    public ?string $iconPath = "EWPlasmaMine.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    
        public bool $useOEW = false;

        public bool $ballistic = true; //missile
        public int|float $range = 30;
        public int $distanceRange = 30;
        
        public int|float|null $loadingtime = 3; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(null, 0, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 5; 
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Plasma"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Plasma"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+0;   }
        public function setMinDamage(): void{     $this->minDamage = 2;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20;      }
}//endof EWPlasmaMine







class EWPlasmaArc extends PlasmaStream {

	public ?string $name = "EWPlasmaArc";
	public int|string|null $displayName = "Plasma Arc";
    public ?string $iconPath = "EWPlasmaArc.png";
	
	public string $animation = "laser";
	public int $priority = 1; //early, due to armor reduction effect
		        
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		if ( $maxhealth == 0 ) $maxhealth = 5;
		if ( $powerReq == 0 ) $powerReq = 4;
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}
        
	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,2)+4;   }
	public function setMinDamage(): void{     $this->minDamage = 6 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 24 ;      }
	
}





// END PLASMA WEAPONS




// BALLISTIC WEAPONS


class EWOMissileRack extends MissileLauncher
{
    public ?string $name = "EWOMissileRack";
    public int|string|null $displayName = "Class-O Missile Rack";
    public int|float $range = 20;
    public int $distanceRange = 60;
    public int|float|null $loadingtime = 3;
    public ?string $iconPath = "missile1.png";

    public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals 
    
    public function getDamage(?FireOrder $fireOrder): int
    {
        return 20;
    }
    public function setMinDamage(): void{     $this->minDamage = 20 ;}
    public function setMaxDamage(): void{     $this->maxDamage = 20 ;}     
} // end of EWOMissileRack


class EWRocketLauncher extends Torpedo{
        public ?string $name = "EWRocketLauncher";
        public int|string|null $displayName = "Rocket Launcher";
		    public ?string $iconPath = "EWRocketLauncher.png";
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
		public int|float $guns = 1;
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 1, 1); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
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
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Benefits from offensive EW.';			
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{ 
		
			return Dice::d(6, 2)+2;   
		}

        public function setMinDamage(): void{     $this->minDamage = 4;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14;      }
}//endof EWRocketLauncher



class EWRangedRocketLauncher extends Torpedo{
        public ?string $name = "EWRangedRocketLauncher";
        public int|string|null $displayName = "Ranged Rocket Launcher";
		    public ?string $iconPath = "EWRocketLauncher.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 16;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 30;
		public int|float $guns = 1;
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 1, 1); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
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
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
		
			return Dice::d(6, 2)+2;   
		}

        public function setMinDamage(): void{     $this->minDamage = 4;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14;      }
}//endof EWRangedRocketLauncher


class EWDualRocketLauncher extends Torpedo{
        public ?string $name = "EWDualRocketLauncher";
        public int|string|null $displayName = "Dual Rocket Launcher";
		    public ?string $iconPath = "EWDualRocketLauncher.png";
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
		public int|float $guns = 2;
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 1, 1); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(6, 2)+2;   
		}

        public function setMinDamage(): void{     $this->minDamage = 4;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14;      }
}//endof EWDualRocketLauncher



class EWRangedDualRocketLauncher extends Torpedo{
        public ?string $name = "EWRangedDualRocketLauncher";
        public int|string|null $displayName = "Ranged Dual Rocket Launcher";
		    public ?string $iconPath = "EWDualRocketLauncher.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.2;
        public int $projectilespeed = 16;
        public int|float $animationWidth = 4;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 30;
		public int|float $guns = 2;
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 1, 1); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(6, 2)+2;   
		}

        public function setMinDamage(): void{     $this->minDamage = 4;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14;      }
}//endof EWRangedDualRocketLauncher


class EWHeavyRocketLauncher extends Torpedo{
        public ?string $name = "EWHeavyRocketLauncher";
        public int|string|null $displayName = "Heavy Rocket Launcher";
		    public ?string $iconPath = "EWHeavyRocketLauncher.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.4;
        public int $projectilespeed = 12;
        public int|float $animationWidth = 6;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 25;
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(0, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 6; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(10, 2)+4;   
		}

        public function setMinDamage(): void{     $this->minDamage = 6;      }
        public function setMaxDamage(): void{     $this->maxDamage = 24;      }
}//endof EWHeavyRocketLauncher



class EWRangedHeavyRocketLauncher extends EWHeavyRocketLauncher {
        public ?string $name = "EWRangedHeavyRocketLauncher";
        public int|string|null $displayName = "Ranged Heavy Rocket Launcher";
	    public ?string $iconPath = "EWHeavyRocketLauncher.png";

        public int|float $range = 50;
		
}//endof EWRangedHeavyRocketLauncher



class EWRangedDualHeavyRocketLauncher extends Torpedo{
        public ?string $name = "EWRangedDualHeavyRocketLauncher";
        public int|string|null $displayName = "Ranged Dual Heavy Rocket Launcher";
		    public ?string $iconPath = "EWRangedDualHeavyRocketLauncher.png";
        public string $animation = "trail";
        public array $trailColor = array(11, 224, 255);
        public array $animationColor = array(50, 50, 50);
        public int|float $animationExplosionScale = 0.4;
        public int $projectilespeed = 16;
        public int|float $animationWidth = 6;
        public int $trailLength = 100;    

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 50;
        
        public int|float|null $loadingtime = 1; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(0, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 6; //Standard weapon
	    
	public $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Benefits from offensive EW.';			
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(10, 2)+4;   
		}

        public function setMinDamage(): void{     $this->minDamage = 6;      }
        public function setMaxDamage(): void{     $this->maxDamage = 24;      }
}//endof EWRangedDualHeavyRocketLauncher



class EWFighterTorpedoLauncher extends FighterMissileRack
{
    public ?string $name = "EWFighterTorpedoLauncher";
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
        1 => "LPM"
    );
    
    function __construct(int $maxAmount, int $startArc, int $endArc){
        parent::__construct($maxAmount, $startArc, $endArc);
        
        $LPMine = new EWLightPlasmaMine($startArc, $endArc, $this->fireControl);
        
        $this->missileArray = array(
            1 => $LPMine
        );
        
        $this->maxAmount = $maxAmount;
    }
    
}

class EWLightPlasmaMine extends MissileFB
{
    public ?string $name = "EWLightPlasmaMine";
    public string $missileClass = "LPM";
    public int|string|null $displayName = "Light Plasma Mine";
    public int|float $cost = 8;
    //public $surCharge = 0;
	public int $warheadDamage = 10;
    public $amount = 0;
    public int|float $range = 15;
    public int $distanceRange = 15;
    public int|float $hitChanceMod = 0;
    public int $priority = 3;
	public string $damageType = "Standard";
	public string $weaponClass = "Plasma";
	
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Plasma. Ignores half of armor.";
		}
    
    function __construct(int|float $startArc, int|float $endArc, ?array $fireControl=null){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6,2);   }
    public function setMinDamage(): void{     $this->minDamage = 2;      }
    public function setMaxDamage(): void{     $this->maxDamage = 12;      }        
} // end EWLightPlasmaMine



    class EWNuclearTorpedo extends Torpedo{
        public ?string $name = "EWNuclearTorpedo";
        public int|string|null $displayName = "Nuclear Torpedo";
        public ?string $iconPath = "EWNuclearTorpedo.png";
        public int|float $range = 25;
        public int|float|null $loadingtime = 4;
        
        public string $weaponClass = "Plasma"; //deals Plasma, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Flash"; 
        
        public array $fireControl = array(-5, 1, 2); // fighters, <mediums, <capitals 
        
        public array $trailColor = array(75, 230, 90);
        public string $animation = "trail";
        public array $animationColor = array(75, 230, 90);
        public int|float $animationExplosionScale = 0.6;
        public int $projectilespeed = 11;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;
        public int $priority = 1; //Flash! should strike first (?)
        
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
        
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 5);   }
        public function setMinDamage(): void{     $this->minDamage = 5;      }
        public function setMaxDamage(): void{     $this->maxDamage = 50;      }
    
    }//endof class EWNuclearTorpedo

    class EWNuclearMine extends Torpedo{
        public ?string $name = "EWNuclearMine";
        public int|string|null $displayName = "Nuclear Mine";
        public ?string $iconPath = "EWNuclearTorpedo.png";
        public int|float $range = 1;
        public int|float|null $loadingtime = 4;
        public int $ammunition = 2;
        public bool $uninterceptable = true;        
        
        public string $weaponClass = "Plasma"; //deals Plasma, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Flash"; 
        
        public array $fireControl = array(-5, 1, 2); // fighters, <mediums, <capitals 
        
        public array $trailColor = array(75, 230, 90);
        public string $animation = "trail";
        public array $animationColor = array(75, 230, 90);
        public int|float $animationExplosionScale = 0.6;
        public int $projectilespeed = 11;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;
        public int $priority = 1; //Flash! should strike first (?)
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 1;
            }
            if ( $powerReq == 0 ){
                $powerReq = 3;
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
			$this->data["Special"] .= "Ignores half of armor.";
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
            parent::fire($gamedata, $fireOrder);
            $ship = $gamedata->getShipById($fireOrder->shooterid);
            $ammo = $this->ammunition;			
            $this->ammunition--; //Deduct round just fired
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);			
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 6);   }
        public function setMinDamage(): void{     $this->minDamage = 6;      }
        public function setMaxDamage(): void{     $this->maxDamage = 60;      }
    
    }//endof class EWNuclearTorpedoMine

    class EWRangedNuclearTorpedo extends EWNuclearTorpedo{

        public ?string $name = "EWRangedNuclearTorpedo";
        public int|string|null $displayName = "Ranged Nuclear Torpedo";
        public int|float $range = 60;

    }//endof class EWRangedNuclearTorpedo


class EWPulseTorpedo extends Pulse{

        public ?string $name = "EWPulseTorpedo";
        public int|string|null $displayName = "Pulse Torpedo";
		public ?string $iconPath = "EWPulseTorpedo.png";
        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
		public int|float $range = 20;
//		public $distanceRange = 35;		
        public string $animation = "trail";
        public array $animationColor = array(192, 192, 192);
    	public array $trailColor = array(215, 126, 111);
        public int $trailLength = 45;
        public int|float $animationWidth = 2;
        public int $projectilespeed = 5;
        public int|float $animationExplosionScale = 0.15;
        public int $rof = 2;
        public int|float $grouping = 20;
        public int|float $maxpulses = 6;
        public int $priority = 5;
	protected int $useDie = 5; //die used for base number of hits	
        
        public int|float|null $loadingtime = 2;
        
        public int|float $rangePenalty = 0;
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals 

		public $firingMode = "Ballistic";
        public string $damageType = "Pulse"; 
        public string $weaponClass = "Pulse"; 
        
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

        public function setSystemDataWindow(int|float|null $turn): void{            
            parent::setSystemDataWindow($turn);
//            $this->data["Pulses"] = 'D2';            
//			$this->data["Special"] .= '<br>Max 4 pulse. +1 per 25%';			
			$this->data["Special"] .= '<br>Benefits from offensive EW.';			
        }

	
        public function getDamage(?FireOrder $fireOrder): int{        return 8;   }
    }  // endof EWPulseTorpedo





// END BALLISTIC WEAPONS


// GRAVITIC WEAPONS


class EWGraviticTractingRod extends Weapon implements SpecialAbility {

    public ?string $name = "EWGraviticTractingRod";
    public int|string|null $displayName = "Gravitic Tracting Rod";
	public ?string $iconPath = "EWGraviticTractingRod.png";
    public string $animation = "laser";
    public array $animationColor = array(102, 255, 00);	
    public int|float $animationExplosionScale = 1.0; //single hex explosion
    public int $priority = 1; 
	public bool $hextarget = false; //Toggle to switch between hexTarget and normalTarget modes
	public bool $hidetarget = true;   
	public array $specialAbilities = array("PreFiring");
	public int|bool|null $specialAbilityValue = true; //so it is actually recognized as special ability!  		
	public string $damageType = "Standard"; //irrelevant, really
	public string $weaponClass = "Gravitic";
	public bool $uninterceptable = true; //although I don't think a weapon exists that could intercept it...
	public bool $doNotIntercept = true; //although I don't think a weapon exists that could intercept it...
	public int|float|null $loadingtime = 3;
    public int|float $rangePenalty = 2;
    public bool $canTargetAll = true; //Allows weapon to target allies AND enemies, pass to Front End in strpForJson()	
    public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals 
	public bool $preFires = true;
    public bool $canSplitShots = true;
    public int|float|string|null $moveDistance = "";
    public bool $showHexagonArc = true; 
    public bool $specialHitChanceCalculation = true;			
	public int|float $repairPriority = 6;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired

    public array $firingModes = array(
		1 => "Standard - GN",
        2 => "Priorty - GN"
	);

    protected array $possibleCriticals = array(14 => "ReducedRange");

	public function getSpecialAbilityValue(?array $args): int|bool|null
    {
		return $this->specialAbilityValue;
	}

    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){

		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
			$maxhealth = 10;
		}
		if ( $powerReq == 0 ){
			$powerReq = 6;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        TractingRodHandler::addTractingRod($this);//so all Targeting Array are accessible together.
    }

     public function setSystemDataWindow(int|float|null $turn): void{
        $this->data["Special"] = "Move Distance: each Tracting Rod rolls D3 at the start of Pre-Firing for its max movement range - shown on mouse over and in the targeting overlay.";
        $this->data["Special"] .= "<br>Only ONE Tracting Rod may affect a ship per turn, though more may be fired at it.";
        $this->data["Special"] .= "<br>Standard (S) mode: the rod with the largest Move Distance takes priority.";
        $this->data["Special"] .= "<br>Priority (P) mode: takes priority over all other Tracting Rods.";
        $this->data["Special"] .= "<br>-15% to hit Ancient enemies and units with Gravitic drives (not allies).";
        $this->data["Special"] .= "<br>Can target allies.";
		parent::setSystemDataWindow($turn);  
    }   

	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void{            
        if($fireOrder->damageclass == 'tractingRodMoveHex'){
				$fireOrder->needed = 100; //always true
				$fireOrder->updated = true;
        }else{
            parent::calculateHitBase($gamedata, $fireOrder);

            if($fireOrder->targetid != -1){
                $target = $gamedata->getShipById($fireOrder->targetid);
                $shooter = $this->getUnit();

                if($target->gravitic || $target->factionAge >= 3){ 
                    $fireOrder->needed -= 15; //-15% to hit gravitic and/or Ancient targets. 
                }

                if($shooter->team == $target->team){ //Let's make penalty only for enemy units
                    $launchPos = $this->getFiringHex($gamedata, $fireOrder); 
                    $targetPos = $target->getHexPos();                       
                    $distance = mathlib::getDistanceHex($launchPos, $targetPos);

                    $rangePen = $this->calculateRangePenalty($distance);
                    $fireOrder->needed += $rangePen * 5; //refund range penalty for friendly units since OEW lock on allies not possible.            
                }   
            }
        }
	}    

    public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{   
		if($fireOrder->damageclass == 'tractingRodMoveHex'){		
			return; //Don't roll targeting shots, to remove them from animations.
		}else{	                        
            parent::fire($gamedata, $fireOrder);  
        }        
    }
	
    protected function beforeDamage(BaseShip $target, BaseShip $shooter, FireOrder $fireOrder, ?OffsetCoordinate $pos, TacGamedata $gamedata): void{   
        if($fireOrder->damageclass == 'gravitic'){ //should only process the grav net's first fireOrder (pertains to actual shot) and then get gravNetPos from 2nd hexTarget order         
            $targetSize = null;
            $shooterSize = null;

                $primaryTractingRod = TractingRodHandler::getPrimaryTractingRodPerTarget($target);
                if($this == $primaryTractingRod){//check if THIS gravity net is the primary gravity net(Primary is defined as gravity net that hits a given target with largest move distance)
                    $fireOrder->pubnotes = "<br>Ship has been forced to move by a Tracting Rod.";
                    $this->doTractingRodMove($target, $fireOrder->id, $gamedata);
                }
        }
    }  

    private function doTractingRodMove($target, $graviticOrderID, TacGamedata $gamedata): void{
        $allFireOrders = $this->getFireOrders($gamedata->turn);
        $tractingRodMovePosOrder = null; //var to hold grav net move position order, ie the hexTarget order.
        $tractingRodMovePos = null; //var to hold grav net move target hex.

        foreach($allFireOrders as $fireOrderCheck){ //find the gravNetMoveHex order and then process. If it does not exist do not process.
            if ($fireOrderCheck->damageclass == 'tractingRodMoveHex'){
                $tractingRodMovePosOrder = $fireOrderCheck;	
                $xpos = $tractingRodMovePosOrder->x; //get x coord for movement
                $ypos = $tractingRodMovePosOrder->y; //get y coord for movement
                $orderID = $tractingRodMovePosOrder->id;

                $lastMove = $target->getLastMovement(); //get target ship's last movement to ensure heading, speed and facing are conserved. 
                //Create new movement order to target ship to grav net target hex.
                //$id, $type, OffsetCoordinate $position, $xOffset, $yOffset, $speed, $heading, $facing, $pre, $turn, $value, $at_initiative)
                $gravNetMove = new MovementOrder(null, "prefire", new OffsetCoordinate($xpos, $ypos), 0, 0, $lastMove->speed, $lastMove->heading, $lastMove->facing, false, $gamedata->turn, $graviticOrderID, 0);

                //Add shifted movement order to database and in-memory movement array
                //so subsequent prefire weapons see the updated position.
                Manager::insertSingleMovement($gamedata->id, $target->id, $gravNetMove);
                $target->setMovement($gravNetMove);				
                break;
            }
        }         
    }    
	
    public function generateIndividualNotes(TacGamedata $gameData, DBManager $dbManager): void{ //dbManager is necessary for Initial phase only
		$ship = $this->getUnit();

        switch($gameData->phase){
					
				case 2: //Movement phase
                    if($ship->userid == $gameData->forPlayer){ //only own ships, otherwise bad things may happen!
						//load existing data first - at this point ship is rudimentary, without data from database!
						$listNotes = $dbManager->getIndividualNotesForShip($gameData, $gameData->turn, $ship->id);	
						//roll a D3 to determine how far THIS gravity net can move a ship	                    				
                        $currentResult = Dice::d(3, 1); //dice size, number of rolls, determined max move for gravity net
                        $notekey = 'tractingRodMove';
                        $noteHuman = 'Tracting Rod Max Move: '.strval($currentResult);
                        $notevalue = $currentResult;
                        $this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$notevalue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue
                    }  
		break;	       
        }
    }

    public function onIndividualNotesLoaded(TacGamedata $gameData): void{     
        switch($gameData->phase){
            case 1:
                $this->moveDistance = "TBD: PreFirePhase"; //set moveDistance back to TBD: PreFirePhase until next prefire phase, then display newly rolled value.

            case 5: //get the current turns gravity net max movement value in PreFile phase   
            foreach ($this->individualNotes as $currNote) {
                    if ($currNote->turn == $gameData->turn) {               
                        if ($currNote->notekey == 'tractingRodMove') {
                            $this->moveDistance = $currNote->notevalue; 
                        }
                    }
                }                
        break;
        }
    }

	public function getDamage(?FireOrder $fireOrder): int{       return 0;   } //no actual damage
	public function setMinDamage(): void{     $this->minDamage = 0 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson(); 
        $strippedSystem->showHexagonArc = $this->showHexagonArc;  
        //$strippedSystem->canTargetAll = $this->canTargetAll;
        $strippedSystem->moveDistance = $this->moveDistance;                                        
        return $strippedSystem;
	}	

}    //end of class EWGraviticTractingRod




class TractingRodHandler { 
	public $name = "TractingRodHandler";
	private static $tractingRods = array();	
	
	//should be called by every Targeting Array on creation!
	public static function addTractingRod(ShipSystem $weapon): void{
		self::$tractingRods[] = $weapon;		
	}

    public static function getPrimaryTractingRodPerTarget(BaseShip $target){//returns the primary gravity net, highest priorty, highest movement and hitting grav net, per target
        $hittingTractingRodsOnTarget = self::getHittingTractingRodsOnTarget($target); //get all hitting gravity nets on the same target.
        $priorityTractingRods = self::getPriorityTractingRods($hittingTractingRodsOnTarget); //see if any priority mode grav nets exist

        if(count($priorityTractingRods) > 0){
            $primaryTractingRod = self::getLargestMovement($priorityTractingRods); //find largestMove Priority grav net   
        }else{
            $primaryTractingRod = self::getLargestMovement($hittingTractingRodsOnTarget); //find largestMove out of all hitting nets (no priority grav net/s designated)
        }
        return $primaryTractingRod;
    }

    private static function getHittingTractingRodsOnTarget(BaseShip $target): array{//get all gravity nets that target same target and hit.
        $hittingTractingRodsOnTarget = array();
        foreach(self::$tractingRods as $tractingRod){            
            foreach($tractingRod->fireOrders as $fireOrder){                
                $fireOrderTargetid = $fireOrder->targetid;//current fireorder targetid
                $currTargetid = $target->id; //current gravity net's targetid
                if($fireOrderTargetid == $currTargetid){//make sure target of processing gravity net matches current gravity net
                    $shotsHit = $fireOrder->shotshit;
                        if($shotsHit == 1){ //make sure the current grav net hit             
                            $hittingTractingRodsOnTarget[] = $tractingRod; //add hitting gravity net with same target to array (as processing gravity net).
                        }
                }
            }          
        }
        return $hittingTractingRodsOnTarget;
    }

    private static function getPriorityTractingRods(array $tractingRods): array{//find all grav nets firing in Priority mode
        $priorityTractingRods = array();
		Debug::log(json_encode("before loop"));
        foreach($tractingRods as $tractingRod){ 
            foreach($tractingRod->fireOrders as $fireOrder){                
                if($fireOrder->firingMode == 2){ //find priorty grav nets
                    $priorityTractingRods[] = $tractingRod;
                }                
            }
        }   
		Debug::log(json_encode("after loop"));
        return $priorityTractingRods; 
    }

	private static function getLargestMovement(array $tractingRods){ //get Gravity Net with largest movement potential
        $largestMovementValue = 0; //set inital movement range to 0;
        $largestTractingRod = null;        
        foreach($tractingRods as $tractingRod){ 
            foreach($tractingRod->fireOrders as $fireOrder){                
                if($tractingRod->moveDistance > $largestMovementValue){
                    $largestMovementValue = $tractingRod->moveDistance;
                    $largestTractingRod = $tractingRod;
                }                
            }
        }
        return $largestTractingRod;
    }	  
}






// END GRAVITIC WEAPONS


// ELECTROMAGNETIC WEAPONS


    class EWEMTorpedo extends Torpedo{
        public ?string $name = "EWEMTorpedo";
        public int|string|null $displayName = "EM Torpedo";
        public ?string $iconPath = "EWEMTorpedo.png";
        public int|float|null $loadingtime = 3;
		public bool $specialRangeCalculation = true; //to inform front end that it should use weapon-specific range penalty calculation - such a method should be present in .js!
        
        public string $weaponClass = "Electromagnetic"; //deals Electromagnetic, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Flash"; 
        
        public array $fireControl = array(-6, 1, 3); // fighters, <mediums, <capitals 
        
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
                $maxhealth = 6;
            }
            if ( $powerReq == 0 ){
                $powerReq = 5;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Ignores armor and deactivates power using systems.";
			$this->data["Special"] .= "<br>+4 to criticals and +2 to dropout rolls";
			$this->data["Special"] .= "<br>This weapon suffers range penalty (like direct fire weapons do), but only after first 20 hexes of distance.";
		}

		public int|float $rangePenalty = 1; //-1 hex - BUT ONLY AFTER 20 HEXES

	    //override standard to skip first 20 hexes when calculating range penalty
	    /*public function calculateRangePenalty(OffsetCoordinate $pos, BaseShip $target)
	    {
			$targetPos = $target->getHexPos();
			$dis = mathlib::getDistanceHex($pos, $targetPos);
			$dis = max(0,$dis-20);//first 20 hexes are "free"

			$rangePenalty = ($this->rangePenalty * $dis);
			$notes = "shooter: " . $pos->q . "," . $pos->r . " target: " . $targetPos->q . "," . $targetPos->r . " dis: $dis, rangePenalty: $rangePenalty";
			return Array("rp" => $rangePenalty, "notes" => $notes);
	    }*/	
		public function calculateRangePenalty(int|float $distance): int|float{
			$rangePenalty = 0;//base penalty
			$rangePenalty += $this->rangePenalty * max(0,$distance-20); //everything above X hexes receives range penalty
			return $rangePenalty;
		}

	//ignore armor; advanced armor halves effect (due to this weapon being Electromagnetic)
	public function getSystemArmourBase(BaseShip $target, ShipSystem $system, TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos = null): int|float{
		if (WeaponEM::isTargetEMResistant($target,$system)){
			$returnArmour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
			$returnArmour = floor($returnArmour/2);
			return $returnArmour;
		}else{
			return 0;
		}
	}

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);	        
		if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor
		if ($ship instanceof FighterFlight) {
			$system->critRollMod+=2;
			return;
		}
		if ($system->powerReq > 0 || $system->canOffLine){
			if (!WeaponEM::resistsShutdown($ship, $fireOrder)) $system->addCritical($ship->id, "ForcedOfflineOneTurn", $gamedata); //EM hardening: a d6 of 1 resists the shutdown (tabletop)
		}
		$system->critRollMod += 4;
	}
		
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20;      }
    
    }//endof class EWEMTorpedo
	
	

    class EWElectronPolarizer extends Weapon{
        public ?string $name = "EWElectronPolarizer";
        public int|string|null $displayName = "Electron Polarizer";
        public ?string $iconPath = "EWElectronPolarizer.png";
        public int|float|null $loadingtime = 4;
        
        public string $weaponClass = "Electromagnetic"; //deals Electromagnetic, not Ballistic, damage. Should be Ballistic(Plasma), but I had to choose ;)
        public string $damageType = "Flash"; 
        
		public int|float $rangePenalty = 0.33; //-1 / 3 hexes
        public array $fireControl = array(null, 2, 2); // fighters, <mediums, <capitals 
        
        public array $trailColor = array(75, 230, 90);
        public string $animation = "beam";
        public array $animationColor = array(75, 230, 90);
        public int|float $animationExplosionScale = 0.3;
//        public $projectilespeed = 11;
        public int|float $animationWidth = 10;
        public int $trailLength = 10;
        public int $priority = 1; //Flash! should strike first (?)
        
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
        
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "+3 to criticals and +2 to dropout rolls";
		}

	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{
		$crit = null;
		if (WeaponEM::isTargetEMResistant($ship,$system)) return;
		if ($ship instanceof FighterFlight) 2;
		if ($system->powerReq > 0 || $system->canOffLine){
			if (!WeaponEM::resistsShutdown($ship, $fireOrder)) $system->addCritical($ship->id, "ForcedOfflineOneTurn", $gamedata); //EM hardening: a d6 of 1 resists the shutdown (tabletop)
		}
		$system->critRollMod += 3;
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);	        
	}
		
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 5);   }
        public function setMinDamage(): void{     $this->minDamage = 5;      }
        public function setMaxDamage(): void{     $this->maxDamage = 50;      }
    
    }//endof class EWElectronPolarizer	
	


// END ELECTROMAGNETIC WEAPONS


// MATTER WEAPONS


    class EWLightGaussCannon extends MatterCannon
    {
        public ?string $name = "EWLightGaussCannon";
        public int|string|null $displayName = "Light Gauss Cannon";
        public ?string $iconPath = "EWLightGaussCannon.png"; 		
        public string $animation = "trail";
        public array $animationColor = array(250, 250, 190);
        public int $projectilespeed = 28;
        public int|float $animationWidth = 3;
        public int|float $animationExplosionScale = 0.15;
        public int $trailLength = 6;
        
        public int|float|null $loadingtime = 1;
        public int $priority = 9; // Matter weapon	

        public string $damageType = "Matter"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-2, 2, 1); // fighters, <mediums, <capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+3; }
        public function setMinDamage(): void{ $this->minDamage = 4 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 13 ; }
    }


    class EWEarlyRailgun extends MatterCannon
    {
        public ?string $name = "EWEarlyRailgun";
        public int|string|null $displayName = "Early Railgun";
        public ?string $iconPath = "EWEarlyRailgun.png"; 		
        public string $animation = "trail";
        public array $animationColor = array(250, 250, 190);
        public int $projectilespeed = 28;
        public int|float $animationWidth = 3;
        public int|float $animationExplosionScale = 0.15;
        public int $trailLength = 6;
        
        public int|float|null $loadingtime = 3;
        public int $priority = 9; // Matter weapon	

        public string $damageType = "Matter"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-3, 2, 2); // fighters, <mediums, <capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 9;
            if ( $powerReq == 0 ) $powerReq = 6;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+2; }
        public function setMinDamage(): void{ $this->minDamage = 4 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 22 ; }
    }  // end EWEarlyRailgun


// END MATTER WEAPONS





class ChoukaMineLauncher extends BallisticMineLauncher{
	public ?string $name = "ChoukaMineLauncher";
    public int|string|null $displayName = "Mine Launcher";
    public ?string $iconPath = "BallisticMineLauncher.png";

    // Overrides parent — Chouka launcher spawns its own mine types.
    public array $spawnableClasses = [
        'spawnCaptorMineVA',
        'spawnCaptorMineVB',
        'spawnCaptorMineVC',
    ];
	
    public int|float $range = 30;
    public int $distanceRange = 60;   
    
	//basic launcher data, before being modified by actual missiles
	protected array $basicFC=array(0,0,0);
	protected int $basicRange = 30;
	protected int $basicDistanceRange = 60; //Just so scattering past 30 hexes doesn't cause an issue.
	
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, ShipSystem $magazine, bool $base=false)
	{
		if ( $maxhealth == 0 ) $maxhealth = 7;
            	if ( $powerReq == 0 ) $powerReq = 4;

		//Set mine availability! (Cannot fire missiles like S-Rack)
		if(!$this->availableAmmoAlreadySet){
			$this->ammoClassesArray = array();
			$this->ammoClassesArray[] =  new AmmoVedasA();			
			$this->ammoClassesArray[] =  new AmmoVedasB();					
			$this->ammoClassesArray[] =  new AmmoVedasC();					
			$this->availableAmmoAlreadySet = true;
		}	            		
            						
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc, $magazine, $base); //Parent routines take care of the rest
	}   
	
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		$this->data["Range"] = $this->range; //Don't need to display distanceRange like Missile Racks do :)
		$this->data["Special"] = 'Available firing modes depend on ammo, tracked in Ammo Magazine system.';
		$this->data["Special"] = 'Hex-targeted weapon, 25% chance to scatter.';
		$this->data["Special"] .= '<br>Attacks the closest ship within its radius of the hex where it detonates (random if tied); can be intercepted.';
		$this->data["Special"] .= '<br>Ammo type sets damage, to-hit and radius:';
		$this->data["Special"] .= '<br> - A-Vedas: 12 damage, +3 to hit, 4 hex radius.';
		$this->data["Special"] .= '<br> - B-Vedas: 15 damage, +4 to hit, 5 hex radius.';
		$this->data["Special"] .= '<br> - C-Vedas: 18 damage, +6 to hit, 6 hex radius.';
		$this->data["Special"] .= '<br>With no target, the mine stays in place until destroyed or a target appears.';
		$this->data["Special"] .= '<br>Mines: see Fiery Void FAQ.';
	}	
	
    public function createLoiteringMine(TacGamedata $gamedata, $fireOrder, ?BaseShip $shooter, $mineRange, $IFFSystem): void{
		$mine = null;
		switch($mineRange){ //We can discern mine type here by it's range.
			case 8:
				$mine = new spawnCaptorMineVA($gamedata->id, $shooter->userid, "Vedas-A Captor Mine", $shooter->slot);					
				break;
			case 9:
				$mine = new spawnCaptorMineVB($gamedata->id, $shooter->userid, "Vedas-B Captor Mine", $shooter->slot);
				break;
			case 10:
				$mine = new spawnCaptorMineVC($gamedata->id, $shooter->userid, "Vedas-C Captor Mine", $shooter->slot);			
				break;
			default:
				$mine = new spawnCaptorMineVA($gamedata->id, $shooter->userid, "Vedas-A Captor Mine", $shooter->slot);
				break;			
		}	
		if($mine !== null) {
			$shipid = Manager::insertSingleShip($gamedata, $mine, $shooter->userid);
			$mine->spawned = $gamedata->turn;

			if($IFFSystem){ //Pass IFF enhancement on to newly created mine!
				Manager::insertSingleEnhancement($gamedata, $shipid, 'IFF_SYS', 1, 'Identify Friend or Foe (IFF) System');
			}

		//Create new movement orders to $targetPos.
        $deployMine = new MovementOrder(null, "deploy", new OffsetCoordinate($fireOrder->x, $fireOrder->y), 0, 0, 0, 0, 0, false, $gamedata->turn, 0, 0);
		//Add movement order to database
		Manager::insertSingleMovement($gamedata->id, $shipid, $deployMine);	

        // Initialize weapon loading so the mine doesn't spawn uncharged
        $mine->id = $shipid;
        SystemData::initSystemData($gamedata->turn, $gamedata->id);
        foreach ($mine->systems as $system) {
            $system->setInitialSystemData($mine);
            if ($system instanceof Weapon) {
                $load = $system->getStartLoading();
                if ($load) {
                    $load->loading = $system->loadingtime; // Set to fully loaded
                    SystemData::addDataForSystem($system->id, 0, $shipid, $load->toJSON());
                }
            }
        }
        Manager::insertSystemData(SystemData::getAndPurgeAllSystemData());

			//Now create a note so we remember what turn mine was created.
			$note = new IndividualNote(
						-1,
						$gamedata->id,
						1, // Set to 1 so the note is loaded in replay for all turns
						1, 
						$shooter->id,
						$this->id,
						$shipid,
						"New Mine spawned",
						$gamedata->turn
			);

			Manager::insertIndividualNote($note);

		}
	}


} //endof class ChoukaMineLauncher




class EWFlakBattery extends Weapon {        
    public ?string $name = "EWFlakBattery";
    public int|string|null $displayName = "Flak Battery";
    public ?string $iconPath = "EWFlakBattery.png";
    public string $animation = "ball";
    public array $animationColor = array(75, 250, 90);    	
    public int|float $animationExplosionScale = 0.5;
    public bool $noProjectile = true;

    public bool $ballistic = false;
    public bool $hextarget = true;
    public bool $hidetarget = false;
    public int $priority = 1;

    public bool $uninterceptable = true;
    public bool $doNotIntercept = true;
	public bool $canInterceptUninterceptable = true; //able to intercept shots that are normally uninterceptable, eg. Lasers
    public bool $useOEW = false;
        		
    public int|float|null $loadingtime = 1;
    public int|float $intercept = 3;

    public int|float|string|null $tohitPenalty = 0;
    public int|float|string|null $damagePenalty = 0;        
         		
    public int|float $range = 1;
    public int|float $rangePenalty = 0;

	public array $priorityArray = array(1 => 1);   
	public $firingMode = 1;
	
    public int|bool $boostable = false;

    public array $weaponClassArray = array(1 => 'Matter');
    public array $damageTypeArray = array(1 => 'Matter');
//    public $firingMode = "Offensive";
        
    public array $firingModes = array(
        1 => "Anti-Fighter",
    );

    public array $fireControlArray = array(1 => array(0, null, null)); // fighters only

    protected bool $autoHit = true;

    protected array $possibleCriticals = array(
        17 => array("OutputReduced1", "ReducedRangeValue")
    );

    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
        if ($maxhealth == 0) $maxhealth = 4;
        if ($powerReq == 0) $powerReq = 1;            
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

    public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void {
        $this->changeFiringMode($fireOrder->firingMode);
            
        $fireOrder->needed = 100;				
        $fireOrder->updated = true;
        $fireOrder->shots = 1;					
        $fireOrder->notes .= 'Flak Battery shot.';
    }		

    public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void {
        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        $this->changeFiringMode($fireOrder->firingMode);

        $rolled = Dice::d(100);
        $fireOrder->rolled = $rolled;
        $fireOrder->shotshit = 1;

        $fireOrder->pubnotes .= "Flak Battery deals D6 Matter damage to all fighters in hex.";

        $target = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
        $ships = $gamedata->getShipsInDistance($target);
                    
        foreach ($ships as $targetShip) {
            if ($targetShip instanceof FighterFlight) {
                $this->AOEdamage($targetShip, $shooter, $fireOrder, $gamedata);
            }
        }

        TacGamedata::$lastFiringResolutionNo++;
        $fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;
        $fireOrder->rolled = max(1, $fireOrder->rolled);
        $fireOrder->updated = true;		
    }

    public function AOEdamage($target, ?BaseShip $shooter, FireOrder $fireOrder, TacGamedata $gamedata): void {
        if ($target->isDestroyed()) return;
            
        foreach ($target->systems as $fighter) {
            if ($fighter == null || $fighter->isDestroyed()) {
                continue;
            }
                
            $damage = $this->getDamage($fireOrder);
            $damage = $this->getDamageMod($damage, $shooter, $target, null, $gamedata);
            $damage -= $target->getDamageMod($shooter, null, $gamedata->turn, $this);

            $this->doDamage($target, $shooter, $fighter, $damage, $fireOrder, null, $gamedata, false);
        }
    }

    public function getDamage(?FireOrder $fireOrder): int|float {
        return Dice::d(6, 1);
    }

    public function setMinDamage(): void {
        $this->minDamage = 1;
        $this->minDamageArray[$this->firingMode] = $this->minDamage;
    }							
    
    public function setMaxDamage(): void {
        $this->maxDamage = 6;
        $this->maxDamageArray[$this->firingMode] = $this->maxDamage;
    }

    public function setSystemDataWindow(int|float|null $turn): void {
        parent::setSystemDataWindow($turn);
        if (!isset($this->data["Special"])) {
            $this->data["Special"] = '';
        } else {
            $this->data["Special"] .= '<br>';
        }
        $this->data["Special"] .= 'Deals D6 Matter damage to all fighters in targeted hex.';
        $this->data["Special"] .= '<br>Can intercept lasers.';
//        $this->data["Special"] .= '<br>Multiple Sand Casters may each deal damage independently.';
    }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();    
        $strippedSystem->autoHit = $this->autoHit;
        $strippedSystem->noProjectile = $this->noProjectile;
        return $strippedSystem;
    }

} // end of class EWFlakBattery


    class EWEMLaser extends Laser{        
        public ?string $name = "EWEMLaser";
        public ?string $iconPath = "EWEMLaser.png";
        public int|string|null $displayName = "EM Laser";
        public string $animation = "laser";
        public array $animationColor = array(160, 0, 255);
	
        public int $priority = 8; //light Raking
        public int|float|null $loadingtime = 3;
        public int $raking = 10;
        
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-3, 2, 3); // fighters, <mediums, <capitals 
        
        public string $damageType = "Raking"; 
        public string $weaponClass = "Electromagnetic"; 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 5;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
		protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
			$system->critRollMod += 3;
		    parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);	            
		} //endof function onDamagedSystem

    public function setSystemDataWindow(int|float|null $turn): void {
        parent::setSystemDataWindow($turn);
        if (!isset($this->data["Special"])) {
            $this->data["Special"] = '';
        } else {
            $this->data["Special"] .= '<br>';
        }
        $this->data["Special"] .= 'Electromagnetic class laser.';
        $this->data["Special"] .= '<br>Causes +3 to criticals';
//        $this->data["Special"] .= '<br>Multiple Sand Casters may each deal damage independently.';
    }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 13 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40 ;      }    
		
    } //EWEMLaser

    class EWHvyEMLaser extends Laser{        
        public ?string $name = "EWHvyEMLaser";
        public ?string $iconPath = "EWHvyEMLaser.png";
        public int|string|null $displayName = "Heavy EM Laser";
        public string $animation = "laser";
        public array $animationColor = array(160, 0, 255);
	
        public int $priority = 8; //light Raking
        public int|float|null $loadingtime = 4;
        public int $raking = 10;
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-4, 2, 3); // fighters, <mediums, <capitals 
        
        public string $damageType = "Raking"; 
        public string $weaponClass = "Electromagnetic"; 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 7;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
		protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
			$system->critRollMod += 4;
		    parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);	            
		} //endof function onDamagedSystem

    public function setSystemDataWindow(int|float|null $turn): void {
        parent::setSystemDataWindow($turn);
        if (!isset($this->data["Special"])) {
            $this->data["Special"] = '';
        } else {
            $this->data["Special"] .= '<br>';
        }
        $this->data["Special"] .= 'Electromagnetic class laser.';
        $this->data["Special"] .= '<br>Causes +4 to criticals';
//        $this->data["Special"] .= '<br>Multiple Sand Casters may each deal damage independently.';
    }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+16;   }
        public function setMinDamage(): void{     $this->minDamage = 20 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 56 ;      }    
		
    } //EWHvyEMLaser



?>