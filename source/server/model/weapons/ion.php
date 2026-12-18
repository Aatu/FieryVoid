<?php declare(strict_types=1);


class IonBolt extends Weapon{
    public array $trailColor = array(30, 170, 255);

    public ?string $name = "ionBolt";
    public int|string|null $displayName = "Ion Bolt";
    public string $animation = "bolt";
    public array $animationColor = array(127, 0, 255);
	/*
    public $animationExplosionScale = 0.15;
    public $projectilespeed = 12;
    public $animationWidth = 3;
    public $trailLength = 20;
    */
	
    public int $priority = 6; //very heavy fighter weapon... even if borderline!

    public int|float|null $loadingtime = 2;
    public int|float|null $shots = 1;

    public int|float $rangePenalty = 1;
    public array $fireControl = array(-4, 0, 0); // fighters, <mediums, <capitals 
    public bool $exclusive = true;
    
    public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    public string $weaponClass = "Ion"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

    function __construct(int $startArc, int $endArc){
        parent::__construct(0, 1, 0, $startArc, $endArc);

    }    

    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 3);  }
    public function setMinDamage(): void{     $this->minDamage = 3 ;      }
    public function setMaxDamage(): void{     $this->maxDamage = 18 ;      }

}


class IonCannon extends Raking{
    public ?string $name = "ionCannon";
    public int|string|null $displayName = "Ion Cannon";
    //public $animation = "trail";
    public string $animation = "laser"; //more fitting for Raking, and faster at long range
    public array $animationColor = array(127, 0, 255);
	/*
    public $animationExplosionScale = 0.25;
    public $animationWidth = 3;//4;
    public $animationWidth2 = 0.3;
    public $trailLength = 24;
    */
	
    public int $priority = 8; //light Raking weapon
    
    public int|float $intercept = 1;
    public int|float|null $loadingtime = 2;
    public int|float|null $shots = 1;

    public int|float $rangePenalty = 0.25;
    public array $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals 
    
    public string $damageType = "Raking"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    public string $weaponClass = "Ion"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

        public array $firingModes = array( 1 => "Raking");  
    
    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
    {
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+10;  }
    public function setMinDamage(): void{     $this->minDamage = 12 ;      }
    public function setMaxDamage(): void{     $this->maxDamage = 30 ;      }
}


//CUSTOM weapon
class ImprovedIonCannon extends Raking{
    public ?string $name = "improvedIonCannon";
    public int|string|null $displayName = "Improved Ion Cannon";   
    public string $animation = "laser"; //more fitting for Raking, and faster at long range
    public array $animationColor = array(127, 0, 255);
	/*
    public $animationExplosionScale = 0.25;
    public $animationWidth = 3;//4;
    public $animationWidth2 = 0.3;
    */
	
    public int|float $intercept = 1;
    public int $priority = 8;

    public int|float|null $loadingtime = 2;
    public int|float|null $shots = 1;

    public int|float $rangePenalty = 0.25;
    public array $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals 

    public string $damageType = "Raking"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    public string $weaponClass = "Ion"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

        public array $firingModes = array( 1 => "Raking");
    
    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
    {
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }
        
    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+15;  }
    public function setMinDamage(): void{     $this->minDamage = 17 ;      }
    public function setMaxDamage(): void{     $this->maxDamage = 35 ;      }
}


    /*Cascor fighter weapon*/
    class Ionizer extends LinkedWeapon{
        public ?string $name = "Ionizer";
        public ?string $iconPath = "ionizer2.png";
        public int|string|null $displayName = "Ionizer";        
        
        //public $animation = "laser"; //deals Standard damage, but that's due to beam having short duration - it's a laser beam in nature; 
	    //most such weapons do use Bolt animation, but her it serves to make them stand out!
		public string $animation = "bolt"; //let's make it Bolt after all - more fitting with other fighter weapons
        public array $animationColor = array(160, 0, 255);
	    /*
        public $animationExplosionScale = 0.1;
        public $animationWidth = 2;
        public $animationWidth2 = 0.2;
        */
	    
        public int $priority = 3; //rather light weapons!
        public int|float $intercept = 0; //Lasers cannot intercept!
        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        public bool $uninterceptable = true;//not-interceptable weapon - described as Ion+Laser originally
        public string $damageType = "Standard"; 
        public string $weaponClass = "Ion"; 
        
        function __construct(int $startArc, int $endArc, int $nrOfShots = 2){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            //$this->intercept = $nrOfShots; //Lasers cannot intercept!
            if($nrOfShots === 1){
                $this->iconPath = "ionizer1.png";
            }
            if($nrOfShots >2){//no special icon for more than 3 linked weapons
                $this->iconPath = "ionizer3.png";
            }
			
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            }	    
            $this->data["Special"] .= "Uninterceptable."; 
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3,2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }
    }



    /*CUSTOM Cascor fighter antiship weapon*/
    class IonizerHvy extends LinkedWeapon{
        public ?string $name = "IonizerHvy";
        public ?string $iconPath = "ionizerHvy2.png";
        public int|string|null $displayName = "Heavy Ionizer";        
        
        //public $animation = "laser"; //deals Standard damage, but that's due to beam having short duration - it's a laser beam in nature; 
	    //most such weapons do use Bolt animation, but her it serves to make them stand out!
		public string $animation = "bolt"; //let's make it Bolt after all - more fitting with other fighter weapons
        public array $animationColor = array(160, 0, 255);
	    /*
        public $animationExplosionScale = 0.1;
        public $animationWidth = 2;
        public $animationWidth2 = 0.2;
        */
	    
        public int $priority = 5; //rather heavy weapons!
        public int|float $intercept = 0; //Lasers cannot intercept!
        public int|float|null $loadingtime = 2; //RoF 1/2turns
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
        public int|float $rangePenalty = 2;
        public array $fireControl = array(-3, 0, 0); // fighters, <mediums, <capitals
		public bool $exclusive = true; //exclusive weapon
        public bool $uninterceptable = true;//not-interceptable weapon - described as Ion+Laser originally
        public string $damageType = "Standard"; 
        public string $weaponClass = "Ion"; 
        
        function __construct(int $startArc, int $endArc, int $nrOfShots = 2){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            //$this->intercept = $nrOfShots; //Lasers cannot intercept!
            if($nrOfShots === 1){
                $this->iconPath = "ionizerHvy1.png";
            }
            if($nrOfShots >2){//no special icon for more than 3 linked weapons
                $this->iconPath = "ionizerHvy3.png";
            }
			
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            }	    
            $this->data["Special"] .= "Uninterceptable."; 
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3,3)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
    }


    /*Cascor weapon*/
    class IonicLaser extends Laser{        
        public ?string $name = "IonicLaser";
        public ?string $iconPath = "ionicLaser.png";
        public int|string|null $displayName = "Ionic Laser";
        public string $animation = "laser";
        public array $animationColor = array(160, 0, 255);
	    /*
        public $animationExplosionScale = 0.18;
        public $animationWidth = 3;
        public $animationWidth2 = 0.3;
	*/
	
        public int $priority = 8; //light Raking
        public int|float|null $loadingtime = 2;
        public int $raking = 10;
        
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-3, 2, 3); // fighters, <mediums, <capitals 
        
        public string $damageType = "Raking"; 
        public string $weaponClass = "Ion"; 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            /* Laser class itself marks Uninterceptable
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            }	    
            $this->data["Special"] .= "Uninterceptable."; 
            */
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+8;   }
        public function setMinDamage(): void{     $this->minDamage = 11 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 38 ;      }    
    }


    /*Cascor weapon*/
    class DualIonBolter extends Weapon{
        public ?string $name = "DualIonBolter";
        public int|string|null $displayName = "Dual Ion Bolter";
        public ?string $iconPath = "dualIonBolter.png";
        
        public string $animation = "trail";
        public array $animationColor = array(127, 0, 255);
	    /*
        public $animationExplosionScale = 0.2;
        public $projectilespeed = 16;
        public $animationWidth = 3;
        public $trailLength = 3;
        */
	    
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
        
        public function getDamage(?FireOrder $fireOrder): int{        return 8;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 8 ;      }
    }


?>
