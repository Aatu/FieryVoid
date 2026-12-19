<?php declare(strict_types=1);

class Plasma extends Weapon{
	public int $priority = 6;
	public string $damageType = "Standard"; 
	public string $weaponClass = "Plasma"; 
        public string $animation = "bolt";
        public array $animationColor = array(75, 250, 90);

	function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
	    parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}
	
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if ($this->rangeDamagePenalty <> 0){
			$this->data["Special"] = "Does less damage over distance (".$this->rangeDamagePenalty." per hex).<br>";
		}else{
			$this->data["Special"] = "";
		}
		$this->data["Special"] .= "Ignores half of armor.";
	}
	
	public function setSystemData(string $data, ?int $subsystem): void{
		parent::setSystemData($data, $subsystem);
		$this->setMinDamage();
		$this->setMaxDamage();
	}
		
} //endof class Plasma



    class PlasmaAccelerator extends Plasma{
		public ?string $name = "plasmaAccelerator";
        public int|string|null $displayName = "Plasma Accelerator";
	    /*
        public $animation = "trail";
        public $animationColor = array(75, 250, 90);
		public $trailColor = array(75, 250, 90);
		public $projectilespeed = 15;
        public $animationWidth = 4;
		public $animationExplosionScale = 0.40;
		public $trailLength = 30;
		*/
		public int|float $rangeDamagePenalty = 1;
        
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 3;
		
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-4, 1, 3); // fighters, <=mediums, <=capitals 


	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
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
		$this->data["Special"] .= "<br> - 1 turn: 1d10+4"; 
		$this->data["Special"] .= "<br> - 2 turns: 2d10+8"; 
		$this->data["Special"] .= "<br> - 3 turns (full): 4d10+12"; 
	}

	public function getDamage(?FireOrder $fireOrder): int|float|null{
            switch($this->turnsloaded){
                case 0:
                case 1:
                    return Dice::d(10)+4;
			    	break;
                case 2:
                    return Dice::d(10, 2)+8;
			    	break;
                default:
                    return Dice::d(10,4)+12;
			    	break;
            }
	return null; }
        
        public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 5 ;
                    break;
                case 2:
                    $this->minDamage = 10 ;  
                    break;
                default:
                    $this->minDamage = 16 ;  
                    break;
            }
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 14 ;
                    break;
                case 2:
                    $this->maxDamage = 28 ;  
                    break;
                default:
                    $this->maxDamage = 52 ;  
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

}//endof class PlasmaAccelerator

	
class MagGun extends Plasma{
	public ?string $name = "magGun";
	public int|string|null $displayName = "Mag Gun";
	public string $animation = "bolt";
	public array $animationColor = array(255, 105, 0);
	/*
	public $trailColor = array(255, 140, 60);
	public $projectilespeed = 10;
	public $animationWidth = 6;
	public $animationExplosionScale = 0.90;
	public $trailLength = 30;
	*/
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
		return Dice::d(10,8)+10;   
	}
	public function setMinDamage(): void{     $this->minDamage = 18;      }
	public function setMaxDamage(): void{     $this->maxDamage = 90;      }
}//endof class MagGun
	
	
	
class HeavyPlasma extends Plasma{
    	public ?string $name = "heavyPlasma";
        public int|string|null $displayName = "Heavy Plasma Cannon";
	/*
        public $animation = "trail";
        public $animationColor = array(75, 250, 90);
    	public $trailColor = array(75, 250, 90);
    	public $projectilespeed = 15;
        public $animationWidth = 5;
    	public $animationExplosionScale = 0.30;
    	public $trailLength = 20;
	*/
    	public int|float $rangeDamagePenalty = 0.5;
    		        
        public int|float|null $loadingtime = 3;
			
        public int|float $rangePenalty = 0.66;
        public array $fireControl = array(-5, 1, 3); // fighters, <=mediums, <=capitals 


    	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,4)+8;   }
        public function setMinDamage(): void{     $this->minDamage = 12 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 48 /*- $this->dp*/;      }

}
    
    
class MediumPlasma extends Plasma{
    	public ?string $name = "mediumPlasma";
        public int|string|null $displayName = "Medium Plasma Cannon";
	/*
        public $animation = "trail";
        public $animationColor = array(75, 250, 90);
    	public $trailColor = array(75, 250, 90);
    	public $projectilespeed = 13;
        public $animationWidth = 4;
    	public $animationExplosionScale = 0.25;
    	public $trailLength = 16;
	*/
    	public int|float $rangeDamagePenalty = 0.5;
		        
        public int|float|null $loadingtime = 3;
			
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-5, 1, 3); // fighters, <=mediums, <=capitals 


    	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,3)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 7 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 34 /*- $this->dp*/;      }
}



class LightPlasma extends Plasma{
    	public ?string $name = "lightPlasma";
        public int|string|null $displayName = "Light Plasma Cannon";
	/*
        public $animation = "trail";
        public $animationColor = array(75, 250, 90);
    	public $trailColor = array(75, 250, 90);
    	public $projectilespeed = 11;
        public $animationWidth = 3;
    	public $trailLength = 12;
        public $animationExplosionScale = 0.20;
    	*/
	public int|float $rangeDamagePenalty = 0.5;
		        
        public int|float|null $loadingtime = 2;
			
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-5, 1, 3); // fighters, <=mediums, <=capitals 

    	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }		
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 /*- $this->dp*/;      }
}


class PlasmaTorch extends Plasma{
    	public ?string $iconPath = "plasmaTorch.png";
	public ?string $name = "PlasmaTorch";
        public int|string|null $displayName = "Plasma Torch";
	/*
        public $animation = "trail";
        public $animationColor = array(75, 250, 90);
    	public $trailColor = array(75, 250, 90);
    	public $projectilespeed = 15;
        public $animationWidth = 5;
    	public $animationExplosionScale = 0.4;
    	public $trailLength = 10;
    	*/
	public int|float $rangeDamagePenalty = 1;
		        
        public int|float|null $loadingtime = 1;
			
        public int|float $rangePenalty = 2;
        public array $fireControl = array(null, 0, 2); // fighters, <=mediums, <=capitals 
	

    	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,2)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 12 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30 ;      }

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}			
			$this->data["Special"] .= "If fired, Plasma Torch may overheat.";
		}
	
        public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
            // If fired, a Plasma Torch might overheat and go in shutdown for 2 turns.
            // Make a crit roll taking into account any damage already sustained.
            parent::fire($gamedata, $fireOrder);
		
            $roll = Dice::d(20) + $this->getTotalDamage();
            
            if($roll >= 16){ // It has overheated.
				$finalTurn = $gamedata->turn + 2;
				$crit = new ForcedOfflineForTurns(-1, $this->unit->id, $this->id, "ForcedOfflineForTurns", $gamedata->turn, $finalTurn);
				$crit->updated = true;
				$this->criticals[] =  $crit;
			/*remake!
                $crit = new ForcedOfflineOneTurn(-1, $fireOrder->shooterid, $this->id, "ForcedOfflineOneTurn", $gamedata->turn);
                $crit->updated = true;
                $this->criticals[] =  $crit;
                $crit = new ForcedOfflineOneTurn(-1, $fireOrder->shooterid, $this->id, "ForcedOfflineOneTurn", $gamedata->turn+1);
                $crit->updated = true;
		$crit->newCrit = true; //force save even if crit is not for current turn
                $this->criticals[] =  $crit;
				*/
            }
		
        }
	
    } //end of PlasmaTorch



class PairedPlasmaBlaster extends LinkedWeapon{
	public ?string $name = "pairedPlasmaBlaster";
	public int|string|null $displayName = "Plasma Blaster"; //it's not 'paired' in any way, except being usually mounted twin linked - like most fighter weapons...
    public array $animationColor = array(75, 250, 90); //...it's not inheriting from Plasma, so needs to have proper color declared

	public int|float $intercept = 2; //Default intercept for 2 paired fighter weapons
	public int $priority = 4; //eqivalent of d6+3, on account of armor piercing properties of Plasma

	public int|float|null $loadingtime = 1;
	public int|float|null $shots = 2;
	public int|float $defaultShots = 2;

	public int|float $rangePenalty = 2;
	public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
	public int|float $rangeDamagePenalty = 1;

	public string $damageType = "Standard"; 
	public string $weaponClass = "Plasma"; 

	
	function __construct(int $startArc, int $endArc, int $nrOfShots = 2){ 
		$this->shots = $nrOfShots;
		$this->defaultShots = $nrOfShots;
//		$this->intercept = $nrOfShots; //Changed June 2024 nothing in TT rules to say this can intercept. DK
		
		if($nrOfShots === 1){
			$this->iconPath = "pairedPlasmaBlaster1.png";
			$this->intercept = 1;
		}
		if($nrOfShots >2){//no special icon for more than 3 linked weapons
			$this->iconPath = "pairedPlasmaBlaster3.png";
			$this->intercept = $nrOfShots;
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
		$this->data["Special"] .= "Does less damage over distance (".$this->rangeDamagePenalty." per hex)";
		$this->data["Special"] .= "<br>Ignores half of armor."; //handled by standard routines for Plasma weapons now
	}

	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3)+2;   }
	public function setMinDamage(): void{     $this->minDamage = 3 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 5 ;      }
}


class PlasmaGun extends Plasma{
    public ?string $name = "plasmaGun";
    public int|string|null $displayName = "Plasma Gun";
	public int|float $rangeDamagePenalty = 1;
    public int|float|null $loadingtime = 2;
    public bool $exlusive = true;
	public int $priority = 5;
    public int|float $rangePenalty = 1.5; //-3/2 hexes
    public array $fireControl = array(-6, 4, 4); // fighters, <=mediums, <=capitals 


        function __construct(int $startArc, int $endArc, int $shots = 1){
            $this->shots = $shots;
            $this->defaultShots = $shots;
            
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }   
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 9 ;      }

    }



class RogolonLtPlasmaGun extends LinkedWeapon{
	/*weapon of Rogolon fighters - very nasty!*/
    public ?string $name = "RogolonLtPlasmaGun";
    public int|string|null $displayName = "Light Plasma Gun";
    public array $animationColor = array(75, 250, 90); //...it's not inheriting from Plasma, so needs to have proper color declared	
    public int|float|null $loadingtime = 1;
    public int|float|null $shots = 2;
    public int|float $defaultShots = 2;
    public int|float $rangePenalty = 2;
    public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
    public int|float $rangeDamagePenalty = 1;
	public int|float $damageBonus = 5;
	public int $priority = 5;
	public int|float $intercept = 2; //Default intercept for 2 paired fighter weapons	

    	public string $damageType = "Standard"; 
    	public string $weaponClass = "Plasma"; 

	function __construct(int $startArc, int $endArc, int $damageBonus=5, int $nrOfShots = 2){
            $this->shots = $nrOfShots;
            $this->defaultShots = $nrOfShots;
	    	$this->damageBonus = $damageBonus;
            //$this->intercept = $nrOfShots;	//Not for this weapon.
	    
        if($nrOfShots === 1){
			$this->iconPath = "lightPlasma.png";
			$this->intercept = 1;
		}
		if($nrOfShots >= 2){
			$this->iconPath = "lightPlasmalinked.png";
			$this->intercept = $nrOfShots;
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
			$this->data["Special"] .= "Does less damage over distance (".$this->rangeDamagePenalty." per hex)";
			$this->data["Special"] .= "<br>Ignores half of armor."; //handled by standard routines for Plasma weapons now
        }


        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3) +$this->damageBonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1 +$this->damageBonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 3 +$this->damageBonus ;      }
    }


class RogolonLtPlasmaCannon extends LinkedWeapon{
	/*dedicated anti-ship weapon of advanced Rogolon fighters - very nasty! (and custom, thankfully)*/
    public ?string $name = "RogolonLtPlasmaCannon";
    public int|string|null $displayName = "Light Plasma Cannon";
	public ?string $iconPath = "mediumPlasma.png";
    public array $animationColor = array(75, 250, 90); //...it's not inheriting from Plasma, so needs to have proper color declared

    public int|float $intercept = 0; //no interception for this weapon!
    public int|float|null $loadingtime = 2;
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


        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }
    }



class LightPlasmaAccelerator extends LinkedWeapon{		
		public ?string $name = "LightPlasmaAccelerator";
		public int|string|null $displayName = "Light Plasma Accelerator";
		public ?string $iconPath = "LightPlasmaAccelerator.png";
    public array $animationColor = array(75, 250, 90); //...it's not inheriting from Plasma, so needs to have proper color declared
	
        public int|float $intercept = 2;
		public int $priority = 5;
        public array $priorityArray = array(1=>5, 2=>6); //even standard shot can deal high damage due to being Plasma; charged shot is devastating
        
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 2;
        public array $loadingtimeArray = array(1=>1, 2=>2);
		public int|float|null $shots = 2;
		public int|float $defaultShots = 2;
		
		public array $firingModes = array(1 =>'Standard', 2=>'Charged');
		public int|float $rangePenalty = 2; //-2/hex in both modes
        public array $fireControlArray = array(1=>array(0, 0, 0), 2=>array(null, 0, 0) );
		public int|float $rangeDamagePenalty = 1; //-1/hex damage penalty
		        
		public string $damageType = "Standard";
		public string $weaponClass = "Plasma";  

		function __construct(int $startArc, int $endArc, int $nrOfShots = 2){
			$this->defaultShots = $nrOfShots;
			$this->shots = $nrOfShots;
			$this->intercept = $nrOfShots;
			parent::__construct(0, 1, 0, $startArc, $endArc);
		}	


		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
			$this->data["Special"] = "If not fired for one turn, can fire a charged shot:";  
			$this->data["Special"] .= "<br> - Standard: 1d6+3"; 
			$this->data["Special"] .= "<br> - Charged (alternate mode!): 2d6+6, cannot target fighters"; 
			$this->data["Special"] .= "<br>Damage penalty: -1/hex.";  
			$this->data["Special"] .= "<br>REMINDER: as an Accelerator weapon, it will not be used for interception unless specifically ordered to do so!"; 
		}
		
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return Dice::d(6)+3;
			    			break;
            	case 2:
            	   	return Dice::d(6,2)+6;
			    			break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 4;
								break;
						case 2:
								$this->minDamage = 8;
								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 9;
								break;
						case 2:
								$this->maxDamage = 18;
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
		
}//end of class LightPlasmaAccelerator



class HeavyPlasmaBolter extends Plasma{
	public ?string $name = "heavyPlasmaBolter";
	public int|string|null $displayName = "Heavy Plasma Bolter";
	public ?string $iconPath = "HeavyPlasmaBolter.png";

	public int $priority = 6;
	
	public int|float $rangeDamagePenalty = 0;
	public int|float $rangeDamagePenaltyPBolter = 0.33;
	public int|float|null $loadingtime = 3;
	public int|float $rangePenalty = 0.33;
	public array $fireControl = array(-4, 2, 3);


		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
				if ( $maxhealth == 0 ) $maxhealth = 10;
				if ( $powerReq == 0 ) $powerReq = 5;
				parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

	protected function getDamageMod(int|float|null $damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata): int|float|null
	{
		parent::getDamageMod($damage, $shooter, $target, $pos, $gamedata);
					if ($pos != null) {
					$sourcePos = $pos;
					} 
					else {
					$sourcePos = $shooter->getHexPos();
					}
			$dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);				
			if ($dis <= 15) {
				$damage -= 0;
				}
			else {
				$damage -= round(($dis - 15) * $this->rangeDamagePenaltyPBolter * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		
	
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "No range damage penalty up to a distance of 15 hexes.";
			$this->data["Special"] .= "<br>After 15 hexes, damage reduced by 1 point per 3 hexes.";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
        public function getDamage(?FireOrder $fireOrder): int{        return 22;   }
        public function setMinDamage(): void{     $this->minDamage = 22 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }
    

}// End of class HeavyPlasmaBolter	


class MediumPlasmaBolter extends Plasma{
	public ?string $name = "mediumPlasmaBolter";
	public int|string|null $displayName = "Medium Plasma Bolter";
	public ?string $iconPath = "MediumPlasmaBolter.png";

	public int $priority = 6;
	
	public int|float $rangeDamagePenalty = 0;
	public int|float $rangeDamagePenaltyPBolter = 0.5;
	public int|float|null $loadingtime = 2;
	public int|float $rangePenalty = 0.5;
	public array $fireControl = array(-3, 2, 3);


		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
				if ( $maxhealth == 0 ) $maxhealth = 8;
				if ( $powerReq == 0 ) $powerReq = 5;
				parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

	protected function getDamageMod(int|float|null $damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata): int|float|null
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
				$damage -= round(($dis - 10) * $this->rangeDamagePenaltyPBolter * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		
	
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "No range damage penalty up to a distance of 10 hexes.";
			$this->data["Special"] .= "<br>After 10 hexes, damage reduced by 1 point per 2 hexes.";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
        public function getDamage(?FireOrder $fireOrder): int{        return 16;   }
        public function setMinDamage(): void{     $this->minDamage = 16 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16 ;      }
}// End of class MediumPlasmaBolter


class LightPlasmaBolter extends Plasma{
	public ?string $name = "lightPlasmaBolter";
	public int|string|null $displayName = "Light Plasma Bolter";
	public ?string $iconPath = "LightPlasmaBolter.png";

	public int $priority = 5;
	
	public int|float $rangeDamagePenalty = 0;
	public int|float $rangeDamagePenaltyPBolter = 1;
	public int|float|null $loadingtime = 1;
	public int|float $rangePenalty = 1;
	public array $fireControl = array(-2, 2, 3);


		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
				if ( $maxhealth == 0 ) $maxhealth = 6;
				if ( $powerReq == 0 ) $powerReq = 2;
				parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

	protected function getDamageMod(int|float|null $damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata): int|float|null
	{
		parent::getDamageMod($damage, $shooter, $target, $pos, $gamedata);
					if ($pos != null) {
					$sourcePos = $pos;
					} 
					else {
					$sourcePos = $shooter->getHexPos();
					}
			$dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);				
			if ($dis <= 5) {
				$damage -= 0;
				}
			else {
				$damage -= round(($dis - 5) * $this->rangeDamagePenaltyPBolter * $this->getRangeDamageFactor());
			}	
		        $damage = max(0, $damage); //at least 0	    
        		$damage = floor($damage); //drop fractions, if any were generated
      			 return $damage;
	}		
	
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "No range damage penalty up to a distance of 5 hexes.";
			$this->data["Special"] .= "<br>After 5 hexes, damage reduced by 1 point per hex.";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
        public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
}// End of class LightPlasmaBolter


class LightPlasmaBolterFighter extends LinkedWeapon{
	public ?string $name = "LightPlasmaBolterFighter";
	public int|string|null $displayName = "Light Plasma Bolter";
	public ?string $iconPath = "LightPlasmaBolterFighter.png";
    public array $animationColor = array(75, 250, 90); //needed as this doesn't inherit from Plasma...

  	public int|float $intercept = 0; //actually this weapon probably SHOULD have interception after all! I don't think so, no other plasma fighter weapon does!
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
            $this->intercept = $nrOfShots;

			parent::__construct(0, 1, 0, $startArc, $endArc);
		}	


	protected function getDamageMod(int|float|null $damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata): int|float|null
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
			$this->data["Special"] .= "<br>After 3 hexes, damage reduced by 1 point per hex.";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
        public function getDamage(?FireOrder $fireOrder): int{        return 7;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 7 ;      }

}// End of class LightPlasmaBolterFighter	


class DualPlasmaCannon extends Plasma{
        public ?string $name = "DualPlasmaCannon";
        public int|string|null $displayName = "Dual Plasma Cannon";
	    public ?string $iconPath = "dualplasmacannon.png";
	

	//actual weapons data
    	public int|float $rangeDamagePenalty = 0.5;
   		public array $priorityArray = array(1=>7, 2=>5);
    	public array $gunsArray = array(1=>1, 2=>2); //one Lance, but two Beam shots!
	
        public array $loadingtimeArray = array(1=>3, 2=>3); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.5, 2=>1);
        public array $fireControlArray = array( 1=>array(-5, 1, 3), 2=>array(-5, 1, 3) ); 
	
		public array $firingModes = array(1=>'Dual', 2=>'Medium Plasmas');
		public array $damageTypeArray = array(1=>'Plasma', 2=>'Plasma'); 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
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
			$this->data["Special"] = 'Can fire as either a Dual Plasma Cannon or two Medium Plasma Cannons.';
			$this->data["Special"] .= "<br>Does less damage over distance (".$this->rangeDamagePenalty." per hex).";
			$this->data["Special"] .= "<br>Ignores half of armor.";
        }
	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 5)+8; //DualPlasma
				break;
			case 2:
				return Dice::d(10, 3)+4; //MediumPlasma
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 13; //Lance
				break;
			case 2:
				$this->minDamage = 7; //Beam
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 58; //Lance (...DualPlasma)
				break;
			case 2:
				$this->maxDamage = 34; //Medium Plasma
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}	
	
} //end of DualPlasmaCannon


class MegaPlasma extends Plasma{
    	public ?string $name = "MegaPlasma";
        public int|string|null $displayName = "Mega Plasma Cannon";
		public ?string $iconPath = "MegaPlasma.png";

    	public int|float $rangeDamagePenalty = 0.5;
	        
        public int|float|null $loadingtime = 4;
			
        public int|float $rangePenalty = 0.50;
        public array $fireControl = array(-5, 1, 3); // fighters, <=mediums, <=capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,6)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 18 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 72 /*- $this->dp*/;      }

} //end of class MegaPlasma


class PlasmaProjector extends Raking{
	public ?string $name = "PlasmaProjector";
	public int|string|null $displayName = "Plasma Projector";
	public ?string $iconPath = "PlasmaProjector.png";
	public string $animation = "laser";
    public array $animationColor = array(75, 250, 90); //needed as this doesn't inherit from Plasma...

	public int $priority = 6;

	public int|float $rangeDamagePenalty = 0.25;
	public int|float|null $loadingtime = 3;
	public int $raking = 8;
	public int|float $rangePenalty = 0.5;
	public array $fireControl = array(null, 2, 3);

	public string $damageType = "Raking";
	public string $weaponClass = "Plasma";	
	public array $firingModes = array(1 => "Raking");

	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 8;
			if ( $powerReq == 0 ) $powerReq = 5;
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Damage reduced by 1 points per 4 hexes.";
			$this->data["Special"] .= "<br>Does damage in raking mode (8)";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,4)+5;   }
	public function setMinDamage(): void{     $this->minDamage = 9;      }
	public function setMaxDamage(): void{     $this->maxDamage = 45;      }

}// End of class PlasmaProjector


class PlasmaBlast extends Weapon{
        public ?string $name = "PlasmaBlast";
        public int|string|null $displayName = "Plasma Blast";
		public ?string $iconPath = "PlasmaWeb.png";
		
        public string $animation = "ball";
    public array $animationColor = array(75, 250, 90); //needed as this doesn't inherit from Plasma... //make it greenish, as it's Plasma ;)
        //public $animationColor = array(192,192,192);
        //public $trailColor = array(192,192,192);
        public int|float $animationExplosionScale = 0.5;

        public bool $ballistic = false;
        public bool $hextarget = false; //for technical reasons this proved hard to do
        public bool $hidetarget = false;
        public int $priority = 1; //to show effect quickly
        public bool $uninterceptable = true; //just so nothing tries to actually intercept this weapon
        public bool $doNotIntercept = true; //do not intercept this weapon, period
		public bool $canInterceptUninterceptable = true; //able to intercept shots that are normally uninterceptable, eg. Lasers
	
        public bool $useOEW = false; //not important, really	    
        
		public int|float $range = 3;
        public int|float|null $loadingtime = 1; 
        public int|float $rangePenalty = 0;
        public array $fireControl = array(100, null, null); // fighters, <mediums, <capitals; just so the weapon is targetable
//		public $intercept = 2; //intercept rating -2	    
	    
		public int|string|null $firingMode = 'AoE'; //firing mode - just a name essentially
		public string $damageType = "Flash"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Plasma"; //not important really
	 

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
        }
        
	//hit chance always 100 - so it always hits and is correctly animated
	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
	{
		$fireOrder->needed = 100; //auto hit!
		$fireOrder->updated = true;
		
		//while we're at it - we may add appropriate interception orders!		
		$targetShip = $gamedata->getShipById($fireOrder->targetid);
		
		$shipsInRange = $gamedata->getShipsInDistance($targetShip); //all units on target hex
		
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
		$fireOrder->pubnotes = "Interception applied to all weapons at target hex that are firing at Chaff-launching ship. "; //just information for player, actual applying was done in calculateHitBase method

		//deal damage!
        $target = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
        $ships1 = $gamedata->getShipsInDistance($target); //all ships on target hex
        foreach ($ships1 as $targetShip) if ($targetShip instanceOf FighterFlight) {

            $this->AOEdamage($targetShip, $shooter, $fireOrder, $gamedata);
//		$fireOrder->pubnotes .= "<br>Hit a fighter."; //just information for player, actual applying was done in calculateHitBase method

        }

		$fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case it wasn't marked yet!
		TacGamedata::$lastFiringResolutionNo++;    //note for further shots
		$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;//mark order in which firing was handled!
	} //endof function fire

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
        $damage = $this->getDamage($fireOrder);
        $damage = $this->getDamageMod($damage, $shooter, $target, null, $gamedata);
        $damage -= $target->getDamageMod($shooter, null, $gamedata->turn, $this);

                $this->doDamage($target, $shooter, $fighter, $damage, $fireOrder, null, $gamedata, false);

		}
	}


	
        public function getDamage(?FireOrder $fireOrder): int{
//            return Dice::d(6, 1)+2; 
            return 5; 
        }
        public function setMinDamage(): void{     $this->minDamage = 5;      }
        public function setMaxDamage(): void{     $this->maxDamage = 5;      }

}//endof PlasmaBlast



class Fuser extends Plasma{	
	public ?string $name = "Fuser";
    public int|string|null $displayName = "Fuser";
	public ?string $iconPath = "Fuser.png";    

    public int $priority = 2;
    public int|float $rangeDamagePenalty = 1;
		        
    public int|float|null $loadingtime = 5;			
    public int|float $rangePenalty = 0.33;
    public array $fireControl = array(null, 3, 5); // fighters, <=mediums, <=capitals 

	public string $damageType = "Flash"; 
	public string $weaponClass = "Plasma"; 
	public array $firingModes = array( 1 => "Flash"); 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 18;
            if ( $powerReq == 0 ) $powerReq = 12;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
	public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
		}
	
		
	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,9)+20;   }
        public function setMinDamage(): void{     $this->minDamage = 29;      }
        public function setMaxDamage(): void{     $this->maxDamage = 110;      }

}//end of class Fuser


class RangedFuser extends Plasma{	
	public ?string $name = "RangedFuser";
    public int|string|null $displayName = "Ranged Fuser";
	public ?string $iconPath = "RangedFuser.png";     

    public int $priority = 2;
    public int|float $rangeDamagePenalty = 0.25;
		        
    public int|float|null $loadingtime = 5;			
    public int|float $rangePenalty = 0.25;
    public array $fireControl = array(null, 3, 5);

	public string $damageType = "Flash"; 
	public string $weaponClass = "Plasma"; 
	public array $firingModes = array( 1 => "Flash"); 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 12;
            if ( $powerReq == 0 ) $powerReq = 12;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
	public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
		}
	
		
	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,6)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 18;      }
        public function setMaxDamage(): void{     $this->maxDamage = 72;      }

}//endof class RangedFuser



class PakmaraPlasmaWeb extends Weapon implements DefensiveSystem{        
    public ?string $name = "PakmaraPlasmaWeb";
    public int|string|null $displayName = "Plasma Web";
	public ?string $iconPath = "PlasmaWeb.png";

    public string $animation = "ball";
    public array $animationColor = array(75, 250, 90);    	
    public int|float $animationExplosionScale = 0.5;
	public bool $noProjectile = true; //Marker for front end to make projectile invisible for weapons that shouldn't have one.  

    public bool $ballistic = false;
    public bool $hextarget = true;
    public bool $hidetarget = false;

	public int $factionAge = 4; //Primordial

	/* The cloud damages every flight that moved through its hex, and an attached pod
	   mirrors its host's movement so it is in the hex whenever the host is. Without this
	   the automatic "hit the host too" spill turned a hex-targeted anti-fighter weapon
	   into a full-damage automatic hit on a capital ship. Protected, not public - see the
	   declaration in Weapon for why. */
	protected bool $skipsAttachedHostHit = true;

    public int $priority = 1; //to show effect quickly
 	public array $priorityArray = array(1=>1, 2=>2);        
                
    public bool $uninterceptable = true; //just so nothing tries to actually intercept this weapon
    public bool $doNotIntercept = true; //do not intercept this weapon, period
	public bool $canInterceptUninterceptable = true; //able to intercept shots that are normally uninterceptable, eg. Lasers
    public bool $useOEW = false; //not important, really
        		
    public int|float|null $loadingtime = 1;
    public int|float $intercept = 0; 

	public int|float|string|null $tohitPenalty = 0;
	public int|float|string|null $damagePenalty = 0;        
         		
	public int|float $range = 100;
    public array $rangeArray = array(1=>100, 2=>3); //range is essentially unlimited for Defensive, but limited for Offensive.
	public int|float $rangePenalty= 0;
	public array $rangePenaltyArray = array(1=>0, 2=>0); //no range penalty in either mode                  
        
    public int|bool $boostable = true;
    public $boostEfficiency = 1;
    public ?int $maxBoostLevel = 1;     
		
	public array $weaponClassArray = array(1=>'Plasma', 2=>'Plasma');
	public array $damageTypeArray = array(1=>'Plasma', 2=>'Plasma'); //indicates that this weapon does Plasma damage in Offensive mode    	
    public int|string|null $firingMode = "Defensive";
        
    public array $firingModes = array(
            1 => "Defensive Plasma Web",
			2 => "Anti-Fighter Plasma Web",			
    );
    
    public array $fireControlArray = array( 1=>array(0,0,0), 2=>array(0, null, null)); // fighters, <mediums, <capitals 
		
	private static $alreadyEngagedDirect = array(); //units that were already engaged by a Plasma Web this turn (multiple Webs do not stack).
	private static $alreadyEngagedClouded = array();
	protected bool $autoHit = true;//To show 100% hit chance in front end.				

    protected array $possibleCriticals = array(
            17=>array("OutputReduced1", "ReducedRangeValue"));  //Provding Outputreduced1 works then replace reduced range from TT with reduced damage for Offensive mode

    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		if ( $maxhealth == 0 ) $maxhealth = 4;
        if ( $powerReq == 0 ) $powerReq = 2;            
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

	//Defensive system functions
	public function getDefensiveType(): string
    {
        return "Shield";
    }
    
	public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int {
	    // Variable initialization
	    $output = 0;
	    $targetpos = null;

	    // Checking whether the weapon is actually ordered to intercept
	    foreach ($this->fireOrders as $fire) {
	        if ($fire->firingMode == "1" && $fire->turn == $turn) {
	            $targetpos = new OffsetCoordinate($fire->x, $fire->y);
	            $output = 2;

	            // Determine position the shot is coming from
	            if (!$weapon->ballistic) { // Direct fire
	                $pos = $shooter->getHexPos();
	            } else { // Ballistic
	                $movement = $shooter->getLastTurnMovement($fire->turn); 
	                $pos = $movement->position;
	            }

	            // If Web is ordered to intercept somewhere else - cannot intercept this shot
	            if ($pos != $targetpos) {
	                $output = 0;
	                break; // Exit the loop early if interception is not possible
	            }
	        }
	    }

	    // Return the actual value
	    return $output;
	} // End of getDefensiveHitChangeMod


	public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int {

	    // Variable initialization
	    $output = 0;
	    $targetpos = null;

	    // Plasma Web damage reduction only works against three types of weapons.
	    if ($weapon->weaponClass != 'Laser' && $weapon->weaponClass != 'Antimatter' && $weapon->weaponClass != 'Particle' && $weapon->name != 'AntimatterTorpedo') {
	        return 0;
	    }
	    
	    // Checking whether the weapon is actually ordered to intercept
	    foreach ($this->fireOrders as $fire) {
	        if ($fire->firingMode == "1" && $fire->turn == $turn) {
	            $targetpos = new OffsetCoordinate($fire->x, $fire->y);
	            $output = 2;

	            // Determine the position the shot is coming from
	            if (!$weapon->ballistic) { // Direct fire
	                $pos = $shooter->getHexPos();
	            } else { // Ballistic
	                $movement = $shooter->getLastTurnMovement($fire->turn);
	                $pos = $movement->position;
	            }

	            // If Web is ordered to intercept somewhere else - cannot intercept this shot
	            if ($pos != $targetpos) {
	                $output = 0;
	                break; // Exit the loop early if interception is not possible
	            }
	        }
	    }

	    // Return the actual value
	    return $output;
	} // End of getDefensiveDamageMod
			

    public function beforePreFiringOrderResolution(TacGamedata $gamedata): void{
    	
		//Start by checking for Ballistic fireOrder, if there isn't one there's no need to do anything!
		$firingOrders = $this->getFireOrders($gamedata->turn);
						    	
		$cloudFireOrder = null;
			foreach ($firingOrders as $fireOrder) { 
				if ($fireOrder->type == 'ballistic') { 
					$cloudFireOrder = $fireOrder;
					break; //no need to search further
				}
			}    			
								
		if($cloudFireOrder==null) return; //no appropriate fire order, end of work.  

		// Store the original coordinates
		$originalX = $cloudFireOrder->x;
		$originalY = $cloudFireOrder->y;

		//Check through fireOrders, only interested in Persistent Effect orders created in Initial Orders Phase
		foreach ($firingOrders as $cloudFireOrder) { 		
			if (($cloudFireOrder->type == 'ballistic') &&  ($cloudFireOrder->damageclass == 'PersistentEffectPlasma')) { 	//Double-check.	

				//fireOrder found, proceed to check whether any fighters passed through it.   	
		    	$thisShip = $this->getUnit();		    	  
		    	$allShips = $gamedata->ships;
		    	$relevantShips = array();

				//Make a list of relevant ships e.g. this ship and enemy fighters in the game.
				foreach($allShips as $ship){
					if (!$ship instanceof FighterFlight) continue; //Ignore ships.
					if($ship->isDestroyed()) continue;//Ignore destroyed flights.
					if($ship->getTurnDeployed($gamedata) > $gamedata->turn) continue; //Ship not deployed yet.												
					$relevantShips[] = $ship;			
				}

				//Now check if any enemy fighters got in arc and range during their movement.
				$targetFighters = $this->checkForValidTargets($relevantShips, $cloudFireOrder, $gamedata);	
				
				if(!empty($targetFighters))	$this->createFireOrders($targetFighters, $thisShip, $gamedata, $cloudFireOrder);
			}
		}

		// Restore the original coordinates
		$cloudFireOrder->notes = 'PersistentEffect';
		$cloudFireOrder->x = $originalX;
		$cloudFireOrder->y = $originalY;
    	
	}//endof beforeFiringOrderResolution


	private function convertOffsetCoordinateToArray($offsetCoordinate): array {
	    return array((string)$offsetCoordinate->q, (string)$offsetCoordinate->r);
	}


	/* Movement rows to test a flight's hex transits against.

	   An attached breaching pod is carried through every hex its host enters, but the rows
	   MovementGamePhase writes for it are ALL type 'attached' (it copies the host's plot
	   wholesale under that one type), so the "entered a NEW hex" test below - which only
	   accepts move/slipleft/slipright - can never match one. Reading the HOST's own rows
	   instead gives the same hexes with the real move types intact, so a pod riding a ship
	   through a plasma cloud is caught exactly when the ship itself would have been.

	   Firing::fire's attached-pod host spill is what keeps this from also damaging the host:
	   this weapon opts out via $skipsAttachedHostHit, so the cloud burns the pod only. */
	private function getHexTransitMovement($flight, TacGamedata $gamedata) {
	    if (empty($flight->attached)) return $flight->movement;

	    $hostIds = array_keys($flight->attached);
	    $host = $gamedata->getShipById(reset($hostIds));

	    return ($host === null) ? $flight->movement : $host->movement;
	}


	private function checkForValidTargets($relevantShips, $cloudFireOrder, TacGamedata $gamedata): array {
	    $targetFighters = array(); // Initialize array for fighters to be fired at.
	    $plasmaPosition = array((string)$cloudFireOrder->x, (string)$cloudFireOrder->y); // Convert plasma cloud position to a string array.

	    foreach ($relevantShips as $flight) { // Look through relevant ships and take appropriate action.
	        // Check starting position first.

	        // Now check other movements in the turn.
	        foreach ($this->getHexTransitMovement($flight, $gamedata) as $fighterMove) {
	            if ($fighterMove->turn == $gamedata->turn) {

	                // Only interested in moves where flight enters a NEW hex!
	                if ($fighterMove->type == "move" || $fighterMove->type == "slipleft" || $fighterMove->type == "slipright") {
	                    // Convert OffsetCoordinate to array format for comparison
	                    $fighterPositionArray = $this->convertOffsetCoordinateToArray($fighterMove->position);

	                    // Check if the position matches the plasma cloud
	                    if ($fighterPositionArray === $plasmaPosition) {
	                        $targetFighters[] = $flight; // Add to array to be targeted.
	                    }
	                }
	            }
	        }
	    }			

	    return $targetFighters; 
	} // end of checkForValidTargets


	private function createFireOrders($targetFighters, $thisShip, TacGamedata $gamedata, $cloudFireOrder): void{

		foreach ($targetFighters as $target) {

		    // Create a key from the coordinates of the fire order
		    $coordinatesKey = $cloudFireOrder->x . ',' . $cloudFireOrder->y; // This will be the key for the array
		 
			// Check if the target has been engaged by a Plasma Cloud at these coordinates
			if (isset(PakmaraPlasmaWeb::$alreadyEngagedClouded[$target->id][$coordinatesKey])) {
				if (PakmaraPlasmaWeb::$alreadyEngagedClouded[$target->id][$coordinatesKey]['engaged'] === true) {
				    // Target was already engaged at these coordinates.
				    // CONTINUE, not return - the guard is per TARGET, and returning abandoned every
				    // remaining flight in the list. A second Web clouding the same hex, or a flight
				    // that enters the hex twice in one plot, silently spared everything after it.
				    continue; // unit already engaged by a Plasma Web at these coordinates, don't create new fireOrder
				}
			}
	
		    // Create a new FireOrder
		    $newDamageFireOrder = new FireOrder(
		        -1, "prefiring", $thisShip->id, $target->id,
		        $this->id, -1, $gamedata->turn, 2, 
		        100, 0, 1, 1, 0, // needed, rolled, shots, shotshit, intercepted
		        $cloudFireOrder->x, $cloudFireOrder->y, 'PersistentEffectPlasma', -1 // X, Y, damageclass, resolutionorder
		    ); 
		    $newDamageFireOrder->notes = 'Attack on fighters passing through';
	        // Store the engagement with coordinates as the key
	        PakmaraPlasmaWeb::$alreadyEngagedClouded[$target->id][$coordinatesKey] = [
	            'engaged' => true, // marking engagement
	            'coordinates' => ['x' => $newDamageFireOrder->x, 'y' => $newDamageFireOrder->y] // store the x and y coordinates while they are still the cloud coordinate.
	        ];		 	                

			//Then change coordinates so AoE Damage and Replay are function correctly
			$movement = null;
		    foreach ($target->movement as $move){
		        $movement = $move;
		    }
			
/*
			$targetPositionArray = $this->convertOffsetCoordinateToArray($movement->position);

			$newDamageFireOrder->x = $targetPositionArray[0];
			$newDamageFireOrder->y = $targetPositionArray[1];	
*/
				
		    $newDamageFireOrder->addToDB = false;//Will be manually entered immediately below!
		    $this->fireOrders[] = $newDamageFireOrder;
		        
		    //Save the fire order to database
            Manager::insertSingleFiringOrder($gamedata, $newDamageFireOrder);
            // Retrieve and handle fire orders from the DB
			$dbFireOrders = Manager::retrieveFiringOrdersForWeapon($gamedata, $thisShip->id, $this->id);


				if($dbFireOrders != null){
					foreach($dbFireOrders as $dbFire){
						$newDamageFireOrder->id = $dbFire->id;//Change id of newFireOrder to id assigned by database.
						break; //Don't check the others, retrieved in Descending order so first one is the one we want!
					}
				}
        }

	}//End of createFireOrders()	


	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
	{
		if($fireOrder->damageclass == 'PersistentEffectPlasma') return; //Don't resolve hit resolution for cloud markers or fighter hits.
			
		$this->changeFiringMode($fireOrder->firingMode);
			
		$fireOrder->needed = 100;				
		$fireOrder->updated = true;
		$fireOrder->shots = 1;					
		$fireOrder->notes .= 'Plasma Web direct shot.';

//		if($fireOrder->type == "ballistic" && $fireOrder->damageclass != 'PersistentEffectPlasma') $fireOrder->notes = 'Attack on fighters passing through';
				
		if ($fireOrder->targetid != -1 && $fireOrder->type == 'normal') {//Correct any direct fireOrders that targeted a ship.
			$targetship = $gamedata->getShipById($fireOrder->targetid);
			//insert correct target coordinates: last turns' target position
			$targetShip = $gamedata->getShipById($fireOrder->targetid);			
 			$targetpos = $targetShip->getHexPos();
			$fireOrder->x = $targetpos->q;
			$fireOrder->y = $targetpos->r;
			$fireOrder->targetid = -1; //correct the error
			$fireOrder->calledid = -1; //just in case
		} 		
	}		
		
		
	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
		/* Defensive fire is resolved again (plans/GROUPED_REPLAY_EFFECTS_PLAN.md, 2026-12-13): the replay now plays every
		   Defensive web of the turn ONCE, together and without camera moves, and the combat log prints them as ONE entry -
		   so they no longer clog the replay. It used to return here unresolved (rolled 0), which hid it from both.
		   ⚠️ No dice roll: the web auto-hits, and a Dice::d() here would shift every later roll of a recorded game. */
		if($fireOrder->firingMode == 1){
			$fireOrder->rolled = 1; //marks the order resolved (the client draws only rolled > 0) - auto-hit
			$fireOrder->shotshit = 1;
			$fireOrder->pubnotes .= "Damage and Hit Chance reduction effects applied to weapons fired from target hex or hexes."; //just information for player
			TacGamedata::$lastFiringResolutionNo++;
			$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;
			$fireOrder->updated = true;
			return;
		}

		if($fireOrder->type == 'ballistic' && $fireOrder->damageclass == 'PersistentEffectPlasma') {
			$fireOrder->notes = 'PersistentEffect';

	        $fireOrder->updated = true;				
			return; //Don't resolve ballistic 'cloud' fireOrders.
		}
		
		$shooter = $gamedata->getShipById($fireOrder->shooterid);

		$this->changeFiringMode($fireOrder->firingMode);		
									
		switch($this->firingMode){
			case 1:	
				$rolled = Dice::d(100);
				$fireOrder->rolled = $rolled; ///and auto-hit
				$fireOrder->shotshit++;
											
				$fireOrder->pubnotes .= "Damage and Hit Chance reduction effects applied to weapons fired from target hex."; //just information for player				
								
				break;
									
			case 2:		
								
				$rolled = Dice::d(100);
				$fireOrder->rolled = $rolled; ///and auto-hit ;)
				$fireOrder->shotshit = 1;
				
				if($fireOrder->type == 'prefiring'){ //Plasma cloud attack, shouldn't draw power.
					$fireOrder->pubnotes .= "<br>Plasma cloud(s) damages fighters that pass through.";//just information for player.				
		
					//deal damage!  Will be to a particular flight, not genuinely AoE!
					$targetFlight = $gamedata->getShipById($fireOrder->targetid);						
					$this->AOEdamage($targetFlight, $shooter, $fireOrder, $gamedata);	
					
					$fireOrder->targetid = -1; //Do not need targetid anymore, change to -1			
				
				}else{//Anti-Fighter mode FIRED this turn, draw power if not boosted.
					if ($this->getBoostLevel(TacGamedata::$currentTurn) <=0 ) { //not boosted...
						PlasmaBattery::shipDrawPower($this->unit);
					}
									
					$fireOrder->pubnotes .= "Plasma cloud created on hex, remains in place until next Firing Phase!"; //just information for player.
					
					//deal damage!
					$target = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
					$ships1 = $gamedata->getShipsInDistance($target); //all ships on target hex
								
					foreach ($ships1 as $targetShip) if ($targetShip instanceOf FighterFlight) {
						$this->AOEdamage($targetShip, $shooter, $fireOrder, $gamedata);
					}											

				}
			
				break;

		}	

		TacGamedata::$lastFiringResolutionNo++;    //note for further shots
		$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;//mark order in which firing was handled!			
		$fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case it wasn't marked yet!
	    $fireOrder->updated = true;		
						
	} //endof function fire		
	
	
	//and now actual damage dealing for Offensive Mode - and we already know fighter is hit (fire()) doesn't pass anything else)
	//source hex will be taken from firing unit, damage will be individually rolled for each fighter hit
	public function AOEdamage(BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, TacGamedata $gamedata): void{

		$coordinatesKey = $fireOrder->x . ',' . $fireOrder->y; // This will be the key for the array
	
		if($fireOrder->type == 'normal'){
	        if (isset(PakmaraPlasmaWeb::$alreadyEngagedDirect[$target->id])){
	        	$fireOrder->pubnotes .= "<br> No effect on fighters already damaged by a Plasma Web on this hex." ; //just information for player.
	        	return; //unit already engaged by a previous direct Plasma Web at this hex.
			}	
			if (isset(PakmaraPlasmaWeb::$alreadyEngagedClouded[$target->id][$coordinatesKey])) {
				if (PakmaraPlasmaWeb::$alreadyEngagedClouded[$target->id][$coordinatesKey]['engaged'] === true) {
				    // Target was already engaged at these coordinates
	        		$fireOrder->pubnotes .= "<br> No effect on fighters already damaged by a Plasma Web on this hex." ; //just information for player.				    
				    return; // unit already engaged by a Plasma Web cloud at these coordinates, don't cause further damage.
				}
			}					
		}	

        if ($target->isDestroyed()) return; //no point allocating
			
        foreach ($target->systems as $fighter) {
            if ($fighter == null || $fighter->isDestroyed()) {
                    continue;
        	}
                
		    //roll (and modify as appropriate) damage for this particular fighter:
		    $damage = $this->getDamage($fireOrder);
		    $damage = $this->getDamageMod($damage, $shooter, $target, null, $gamedata);
		    $damage -= $target->getDamageMod($shooter, null, $gamedata->turn, $this);

		    $this->doDamage($target, $shooter, $fighter, $damage, $fireOrder, null, $gamedata, false);
		}			                

		if($fireOrder->type == 'normal'){		    		    
			PakmaraPlasmaWeb::$alreadyEngagedDirect[$target->id] = true;//mark engaged
		}	
	
	}//endof AOEdamage()
	
		
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= 'DEFENSIVE: fires at a hex in the Firing Phase. Enemy fire from that hex suffers -10 Intercept, and its Antimatter, Laser and Particle attacks -2 damage.';
			$this->data["Special"] .= '<br>Against ballistics, target the hex the shot was launched from.';
			$this->data["Special"] .= '<br>ANTI-FIGHTER: range 3. A plasma cloud deals D6+2 Plasma damage to fighters in the hex, and to fighters moving through it next Movement Phase.';
			$this->data["Special"] .= '<br>Anti-fighter mode needs 1 extra power, from boosting in Initial Orders or from Batteries.';
			$this->data["Special"] .= '<br>Plasma Webs are NOT cumulative; each effect applies only once.';
	 }


	private function getBoostLevel(int $turn): int|float{
		$boostLevel = 0;
		foreach ($this->power as $i){
				if ($i->turn != $turn) continue;
				if ($i->type == 2){
						$boostLevel += $i->amount;
				}
		}
		return $boostLevel;
	}
	

   public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void{ //dbManager is necessary for Initial phase only
		$ship = $this->getUnit();
		
		switch($gameData->phase){
					
				case 4: //Firing phase
					
				      $firingOrders = $this->getFireOrders($gameData->turn);
			    	
				      $originalFireOrder = null;
					      
				        foreach ($firingOrders as $fireOrder) { 				              		
				            if ($fireOrder->type == 'normal' && $fireOrder->firingMode == 2) { //Not the ballistic cloud effect, and not generated fireOrders passing through cloud.
				                $originalFireOrder = $fireOrder;
				                break; //no need to search further
				                }
							}    			
						
				    	if($originalFireOrder==null) return; //no appropriate fire order, end of work						
							
						$notekey = 'xCoordinate';
						$noteHuman = 'Create Plasma Cloud fireOrder x';
						$notevalue = $originalFireOrder->x;
						$this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$notevalue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue   
					
						$notekey = 'yCoordinate';
						$noteHuman = 'Create Plasma Cloud fireOrder y';
						$notevalue = $originalFireOrder->y;
						$this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$notevalue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue 
						
				break;				
		}
	} //endof function generateIndividualNotes
	

	public function onIndividualNotesLoaded(TacGamedata $gamedata): void
	{
	    $ship = $this->getUnit();
	    $xCoordinate = null;
	    $yCoordinate = null;

		//Look at last turn's Firing Phase notes and create ballistic 'cloud' firing orders where appropriate.  Purely visual effect so players can see where cloud is, actual damage will come from beforeFiringOrderResolution() and associated routines
		if($gamedata->phase == 1){
	    
		    // Ensure individualNotes is initialized properly
		    if (is_array($this->individualNotes)) {
		        foreach ($this->individualNotes as $currNote) {	
		            if ($currNote->turn == $gamedata->turn-1) {	    	            	
		            	 
		                // Check for x and y coordinates
		                switch ($currNote->notekey) {
		                    case 'xCoordinate':
		                        $xCoordinate = $currNote->notevalue;
		                        break;
		                    case 'yCoordinate':
		                        $yCoordinate = $currNote->notevalue;
		                        break;
		                }
		                
		                // Only proceed if both coordinates are set
		                if ($xCoordinate !== null && $yCoordinate !== null) {

		                    // Create a new FireOrder
		                    $newFireOrder = new FireOrder(
		                        -1, "ballistic", $ship->id, -1,
		                        $this->id, -1, $gamedata->turn, 2, 
		                        1, 0, 1, 0, 0, // needed, rolled, shots, shotshit, intercepted
		                        $xCoordinate, $yCoordinate, 'PersistentEffectPlasma', -1 // X, Y, damageclass, resolutionorder
		                    ); 
		                    
							$newFireOrder->notes = "PersistentEffect";
		                    $newFireOrder->addToDB = true;	                    
		                    $this->fireOrders[] = $newFireOrder;
		                    
		                    // Clear coordinates once used
		                    $xCoordinate = $yCoordinate = null;
		                }
		            }
		        }
		    }
		}
		
	    // Clear individual notes, they're no longer needed
	    $this->individualNotes = array();	

		//Need to refresh ballistic fireOrder notes in Movement Phase for some reason.  These are used in Front End to display hex sprites!  
		$firingOrders = $this->getFireOrders($gamedata->turn);				    	
		$ballisticFireOrder = null;
			foreach ($firingOrders as $fireOrder) { 
				if ($fireOrder->type == 'ballistic') { 
					$ballisticFireOrder = $fireOrder;
					break; //no need to search further
					}
				}    			
								
		if($ballisticFireOrder==null) return; //no appropriate fire order, end of work    

		if($ballisticFireOrder->notes == "") $ballisticFireOrder->notes .= "PersistentEffect";			
		    	
	}//endof individualNotesLoaded()


		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return 0; 
			    			break;
            	case 2:
            	   	return Dice::d(6,1)+2;
			    			break;		    			
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 0;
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
								$this->maxDamage = 0;
								break;
						case 2:
								$this->maxDamage = 8;
								break;								
				}
				$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
		}


    public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->autoHit = $this->autoHit;
			$strippedSystem->noProjectile = $this->noProjectile;                                                   
            return $strippedSystem;
	}

} //end of class PakmaraPlasmaWeb

	
	
// GTS_Triad


class HyperplasmaCutter extends Weapon{
	public ?string $name = "HyperplasmaCutter";
	public int|string|null $displayName = "Hyperplasma Cutter";
	public ?string $iconPath = "HyperplasmaCutter.png";

	public int $factionAge = 3;

	public string $animation = "laser";
	public array $animationColor = array(200, 60, 220);

	public int|float|null $loadingtime = 1;
	public int|float|null $normalload = 2;
	public int $raking = 15;
	public int|float $rangeDamagePenalty = 0.33;
	public int|float $rangePenalty = 0.33;
	public array $fireControl = array(6, 6, 6);

	public int|string|null $firingMode = 1;
	public array $firingModes = array(
		1 => "Normal",
		2 => "Sustained",
	);

	public bool $canSplitShots = true;
	public array $canSplitShotsArray = array(1=>true, 2=>true);

	public string $damageType = "Raking";
	public string $weaponClass = "Plasma";

	// Custom critical chart: 24+ loses 1d10, 30+ loses 2d10.
	protected array $possibleCriticals = array(24 => "DiceLost", 30 => array("DiceLost", "DiceLost"));

	protected int $originalMaxDice = 10;
	public int $maxDice = 10;

	public function effectCriticals(): void{
		parent::effectCriticals();
		$diceLost = $this->hasCritical("DiceLost", false);
		$this->maxDice = max(0, $this->originalMaxDice - $diceLost);
	}

	public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
		parent::criticalPhaseEffects($ship, $gamedata);
		$diceLost = $this->hasCritical("DiceLost", false);
		$this->maxDice = max(0, $this->originalMaxDice - $diceLost);
	}

	public int|float $intercept = 1; // each die = 5% reduction
	public ?int $overloadturns = 0;
	public ?int $overloadshots = 0;
	public int $extraoverloadshots = 0;

	public int|array $damageDice = array();
	private array $sustainedTarget = array();
	private array $sustainedSystemsHit = array();

	/* DEFENSIVE DICE (TRIAD_ADVANCED_FEATURES_PLAN.md §2). Two kinds of defensive order, both worth
	   dice x 5% against ONE incoming shot:
	     - a BLOCK: 'selfIntercept' + 'HPC-intercept', shots = dice. Made by the self-interception
	       dialog ("9 dice as one 45% intercept, or three 15% ones"); the automation gives each block
	       one shot.
	     - a MANUAL order: 'intercept' + 'HPC-intercept', shots = dice (one per click), naming the shot.
	   Firing::automateIntercept credits the manual orders first (its totals loop) and only then lets
	   the automation spend the blocks, so this answers in exactly that sequence. The position in it is
	   $firedDefensivelyAlready, which addToInterceptionTotal -> fireDefensively bumps once per credited
	   interception, manual or automated; getBestInterception asks repeatedly WITHOUT crediting, so the
	   answer holds still while the automation weighs its options.
	   ⚠️ NOT "how many intercept orders exist", which is what this used to key on: every manual order is
	   already in the array when the first one is credited, so each was paired with the wrong block, or
	   with none and worth 0. */
	public function getInterceptionMod(?TacGamedata $gamedata, ?FireOrder $intercepted): int|float{
		if ($this->overloadshots > 0) return 0;
		if (!empty($this->sustainedTarget)) return 0;

		$sequence = $this->getDefensiveDiceSequence($gamedata->turn);
		$next = $this->firedDefensivelyAlready;
		if (!isset($sequence[$next])) return 0;
		return $sequence[$next] * $this->intercept * 5;
	}

	/* This cutter's defensive dice in crediting order - manual orders, then blocks largest first - held to the SHIP's
	   pool (ruling H3, 2026-10-09: the cutters share their dice, even for intercept). A block may hold more
	   dice than its own cutter has; what bounds it is every intact cutter's dice, less what the offensive
	   shots took ($damageDice, captured by beforeFiringOrderResolution, holds each primary shot's WHOLE
	   dice - subordinates carry none), shared out across the cutters in id order. So a doctored order
	   cannot buy more interception than the ship has dice.
	   A manual order stays in the list even at 0, because the totals loop credits it (and so moves
	   $firedDefensivelyAlready on) whatever it is worth. An empty block is left out, because the
	   automation never credits a 0 and every block behind it would be stranded. */
	private function getDefensiveDiceSequence(int|float|null $turn): array{
		$ship = $this->getUnit();
		$cutters = array();
		if ($ship){
			foreach ($ship->systems as $system){
				if ($system instanceof HyperplasmaCutter && !$system->isDestroyed()) $cutters[] = $system;
			}
		}
		if (!in_array($this, $cutters, true)) $cutters = array($this);

		$left = 0;
		foreach ($cutters as $cutter){
			$left += $cutter->maxDice;
			foreach ($cutter->damageDice as $dice) $left -= (int)$dice;
		}
		$left = max(0, $left);

		$mine = array();
		foreach ($cutters as $cutter){
			foreach ($cutter->getOwnDefensiveDice($turn) as $dice){
				$dice = max(0, min($dice, $left));
				$left -= $dice;
				if ($cutter === $this) $mine[] = $dice;
			}
		}
		return $mine;
	}

	/* This cutter's own defensive orders this turn: manual orders as declared (the totals loop credits them in
	   array order), then blocks LARGEST FIRST (user, 2026-10-09). The automation hands each block in turn to the
	   shot it stops the most expected damage on (Firing::getBestInterception), so leading with the biggest puts
	   it on the most dangerous shot - whatever order the player entered the rows in, or in however many dialogs.
	   Game 4455 turn 2 spent a 5 and a 3 while a 9 entered earlier sat unused. */
	public function getOwnDefensiveDice(int|float|null $turn): array{
		$manual = array();
		$blocks = array();
		foreach ($this->fireOrders as $order){
			if ($order->turn != $turn) continue;
			if (strpos($order->notes ?? '', 'HPC-intercept') === false) continue;
			if ($order->type == "intercept"){
				$manual[] = (int)$order->shots;
			} else if ($order->type == "selfIntercept" && $order->shots > 0){
				$blocks[] = (int)$order->shots;
			}
		}
		rsort($blocks);
		return array_merge($manual, $blocks);
	}

	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
	{
		if ( $maxhealth == 0 ) $maxhealth = 16;
		if ( $powerReq == 0 ) $powerReq = 9;
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		} else {
			$this->data["Special"] .= '<br>';
		}
		$ship = $this->getUnit();
		$count = $ship ? $this->countShipHyperplasmaCutters($ship) : 1;
		$this->data["Special"] .= "Base pool: " . $this->maxDice . "d10 per cutter, freely split across any number of targets with no accuracy penalty.";
		$this->data["Special"] .= "<br>This ship has " . $count . " cutter(s), a maximum pool of " . (10*$count) . "d10.";
		$this->data["Special"] .= "<br>Defensive fire: each die is -5% to hit against one incoming shot, from the same pool. Commit dice with the self-intercept (shield) button (e.g. 9 dice as one -45% intercept, or three -15%), or select a cutter in the Firing phase and click an incoming shot's hit chance (one die per click).";
		$this->data["Special"] .= "<br>Sustained (Mode 2): ALL cutters commit ALL dice to one target. Lasts up to 3 turns (auto-hit on turns 2-3), then 1 turn cooldown. No defensive intercept while active.";
		if (!empty($this->sustainedTarget)){
			$targetId = key($this->sustainedTarget);
			$this->data["Current Target"] = "Sustaining vs ship #" . $targetId;
		} else {
			unset($this->data["Current Target"]);
		}
	}

	public function countShipHyperplasmaCutters(BaseShip $ship): int{
		$count = 0;
		foreach ($ship->systems as $sys){
			if ($sys instanceof HyperplasmaCutter && !$sys->isDestroyed()) $count++;
		}
		return $count;
	}

	public function isOverloadingOnTurn(int|float|null $turn = null): bool{
		return ($this->overloadshots > 0);
	}

	// Override calculateLoading to correctly handle the HPC's sustained fire sequence.
	// The engine's default logic checks for mode 1 firing to continue an overload sequence,
	// but HPC sustained shots fire in mode 2 — so we handle the decrement ourselves.
	// This only affects HPC weapons; all other paths fall through to parent::calculateLoading().
	public function calculateLoading(TacGamedata $gamedata){
		if ($gamedata->phase == -1){
			// Case 1: New sustained shot fired last turn (mode 2, HPC-Sustained note).
			// Arm the overload sequence with 2 continuation turns.
			if ($this->overloadshots == 0){
				$hasSustainedOrder = false;
				foreach ($this->fireOrders as $order){
					if ($order->type == 'normal'
						&& $order->turn == $gamedata->turn - 1
						&& strpos($order->notes ?? '', 'HPC-Sustained') !== false){
						$hasSustainedOrder = true;
						break;
					}
				}
				if ($hasSustainedOrder){
					return new WeaponLoading(
						$this->getTurnsloaded(),
						2, // 2 continuation turns remaining
						0,
						$this->overloadturns,
						$this->getLoadingTime(),
						$this->firingMode
					);
				}
			}

			// Case 2: Already in sustained sequence.
			// Handle decrement ourselves since the engine checks for mode 1 firing
			// and HPC fires in mode 2 — the engine would otherwise reset loading.
			if ($this->overloadshots > 0){
				$firedLastTurn = false;
				foreach ($this->fireOrders as $order){
					if ($order->type == 'normal' && $order->turn == $gamedata->turn - 1){
						$firedLastTurn = true;
						break;
					}
				}

				if ($firedLastTurn){
					$newExtraShots = $this->overloadshots - 1;
					if ($newExtraShots <= 0){
						// Sustained sequence complete — return to normal loading.
						// Cooldown (ForcedOfflineOneTurn) is handled by generateIndividualNotes.
						return new WeaponLoading(
							0, 0, 0, 0,
							$this->getLoadingTime(),
							$this->firingMode
						);
					} else {
						// Continue sustained sequence with decremented shot count.
						return new WeaponLoading(
							$this->getTurnsloaded(),
							$newExtraShots,
							0,
							$this->overloadturns,
							$this->getLoadingTime(),
							$this->firingMode
						);
					}
				} else {
					// Player chose not to fire — end sustained early.
					// Cooldown handled by generateIndividualNotes.
					return new WeaponLoading(
						0, 0, 0, 0,
						$this->getLoadingTime(),
						$this->firingMode
					);
				}
			}
		}
		return parent::calculateLoading($gamedata);
	}

	public function beforeFiringOrderResolution(TacGamedata $gamedata): void{
		// Detect a sustained fire order and arm the overload sequence.
		foreach ($this->fireOrders as $order){
			if ($order->type == 'normal'
				&& strpos($order->notes ?? '', 'HPC-Sustained') !== false
				&& $this->overloadshots == 0){
				$this->extraoverloadshots = 2;
				$this->overloadshots = 2;
				$this->firingMode = 2;
				$ship = $this->getUnit();
				if ($ship){
					$loading = new WeaponLoading(
						$this->getTurnsloaded(),
						$this->overloadshots,
						0,
						$this->overloadturns,
						$this->getLoadingTime(),
						$this->firingMode
					);
					SystemData::addDataForSystem($this->id, 0, $ship->id, $loading->toJSON());
				}
				break;
			}
		}

		/* Capture dice counts, nullify subordinate orders - and size $guns for interception
		   (TRIAD_ADVANCED_FEATURES_PLAN.md §2.3). Firing::automateIntercept gives a split-shot weapon a
		   budget of `guns - count(orders) + selfIntercepts`, so counting every order that is NOT a
		   selfIntercept once, plus one per defensive block, makes that budget come out at exactly the
		   number of blocks: the automation spends each block once and nothing more. The same figure
		   keeps validateManualIntercept's gun cap clear of the manual orders (they are counted here) and
		   keeps isValidInterceptor true only while a block is left.
		   The old sum counted every block twice and skipped subordinate orders, so a cutter that had lent
		   dice to another cutter's shot could be left with no budget for its own blocks. */
		$this->guns = 0;
		foreach ($this->fireOrders as $order){
			if ($order->type == 'selfIntercept'){
				if (strpos($order->notes ?? '', 'HPC-intercept') !== false && $order->shots > 0) $this->guns++;
				continue;
			}

			$this->guns++;

			// HPC-subordinate: nullify — dice already on primary order.
			if ($order->type == 'normal'
				&& strpos($order->notes ?? '', 'HPC-subordinate') !== false){
				$order->shots    = 0;
				$order->shotshit = 0;
				$order->needed   = 0;
				$order->rolled   = 100;
				$order->pubnotes = "";
				$order->updated  = true;
				continue;
			}

			if ($order->type == "normal"){
				$this->damageDice[$order->id] = $order->shots;
				$order->shots = 1;
			}
		}
	}

	public function getDamage(?FireOrder $fireOrder): int|float{
		$dice = isset($this->damageDice[$fireOrder->id]) ? $this->damageDice[$fireOrder->id] : 1;
		return Dice::d(10, $dice);
	}

	public function setMinDamage(): void{ $this->minDamage = 1; }

	public function setMaxDamage(): void{
		$ship = $this->getUnit();
		$count = $ship ? $this->countShipHyperplasmaCutters($ship) : 1;
		$this->maxDamage = 10 * (10 * $count);
	}

	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void{
		$this->changeFiringMode($fireOrder->firingMode);

		// Subordinate order — suppress entirely.
		if (strpos($fireOrder->notes ?? '', 'HPC-subordinate') !== false ||
			strpos($fireOrder->notes ?? '', 'technical - dice contributed') !== false){
			$fireOrder->chosenLocation = 0;
			$fireOrder->needed   = 0;
			$fireOrder->shots    = 0;
			$fireOrder->shotshit = 0;
			$fireOrder->rolled   = 100;
			$fireOrder->pubnotes = "";
			$fireOrder->updated  = true;
			$this->doNotIntercept = true;
			return;
		}

		// SUSTAINED MODE: auto-hit on continuation turns.
		// sustainedTarget is populated from the previous turn's individual notes,
		// so it is only set on turn 2 and turn 3 — never on the first fire turn.
		// This is the correct gate: if the target was hit last turn, auto-hit this turn.
		if ($this->isOverloadingOnTurn($gamedata->turn) &&
			isset($this->sustainedTarget[$fireOrder->targetid]) &&
			$this->sustainedTarget[$fireOrder->targetid] == 1){
			$fireOrder->needed = 100;
			$fireOrder->updated = true;
			$this->uninterceptable = true;
			$this->doNotIntercept = true;
			$fireOrder->pubnotes .= " Sustained shot automatically hits.";
			return;
		}

		parent::calculateHitBase($gamedata, $fireOrder);

		// Show dice count in fire resolution log.
		$dice = isset($this->damageDice[$fireOrder->id]) ? $this->damageDice[$fireOrder->id] : 1;
		$fireOrder->pubnotes .= " [" . $dice . "d10]";

		if ($this->isOverloadingOnTurn($gamedata->turn)){
			$fireOrder->pubnotes .= " [Sustained]";
		}
	}

	public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void{
		switch($gameData->phase){
			case 4:
				$ship = $this->getUnit();
				if ($this->isDestroyed() || $ship->isDestroyed()) break;

				$firingOrders = $this->getFireOrders($gameData->turn);

				// Player chose to end sustain early — force all cutters offline.
				if ($this->isOverloadingOnTurn($gameData->turn) && !$firingOrders){
					foreach ($ship->systems as $sys){
						if ($sys instanceof HyperplasmaCutter && !$sys->isDestroyed()){
							$crit = new ForcedOfflineOneTurn(-1, $ship->id, $sys->id, "ForcedOfflineOneTurn", $gameData->turn);
							$crit->updated = true;
							$crit->newCrit = true;
							$sys->criticals[] = $crit;
						}
					}
					break;
				}

				if (!$firingOrders) break;

				if ($this->isOverloadingOnTurn($gameData->turn) && ($this->overloadshots - 1) > 0){
					foreach ($firingOrders as $firingOrder){
						$didShotHit = $firingOrder->shotshit;
						$targetid   = $firingOrder->targetid;

						$this->individualNotes[] = new IndividualNote(
							-1, TacGamedata::$currentGameID, $gameData->turn, $gameData->phase,
							$ship->id, $this->id, 'targetinfo', 'ID of Target fired at',
							$targetid . ';' . $didShotHit
						);

						if ($didShotHit == 0) continue;

						$target = $gameData->getShipById($targetid);
						if (!$target) continue;
						foreach ($target->systems as $system){
							$dmgThisTurn = 0;
							foreach ($system->damage as $damage){
								if ($damage->turn == $gameData->turn
									&& $damage->shooterid == $ship->id
									&& $damage->weaponid == $this->id){
									$dmgThisTurn += $damage->damage;
								}
							}
							if ($dmgThisTurn > 0){
								$notes = min($dmgThisTurn, $system->armour);
								while ($notes > 0){
									$this->individualNotes[] = new IndividualNote(
										-1, TacGamedata::$currentGameID, $gameData->turn, $gameData->phase,
										$ship->id, $this->id, 'systeminfo', 'ID of System fired at', $system->id
									);
									$notes--;
								}
							}
						}
					}
				}

				// When sustain ends (last overloadshot), force siblings offline for cooldown.
				if ($this->isOverloadingOnTurn($gameData->turn) && $this->overloadshots <= 1){
					foreach ($ship->systems as $sys){
						if ($sys instanceof HyperplasmaCutter && !$sys->isDestroyed() && $sys->id != $this->id){
							$crit = new ForcedOfflineOneTurn(-1, $ship->id, $sys->id, "ForcedOfflineOneTurn", $gameData->turn);
							$crit->updated = true;
							$crit->newCrit = true;
							$sys->criticals[] = $crit;
						}
					}
				}
				break;
		}
	}

	public function onIndividualNotesLoaded(TacGamedata $gamedata): void{
		foreach ($this->individualNotes as $currNote){
			if ($currNote->turn == $gamedata->turn - 1){
				if ($currNote->notekey == 'targetinfo'){
					if (strpos($currNote->notevalue, ';') === false) continue;
					$parts = explode(';', $currNote->notevalue);
					if (count($parts) === 2){
						$this->sustainedTarget[$parts[0]] = $parts[1];
					}
				}
				if ($currNote->notekey == 'systeminfo'){
					$this->sustainedSystemsHit[] = $currNote->notevalue;
				}
			}
			// Look back 2 turns for armor bypass — sustain lasts up to 3 turns
			if ($currNote->turn == $gamedata->turn - 2){
				if ($currNote->notekey == 'systeminfo'){
					$this->sustainedSystemsHit[] = $currNote->notevalue;
				}
			}
		}
		$this->individualNotes = array();
	}

	public function getsustainedSystemsHit(): ?array{
		if (!empty($this->sustainedSystemsHit)) return $this->sustainedSystemsHit;
		return null;
	}

	public function shieldInteractionDamage(BaseShip $target, ?BaseShip $shooter, ?array $pos, int|float|null $turn, ShipSystem $shield, int|float $mod): int|float{
		$toReturn = max(0, $mod);
		if (!empty($this->sustainedTarget) && array_key_exists($target->id, $this->sustainedTarget)){
			$toReturn = 0;
		}
		return $toReturn;
	}

	public function stripForJson(): stdClass{
		$strippedSystem = parent::stripForJson();
		if (!empty($this->sustainedTarget)){
			$strippedSystem->sustainedTarget = $this->sustainedTarget;
		}
		$strippedSystem->maxDice = $this->maxDice;
		return $strippedSystem;
	}

} //endof class HyperplasmaCutter



class HyperplasmaMatrix extends Weapon {

    public ?string $name = "HyperplasmaMatrix";
    public int|string|null $displayName = "Hyperplasma Matrix";
    public ?string $iconPath = "HyperplasmaCutter.png";

	public int $factionAge = 4;//Ancient weapon, which sometimes has consequences!

    public string $damageType  = "Flash";
    public string $weaponClass = "Plasma";
    public array $firingModes = array(1 => "Flash");

    public int $raking       = 0;
    public int|float $rangePenalty = 1; // -5% per hex
    public int|float|null $loadingtime  = 1;
    public int|float $intercept    = 2; // -10% per fighter defensive intercept

    public string $animation      = "laser";
    public array $animationColor = array(200, 60, 220);

    public int|array $damageDice = array();

	public array $fireControl = array(0, 0, 0);

    function __construct(int $startArc, int $endArc, bool $dualMount = false) {
        parent::__construct(array(0), 1, 0, $startArc, $endArc);
    }

    public function setSystemDataWindow(int|float|null $turn): void {
        parent::setSystemDataWindow($turn);
        $this->data["Special"]  = "Plasma class, Flash mode. Fighter flight fires as a single combined weapon.";
        $this->data["Special"] .= "<br>Damage: 2d6+12 base + 2d6 per additional surviving fighter in the flight.";
        $this->data["Special"] .= "<br>Range penalty: -5% per hex.";
        $this->data["Special"] .= "<br>The flight is immune to its own Flash splash damage when in the same hex as the target.";
        $this->data["Special"] .= "<br>Defensive: each fighter generates an independent -10% intercept.";
    }

    // getUnit() returns the FighterFlight directly.
    // FighterFlight->systems contains the individual Fighter objects.
    private function getAliveFighterCount(): int {
        $flight = $this->getUnit();
        if (!$flight || !($flight instanceof FighterFlight)) return 1;
        $count = 0;
        foreach ($flight->systems as $fighter) {
            if (!$fighter->isDestroyed()) $count++;
        }
        return max(1, $count);
    }

    // Damage = N * 2d6 + 12 where N = surviving fighters.
    // Uses damageDice captured in beforeFiringOrderResolution when available,
    // falls back to live count otherwise.
    public function getDamage(?FireOrder $fireOrder): int|float {
        if (isset($this->damageDice[$fireOrder->id])) {
            return Dice::d(6, $this->damageDice[$fireOrder->id]) + 12;
        }
        $n = $this->getAliveFighterCount();
        return Dice::d(6, $n * 2) + 12;
    }

    public function setMinDamage(): void { $this->minDamage = 14; } // 1 fighter: 2+12
    public function setMaxDamage(): void { $this->maxDamage = 84; } // 6 fighters: 12+12

    // Combine all fire orders from the flight into one primary shot.
    // The lowest-ID HyperplasmaMatrix weapon with a fire order this turn
    // becomes the primary. All others are nullified so they do not appear
    // in the fire resolution log or trigger animations.
    public function beforeFiringOrderResolution(TacGamedata $gamedata): void {
        $flight = $this->getUnit();
        if (!$flight || !($flight instanceof FighterFlight)) return;

        // Find the lowest-ID HyperplasmaMatrix weapon across all alive fighters
        // in the flight that has a normal fire order this turn.
        $primaryWeapon  = null;
        $primaryOrderId = null;

        foreach ($flight->systems as $fighter) {
            if ($fighter->isDestroyed()) continue;
            foreach ($fighter->systems as $sys) {
                if (!($sys instanceof HyperplasmaMatrix)) continue;
                foreach ($sys->fireOrders as $order) {
                    if ($order->type == 'normal' && $order->turn == $gamedata->turn) {
                        if ($primaryWeapon === null || $sys->id < $primaryWeapon->id) {
                            $primaryWeapon  = $sys;
                            $primaryOrderId = $order->id;
                        }
                    }
                }
            }
        }

        if ($primaryWeapon === null) return;

        // Process this weapon's orders
        foreach ($this->fireOrders as $order) {
            if ($order->type != 'normal' || $order->turn != $gamedata->turn) continue;

            if ($this->id == $primaryWeapon->id && $order->id == $primaryOrderId) {
                // Primary shot — capture alive fighter count for getDamage
                $this->damageDice[$order->id] = $this->getAliveFighterCount() * 2;
                $order->shots = 1;
                $this->guns   = 1;
            } else {
                // Subordinate — fully nullify so no log entry, no animation,
                // no missed shot display.
                $order->shots    = 0;
                $order->shotshit = 0;
                $order->needed   = 0;
                $order->rolled   = 100;
                $order->pubnotes = "";
                $order->updated  = true;
            }
        }
    }

    // Suppress subordinate orders before parent runs so they generate
    // no log entry and no animation.
    public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void {
        if ($fireOrder->shots == 0 && $fireOrder->shotshit == 0 &&
            $fireOrder->needed == 0 && $fireOrder->rolled == 100) {
            $fireOrder->pubnotes  = "";
            $fireOrder->updated   = true;
            $this->doNotIntercept = true;
            return;
        }

        parent::calculateHitBase($gamedata, $fireOrder);

        // Add alive fighter count to log
        $n = isset($this->damageDice[$fireOrder->id])
            ? $this->damageDice[$fireOrder->id] / 2
            : $this->getAliveFighterCount();
        $fireOrder->pubnotes .= " [" . (int)$n . " fighters, " . ((int)$n * 2) . "d6+12]";
    }

    // Skip fully nullified subordinate orders and handle self-immunity.
    public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void {
        if ($fireOrder->shots == 0 && $fireOrder->shotshit == 0 &&
            $fireOrder->needed == 0 && $fireOrder->rolled == 100) {
            return;
        }

        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        $target  = $gamedata->getShipById($fireOrder->targetid);

        // Self-immunity: flight immune to own flash splash in same hex
        if ($shooter && $target) {
            $shooterHex = $shooter->getHexPos();
            $targetHex  = $target->getHexPos();
            if ($shooterHex->q == $targetHex->q && $shooterHex->r == $targetHex->r) {
                $shooter->hyperplasmaMatrixImmune = true;
            }
        }

        parent::fire($gamedata, $fireOrder);

        if ($shooter) {
            $shooter->hyperplasmaMatrixImmune = false;
        }
    }

    // Skip damage to the shooting flight when it is immune to own flash.
    public function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder,
                              array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $noOverkill = false, ?int $location = null): void {
        if (!empty($shooter->hyperplasmaMatrixImmune) && $target->id == $shooter->id) {
            return;
        }
        parent::doDamage($target, $shooter, $system, $damage, $fireOrder,
                         $pos, $gamedata, $noOverkill, $location);
    }
} //endof class HyperplasmaMatrix


class PlasmaDriver extends Pulse{
        public ?string $name = "PlasmaDriver";
        public int|string|null $displayName = "Plasma Driver";
		public ?string $iconPath = "PlasmaDriver.png";

		public int $factionAge = 4;//Ancient weapon, which sometimes has consequences!

        public string $animation = "bolt";
        public array $animationColor = array(75, 250, 90);

        public int|float $grouping = 15;
        public int|float $maxpulses = 5;
        public int $priority = 6;
		protected int $useDie = 3; //die used for base number of hits	
        
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
        
        public int|float $rangePenalty = 0.5;
    	public int|float $rangeDamagePenalty = 0.5;
        public array $fireControl = array(6, 4, 3); // fighters, <mediums, <capitals 

	    public string $damageType = "Pulse"; 
	    public string $weaponClass = "Plasma"; 
        
		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc )
		{
			//maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ){
				$maxhealth = 6;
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
				$this->data["Special"] .= "Does less damage over distance (0.5 per hex).";   
		$this->data["Special"] .= "<br>Ignores half of armor.";  
		}

        public function getDamage(?FireOrder $fireOrder): int{        return 22;   }
		
    }  // end of class PlasmaDriver


class FuserArray extends Plasma{	
	public ?string $name = "FuserArray";
    public int|string|null $displayName = "Fuser Array";
	public ?string $iconPath = "FuserArray.png";    

    public int $priority = 2;
    public int|float $rangeDamagePenalty = 0.66;

	public int $factionAge = 4;//Ancient weapon, which sometimes has consequences!
		        
    public int|float|null $loadingtime = 1;			
    public int|float $guns = 2;
    protected int $originalGuns = 2; //starting number of guns, before any GunLost crits; used to gate the "both guns lost = destroyed" check

    public int|float $rangePenalty = 0.33;
    public array $fireControl = array(0, 4, 5); // fighters, <=mediums, <=capitals 

    //Twin Array uses the standard weapon crit chart PLUS a special 20+ result (GunLost):
    //one of the two guns is destroyed. 25+ adds GunLost on top of ReducedRange+ReducedDamage.
    protected array $possibleCriticals = array(14 => "ReducedRange", 19 => "ReducedDamage", 20 => "GunLost", 25 => array("ReducedRange", "ReducedDamage", "GunLost"));

	public string $damageType = "Flash"; 
	public string $weaponClass = "Plasma"; 
    public array $firingModes = array( 1 => "Normal", 2=> "Split");
    public bool $canSplitShots = false; //Allows Firing Mode 2 to split shots.
    public array $canSplitShotsArray = array(1=>false, 2=>true );

    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
        if ( $maxhealth == 0 ) $maxhealth = 24;
        if ( $powerReq == 0 ) $powerReq = 10;
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }
		
        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);   
            $this->data["Special"] = "Can use 'Split' Firing Mode to target different enemy units.";
        }
		
	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 6)+26;   }
    public function setMinDamage(): void{     $this->minDamage = 32;      }
    public function setMaxDamage(): void{     $this->maxDamage = 86;      }

        //Each GunLost critical destroys one of the two guns, so the Twin Array fires one
        //less shot for each. Runs via onConstructed (and setSystemDataWindow), translating
        //the GunLost crits into the actual reduced $guns count used when fire orders are built.
        public function effectCriticals(): void{
            parent::effectCriticals();//apply ReducedRange/ReducedDamage etc.
            $gunsLost = $this->hasCritical("GunLost", false);//count GunLost crits in effect up to the current turn
            $this->guns = max(0, $this->originalGuns - $gunsLost);
        }

        //If every gun has been destroyed by GunLost crits, the whole weapon is destroyed.
        //Runs in Pass 2 of the crit phase (after Pass 1 has added all GunLost crits), so two
        //GunLost crits scored the same turn are both seen here.
        public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
            parent::criticalPhaseEffects($ship, $gamedata);//Some critical effects like Limpet Bore might destroy weapon in this phase.

            if($this->isDestroyed()) return;//already destroyed - also guards replay re-runs from adding a duplicate destroy entry.

            $gunsLost = $this->hasCritical("GunLost", false);//count GunLost crits in effect up to the current turn
            if($gunsLost >= $this->originalGuns){//all guns gone - destroy the weapon.
                $damageCaused = $this->getRemainingHealth();
                $damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $damageCaused, 0, 0, -1, true, false, "", "GunLost");
                $damageEntry->updated = true;
                $this->damage[] = $damageEntry;
            }
        }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();
        $strippedSystem->splitArcs = $this->splitArcs;
        if ($this->guns != $this->originalGuns) $strippedSystem->guns = $this->guns;//send reduced gun count (GunLost crit) so the client shows the right Split shot count.
        return $strippedSystem;
	}

}//end of class FuserArray



	
?>
