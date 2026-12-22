<?php declare(strict_types=1);
// Added by Jasper

    class Molecular extends Weapon{
        public string $damageType = "Standard"; 
        public string $weaponClass = "Molecular"; 
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

    }

    class FusionCannon extends Molecular{
        public ?string $name = "fusionCannon";
        public int|string|null $displayName = "Fusion Cannon";
        public string $animation = "bolt";
        public array $animationColor =  array(175, 225, 175);

        public int|float $intercept = 2;
        public int $priority = 6; //that's heavy hitting power


        public int|float|null $loadingtime = 1;


        public int|float $rangePenalty = 1;
        public array $fireControl = array(4, 3, 3); // fighters, <mediums, <capitals


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+9;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 19 ;      }
        
    }


    class HeavyFusionCannon extends FusionCannon{
        public ?string $name = "heavyFusionCannon";
        public int|string|null $displayName = "Heavy Fusion Cannon";
	    
	    /*
        public $animation = "beam";
        public $animationExplosionScale = 0.30;
        public $projectilespeed = 10;
        public $animationWidth = 9;
        public $trailLength = 25;
*/
        public int|float|null $loadingtime = 2;
        public int|float $intercept = 1;
        public int $priority = 6;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+14;   }
        public function setMinDamage(): void{     $this->minDamage = 16 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 34 ;      }
    }



    class LightFusionCannon extends LinkedWeapon{
        public ?string $name = "lightfusionCannon";
        public int|string|null $displayName = "Light Fusion Cannon";
        public string $animation = "bolt";
	public array $animationColor = array(175, 225, 175);//changing to the same as Fusion Cannon
	    /*
        public $animationColor = array(30, 170, 255);
        public $trailColor = array(30, 170, 255);
        public $animationExplosionScale = 0.10;
        public $projectilespeed = 12;
        public $animationWidth = 2;
        public $trailLength = 10;
*/
        public int|float $intercept = 0;
        public int|float|null $loadingtime = 1;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
        public int $priority = 3;

        public string $damageType = "Standard"; 
        public string $weaponClass = "Molecular"; 

        function __construct(int $startArc, int $endArc, int $damagebonus, int $shots){
            $this->damagebonus = $damagebonus;
            $this->shots = $shots;
            $this->defaultShots = $shots;
            $this->intercept = $shots;

            if ($damagebonus >= 3) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 5) $this->priority++;
            if ($damagebonus >= 7) $this->priority++;
            
            $ns = min(3,$shots); //no graphics for more than 3 weapons
            $this->iconPath = "lightfusionCannon$ns.png";
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }

    }


    // mhhh... extended from Raking as that involves less code duplication
    class MolecularDisruptor extends Raking
    {
        public ?string $name = "molecularDisruptor";
        public int|string|null $displayName = "Molecular Disruptor";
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

        public int|float $intercept = 0;
        public int|float|null $loadingtime = 4;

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
            $this->data["Special"] .= "Reduces armor of facing structure.";
        }

        protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void{
            parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
			if ($system->advancedArmor) return; //advanced armor prevents effect 
            if(!$this->alreadyReduced){ 
                //$struct = $target->getStructureSystem($location); //this caused problems if first rake penetrated!
				$sectionFacing = $target->getHitSection($shooter, $fireOrder->turn);
				$struct = $target->getStructureSystem($sectionFacing); 
                if ($struct === null) return; //a fighter flight has no Structure: nothing to reduce
                if ($struct->advancedArmor) return; //advanced armor prevents effect
                if(!$struct->isDestroyed($fireOrder->turn-1)){ //last turn Structure was still there...
                    $this->alreadyReduced = true; //do this only for first part of shot that actually connects
                    $crit = new ArmorReduced(-1, $target->id, $struct->id, "ArmorReduced", $gamedata->turn);
                    $crit->updated = true;
                    $crit->inEffect = false;
                    $struct->criticals[] = $crit;
                }
            }
        }       

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2) + 30;   }
        public function setMinDamage(): void{     $this->minDamage = 2+30;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20+30;      }
    } //endof class MolecularDisruptor



class SuperHeavyMolecularDisruptor extends Raking
    {
        public ?string $name = "superHeavyMolecularDisruptor";
        public int|string|null $displayName = "Super Heavy Molecular Disruptor";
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

        public int|float $intercept = 0;
        public int|float|null $loadingtime = 6;

        public array $firingModes = array(
            1 => "Raking",
            2 => "Piercing"
        );

        public int|float $rangePenalty = 0.5;

        public array $fireControlArray = array( 1=>array(null, 1, 3), 2=>array(null, -3, -1) ); //Raking and Piercing mode, respectively - Piercing adds -4!

        public string $damageType = "Raking"; 
        public array $damageTypeArray = array(1=>'Raking', 2=>'Piercing');
        public string $weaponClass = "Molecular"; 
                        
        private bool $alreadyReduced = false;
        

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
            $this->data["Special"] .= "Reduces armor of facing structure by 2 points.";
        }

		protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void{
		    parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
		    
		    if ($system->advancedArmor) return; // advanced armor prevents effect
		    
		    if(!$this->alreadyReduced){ 
		        //$struct = $target->getStructureSystem($location); //this caused problems if first rake penetrated!
		        $sectionFacing = $target->getHitSection($shooter, $fireOrder->turn);
		        $struct = $target->getStructureSystem($sectionFacing); 

		        if ($struct === null) return; // a fighter flight has no Structure: nothing to reduce
		        if ($struct->advancedArmor) return; // advanced armor prevents effect
		        
		        if(!$struct->isDestroyed($fireOrder->turn-1)){ // last turn Structure was still there...
		            $this->alreadyReduced = true; // do this only for the first part of the shot that actually connects
		            
		            $crit1 = new ArmorReduced(-1, $target->id, $struct->id, "ArmorReduced", $gamedata->turn);
		            $crit1->updated = true;
		            $crit1->inEffect = false;
		            $struct->criticals[] = $crit1;

		            // Add the crit twice since Super Heavy Distruptor reduces armour by 2.
		            $crit2 = clone $crit1;
		            $struct->criticals[] = $crit2;
		        }
		    }
		}    

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4) + 32;   }
        public function setMinDamage(): void{     $this->minDamage = 4+32;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40+32;      }
	} //endof class SuperHeavyMolecularDisruptor


   class MolecularPenetrator extends Raking{
        public ?string $name = "molecularPenetrator";
        public int|string|null $displayName = "Molecular Penetrator";
        public string $animation = "laser";
        public array $animationColor = array(100, 100, 255);
	    /*
        public $trailColor = array(30, 170, 255);
        public $animationWidth = 4.5;
        public $animationWidth2 = 0.3;
        public $animationExplosionScale = 0.35;
	*/
	    
        public int $priority = 7;
        public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

        public int|float $intercept = 0;
        public int|float|null $loadingtime = 4;

        public array $firingModes = array(
            1 => "Raking",
            2 => "Piercing"
        );

        public int|float $rangePenalty = 0.33;

        public array $fireControlArray = array( 1=>array(null, 1, 4), 2=>array(null, -3, 0) ); //Raking and Piercing mode, respectively - Piercing adds -4!

        public string $damageType = "Raking"; 
        public array $damageTypeArray = array(1=>'Raking', 2=>'Piercing');
        public string $weaponClass = "Molecular"; 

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
            $this->data["Special"] .= "Can fire in Raking or Piercing modes.";
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+15;   }
        public function setMinDamage(): void{     $this->minDamage = 4+15;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40+15;      }
    }//endof class MolecularPenetrator



    class DestabilizerBeam extends Molecular{
        public ?string $name = "destabilizerBeam";
        public int|string|null $displayName = "Destabilizer Beam";
        public string $animation = "laser";
        public array $animationColor = array(100, 100, 255);
	    /*
        public $trailColor = array(30, 170, 255);
        public $animationWidth = 4.5;
        public $animationWidth2 = 0.3;
        public $animationExplosionScale = 0.35;
	*/
	    
        public int $priority = 2; 
        public int|float $intercept = 0;
        public int|float|null $loadingtime = 4;

        public array $firingModes = array(
            1 => "Piercing"
        );

        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-5, 1, 6); // fighters, <mediums, <capitals
        
        public string $damageType = "Piercing"; 
        public string $weaponClass = "Molecular"; 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 6)+30;   }
        public function setMinDamage(): void{     $this->minDamage = 6+30;      }
        public function setMaxDamage(): void{     $this->maxDamage = 60+30;      }
    }



    class MolecularFlayer extends Molecular{
        public ?string $name = "molecularFlayer";
        public int|string|null $displayName = "Molecular Flayer";
        public string $animation = "trail";
        public array $animationColor = array(0, 200, 200);
        public int|float $animationExplosionScale = 0.7; //needed, as weapon does no damage
	    /*
        public $trailColor = array(0, 200, 200);
        public $animationExplosionScale = 0.50;
        public $projectilespeed = 15;
        public $animationWidth = 6;
        public $trailLength = 15;
	*/
        public int $priority = 1;

        public int|float $intercept = 0;
        public int|float|null $loadingtime = 1;

        public array $firingModes = array(
            1 => "Flaying"
        );
	    
        public string $damageType = "Standard"; //simplest
        public string $weaponClass = "Molecular"; 
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(null, 0, 4); // fighters, <mediums, <capitals
        private bool $alreadyFlayed = false; //to avoid doing this multiple times

	    
        public function setSystemDataWindow(int|float|null $turn): void{
            $this->data["Special"] = "Reduces armor of facing section (structure and all systems).";
            parent::setSystemDataWindow($turn);
        }

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0;      }

        protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void{
            //$location is guaranteed to be filled in this case!     
            if($this->alreadyFlayed) return;
            $this->alreadyFlayed = true; //avoid doing that multiple times
            foreach ($target->systems as $system){
                if ($system->advancedArmor) return;
                if ($target->shipSizeClass<=1 || $system->location === $location){ //MCVs and smaller ships are one huge section technically
                    $crit = new ArmorReduced(-1, $target->id, $system->id, "ArmorReduced", $gamedata->turn);
                    $crit->updated = true;
                    $crit->inEffect = false;
                    $system->setCritical($crit); //$system->criticals[] = $crit;
                }
            }
        } //endof function doDamage
        
    } //endof class MolecularFlayer


    class FusionAgitator extends Raking{
        public ?string $name = "fusionAgitator";
        public int|string|null $displayName = "Fusion Agitator";
        public string $animation = "laser";
        public array $animationColor = array(0, 200, 200);
        public int|float $animationExplosionScale = 0.35; //make it thin, despite high damage potential!
	    /*
        public $trailColor = array(30, 170, 255);
        public $animationWidth = 2;
        public $animationWidth2 = 0.3;
        public $animationExplosionScale = 0.15;
*/
        public int|float $intercept = 0;
        public int|float|null $loadingtime = 3;
        public int $raking = 6;
        public $addedDice;
        public int $priority = 8; //damage dealing mode means it's not very effective as stripping systems, and should be fired late despite high damage potential

        public int|bool $boostable = true;
        public $boostEfficiency = 4;
        public ?int $maxBoostLevel = 4;

        public array $firingModes = array(
            1 => "Raking"
        );

        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(null, 4, 4); // fighters, <mediums, <capitals
        //private $damagebonus = 10;

        public string $damageType = "Raking"; 
        public string $weaponClass = "Molecular"; 


        public function setSystemDataWindow(int|float|null $turn): void{
            $boost = $this->getExtraDicebyBoostlevel($turn);            
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            } 
            //Raking(6) is already described in Raking class
            $this->data["Special"] .= 'Treats armor as if it was 1 point lower.';
            $this->data["Special"] .= '<br>Can be boosted for increased dmg output (+1d10 per 4 power added, up to 4 times).';
            $this->data["Boostlevel"] = $boost;
        }


        private function getExtraDicebyBoostlevel(int|float|string|null $turn): int{
            $add = 0;
            switch($this->getBoostLevel($turn)){
                case 1:
                    $add = 1;
                    break;
                case 2:
                    $add = 2;
                    break;
                case 3:
                    $add = 3;
                    break;
                case 4:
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
 
        public function getSystemArmourBase(?BaseShip $target, ?ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int|float{ //standard part of armor - reduce by 1!
            $armour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
            $armour = $armour - 1;
            $armour = max(0,$armour);
            return $armour;
        }
                        
        public function getDamage(?FireOrder $fireOrder): int|float{
            $add = $this->getExtraDicebyBoostlevel($fireOrder->turn);
            $dmg = Dice::d(10, (5 + $add)) +10;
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
            $this->minDamage = 5 + ($boost * 1) + 10;
        }   

        public function setMaxDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
            $this->maxDamage = 50 + ($boost * 10) + 10;
        }  
   }
 
 	class EarlyFusionAgitator extends Raking{
 		public ?string $name = "earlyFusionAgitator";
        public int|string|null $displayName = "Early Fusion Agitator";
        public string $animation = "laser";        
        public int|float $intercept = 0;
        public int|float|null $loadingtime = 3;
        public int $raking = 6;
        public int $priority = 7; //damage dealing mode means it's not very effective as stripping systems, and should be fired late despite high damage potential

        public array $firingModes = array(
            1 => "Raking"
        );

        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(null, 2, 4); // fighters, <mediums, <capitals

        public string $damageType = "Raking"; 
        public string $weaponClass = "Molecular"; 

        public function getSystemArmourBase(?BaseShip $target, ?ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int|float{ //standard part of armor - reduce by 1!
            $armour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
            $armour = $armour - 1;
            $armour = max(0,$armour);
            return $armour;
        }
                                
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+10;   }
        public function setMinDamage(): int{   return  $this->minDamage = 14 ;      }
        public function setMaxDamage(): int{   return  $this->maxDamage = 50 ;      }
         
   }//endof class EarlyFusionAgitator

  class FusionCutter extends Raking{ //Even earlier version of Fusion Agitator used by Yolu on OSATs
        public ?string $name = "fusionCutter";
        public int|string|null $displayName = "Fusion Cutter";
        public string $animation = "laser";
        public array $animationColor = array(0, 200, 200);
        public int|float $animationExplosionScale = 0.35; //make it thin, despite high damage potential!
	    /*
        public $trailColor = array(30, 170, 255);
        public $animationWidth = 2;
        public $animationWidth2 = 0.3;
        public $animationExplosionScale = 0.15;
*/
        public int|float $intercept = 0;
        public int|float|null $loadingtime = 3;
        public int $raking = 6;
        public int $priority = 7; //damage dealing mode means it's not very effective as stripping systems, and should be fired late despite high damage potential

        public array $firingModes = array(
            1 => "Raking"
        );

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(null, 2, 3); // fighters, <mediums, <capitals

        public string $damageType = "Raking"; 
        public string $weaponClass = "Molecular"; 
                        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+8;   }
        public function setMinDamage(): int{   return  $this->minDamage = 12 ;      }
        public function setMaxDamage(): int{   return  $this->maxDamage = 48 ;      }
         
   }//endof	class FusionCutter
	      
        //Yolu heavy fighter weapon
    class LightMolecularDisruptor extends Raking{
        public ?string $name = "molecularDisruptor";
        public int|string|null $displayName = "Light Molecular Disruptor";
        public string $animation = "laser";
        public array $animationColor = array(30, 170, 255);
	    /*
        public $animationExplosionScale = 0.20;
        public $projectilespeed = 10;
        public $animationWidth = 5;
        public $trailLength = 12;
        */
        public int|float|null $loadingtime = 3;
        public int $raking = 10;
        public bool $exclusive = true;
        public int $priority = 8;//fighter Raking weapon
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-4, 0, 3); // fighters, <mediums, <capitals 

        public string $damageType = "Raking"; 
        public string $weaponClass = "Molecular"; 
        private bool $alreadyReduced = false;
        
        function __construct(int $startArc, int $endArc, int $damagebonus){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{      
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = 'Reduces armor on facing Structure if at least 3 fighters hit';
        }

        protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void{
            parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
			if ($system->advancedArmor) return;
            if(!$this->alreadyReduced){ 
                $this->alreadyReduced = true; 
                if(LightMolecularDisrupterHandler::checkArmorReduction($target, $shooter)){ //static counting!
					$sectionFacing = $target->getHitSection($shooter, $fireOrder->turn);
					$struct = $target->getStructureSystem($sectionFacing); 
                    //$struct = $target->getStructureSystem($location);
                    if (!$struct || $struct->advancedArmor) return; //a fighter flight has no Structure to reduce
                    if(!$struct->isDestroyed($fireOrder->turn-1)){ //last turn Structure was still there...
                        $crit = new ArmorReduced(-1, $target->id, $struct->id, "ArmorReduced", $gamedata->turn);
                        $crit->updated = true;
                        $crit->inEffect = false;
                        $struct->criticals[] = $crit;
                    }
                }
            }
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+15;   }
        public function setMinDamage(): int{   return  $this->minDamage = 17 ;      }
        public function setMaxDamage(): int{   return  $this->maxDamage = 35 ;      }
    }

        //Yolu heavy fighter weapon
    class LightMolecularDisruptorShip extends Raking{
        public ?string $name = "molecularDisruptor";
        public int|string|null $displayName = "Light Molecular Disruptor";
        public string $animation = "laser";
        public array $animationColor = array(30, 170, 255);
	    /*
        public $animationExplosionScale = 0.20;
        public $projectilespeed = 10;
        public $animationWidth = 5;
        public $trailLength = 12;
        */
        public int|float|null $loadingtime = 3;
        public int $raking = 10;
  //      public $exclusive = true;
        public int $priority = 8;//fighter Raking weapon
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-4, 0, 3); // fighters, <mediums, <capitals 

        public string $damageType = "Raking"; 
        public string $weaponClass = "Molecular"; 
        private bool $alreadyReduced = false;
        

        
        public function setSystemDataWindow(int|float|null $turn): void{      
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = 'Reduces armor on facing Structure if at least 3 shots hit';
        }

        protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void{
            parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
			if ($system->advancedArmor) return;
            if(!$this->alreadyReduced){ 
                $this->alreadyReduced = true; 
                if(LightMolecularDisrupterHandler::checkArmorReduction($target, $shooter)){ //static counting!
					$sectionFacing = $target->getHitSection($shooter, $fireOrder->turn);
					$struct = $target->getStructureSystem($sectionFacing); 
                    //$struct = $target->getStructureSystem($location);
                    if ($struct === null) return; //a fighter flight has no Structure: nothing to reduce
                    if ($struct->advancedArmor) return;
                    if(!$struct->isDestroyed($fireOrder->turn-1)){ //last turn Structure was still there...
                        $crit = new ArmorReduced(-1, $target->id, $struct->id, "ArmorReduced", $gamedata->turn);
                        $crit->updated = true;
                        $crit->inEffect = false;
                        $struct->criticals[] = $crit;
                    }
                }
            }
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+15;   }
        public function setMinDamage(): int{   return  $this->minDamage = 17 ;      }
        public function setMaxDamage(): int{   return  $this->maxDamage = 35 ;      }
    }//end of LightMolecularDisruptorShip


    class LightMolecularDisrupterHandler{
        private static $hits = array();
        
        /* checks if armor reduction should occur (returns true if so)
            increases internal counters needed to do so
        */
        public static function checkArmorReduction(?BaseShip $target, ?BaseShip $shooter): bool{ 
            $currentTurn = TacGamedata::$currentTurn;

            // Always clean-up first.
            foreach (LightMolecularDisrupterHandler::$hits as $hit){
                if($hit['turn'] != $currentTurn) unset($hit);
            }

            // add new hit to the array
            LightMolecularDisrupterHandler::$hits[] = array('turn'=>$currentTurn, 'shooter'=>$shooter->id ,'target'=>$target->id);

            // Check if this was number 3 for a certain target. If so, decrease armor of the structure
            $count = 0;

            foreach(LightMolecularDisrupterHandler::$hits as $hit){
                //    Debug::log("Checking array");
                if($hit['shooter'] == $shooter->id && $hit['target'] == $target->id){
                    $count++; //       Debug::log("Count is ".$count." for shooter id ".$shooter->id);
                }
            }

            if($count===3){ //   Debug::log("Count is 3 for shooter id ".$shooter->id." and target id ".$target->id);
                return true;
            }

            return false;
        }
    }//endof class LightMolecularDisrupterHandler



	/*fighter-sized Polarity Cannon - primary weapon of Shadow fighters*/
    class FtrPolarityCannon extends LinkedWeapon{
        public ?string $name = "FtrPolarityCannon";
		public ?string $iconPath = "ftrPolarityCannon.png";
        public int|string|null $displayName = "Polarity Cannon";
        public string $animation = "trail";
        public array $animationColor = array(45, 180, 255);
	    /*
        public $trailColor = array(45, 180, 255);
        public $animationExplosionScale = 0.15;
        public $projectilespeed = 12;
        public $animationWidth = 2;
        public $trailLength = 10;
	*/
		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!

        public int|float $intercept = 1; //weapon can (..probably...) intercept at default rules... probably intended as a single shot of -2/-3 - but in FV these shots are separate, so that's a lot of separate -1s
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 2; //full power (one more shot) needs longer charge
		public int|float $guns = 2;//3 after a turn of charging

        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        public int $priority = 5; //2d6+2 qualifies as "large" fighter weapon, I think! 

        public string $damageType = "Standard"; 
        public string $weaponClass = "Molecular"; 

        function __construct(int $startArc, int $endArc, int $shots=1){
            $this->shots = $shots;
            $this->defaultShots = $shots;
            //$this->intercept = $shots;
            /* ATM no special graphics for multi-barrel weapons, as they do not exist
            $ns = min(3,$shots); //no graphics for more than 3 weapons
            $this->iconPath = "lightfusionCannon$ns.png";
			*/
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            switch($this->turnsloaded){
                case 2:
                    $this->guns = 3;
                    break;
				default:
                    $this->guns = 2;
                    break;
            }            
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Can fire accelerated ROF for less shots:";  
			$this->data["Special"] .= "<br> - 1 turn: 2 shots"; 
			$this->data["Special"] .= "<br> - 2 turns: 3 shots"; 
			$this->data["Special"] .= "<br>REMINDER: as an Accelerator weapon, it will not be used for interception unless specifically ordered to do so!"; 
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6,2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }

		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->data = $this->data;		
			$strippedSystem->guns = $this->guns;		
			return $strippedSystem;
		}

    }//endof class ftrPolarityCannon

        

	/*Molecular Slicer Beam - primary weapon of large Shadow ships. Light variety.*/
    class MolecularSlicerBeamL extends Raking{
		public ?string $name = "MolecularSlicerBeamL";
        public int|string|null $displayName = "Light Slicer Beam";
		public ?string $iconPath = "MolecularSlicerBeamL.png";
		
        public string $animation = "laser";
        public array $animationColor = array(213, 0, 255); //thick, purple beam
    	public int|float $animationExplosionScale = 0.2; //Manually set, as high-strength of Slicer makes split shots a little too large.

		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!
		public array $firingModes = array(1 =>'Sweeping');
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 3;
		
        public int|float $rangePenalty = 0.33;//-1/3 hexes
        public array $fireControl = array(2, 4, 6); // fighters, <=mediums, <=capitals 
		public int $priority = 7;//heavy Raking weapon - with armor-ignoring 
		public bool $uninterceptable = true;
        public int|float $intercept = 0; //Light Slicer can't actually intercept.
		public int $raking = 10;
        public string $damageType = "Raking"; 
        public string $weaponClass = "Molecular"; 	
        
        //New variables to allow sweeping split shots.
        public int $maxVariableShots = 8; //Default value, will be amended in front end anyway.
		public bool $canSplitShots = true; //Allows Firing Mode 1 to split shots.
		public bool $specialHitChanceCalculation	= true;	 //To update targeting tooltip in Front End               	

		//Slicers are usually THE weapons of Shadow ships - hence higher repair priority
		public int|float $repairPriority = 6;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired
        protected bool $overrideCallingRestrictions = true;

        /* --- Slicer damage allocation -------------------------------------------------
         * A Slicer's volley is TWO pools, both fixed by charge time (and, for the Heavy,
         * by firing mode - see getEffectiveTurnsLoaded):
         *     - damage DICE  (d10s)        -> $maxDiceArray
         *     - SET damage   (flat points) -> $setDamageArray
         * The player splits BOTH freely across as many shots as they like in the client's
         * allocation dialogs (molecular.js). Dice arrive in the fire order's ->shots field
         * as they always have; the set-damage allocation arrives encoded in ->notes as
         * "MSB|d:<dice>|s:<set>" - the same channel the Hypergraviton Blaster uses for its
         * transfer list (Manager.php copies the client's notes onto the rehydrated
         * FireOrder, and DBManager round-trips it).
         *
         * beforeFiringOrderResolution parses the token, RE-CLAMPS both numbers against the
         * real pools (client input is never trusted), stashes the result per fire order id
         * and strips the token again. getDamage then just looks the numbers up.
         *
         * Whatever is left unspent becomes self-interception capacity: one intercept per
         * unused die and one per unused whole block of $setDamageBlock points.
         * These properties are PROTECTED and the logic lives here once: MolecularSlicerBeamM
         * and ...H only override the pool tables. (They used to redeclare all of this as
         * `private` plus their own copies of the methods - PHP gives each declaring class
         * its own storage for a private property, so the two had to be kept in lockstep or
         * one would silently read an empty array.)
         */
        protected int|array $damageDice = array();            //fire order id => d10s allocated to it
        protected array $setDamage = array();             //fire order id => flat set damage allocated to it
        protected array $maxDiceArray = array(1 => 4, 2 => 6, 3 => 8);
        protected array $setDamageArray = array(1 => 4, 2 => 6, 3 => 8);
        protected int $setDamageBlock = 6;              //points of set damage that buy one self-intercept
        protected int|float $spareInterceptCapacity = 0;      //unused dice + unused whole blocks of set damage
        protected bool $legacyDamageSplit = false;       //true when no order carried a set-damage payload
        protected array $uniqueIntercepts = array();

		function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 10;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }


		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Uninterceptable. Ignores armor.";
			$this->data["Special"] .= "<br>Split fire: may divide d10 dice and set damage freely between several targets; each shot after the first is -5% to hit, cumulative.";
            $this->data["Special"] .= "<br>Can fire accelerated for less damage:";
			$this->data["Special"] .= "<br> - 1 turn: 4d10+4";
			$this->data["Special"] .= "<br> - 2 turns: 6d10+6";
			$this->data["Special"] .= "<br> - 3 turns: 8d10+8";
			//$this->data["Special"] .= "<br>May spend 1d10 dice to gain -10 intercept, this is cumulative and suffers no degradation.";
			//$this->data["Special"] .= "<br>Each self-intercept dice committed increases the number of shots Slicer may intercept, as well as the total interception amount.";
        }

		/*Slicers ignore armor, except against hardened advanced armor*/
		public function getSystemArmourBase(?BaseShip $target, ?ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int|float{
		$tempArmor = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
			if ($system->hardAdvancedArmor) {
				return $tempArmor / 2;
			}else{
				return 0;
			}
        }

        /* Turns of charge this shot may actually draw on. Plain 1-3 here; the Heavy Slicer
         * overrides it because its Raking mode never draws on a full three-turn charge.
         * $fireOrder is used for the mode where one is available - prepareFiring only calls
         * changeFiringMode AFTER beforeFiringOrderResolution, so $this->firingMode is not
         * yet trustworthy at that point. */
        protected function getEffectiveTurnsLoaded(?FireOrder $fireOrder = null): int{
            return min(3, max(1, $this->turnsloaded));
        }

        protected function getMaxDice(?FireOrder $fireOrder = null): int{
            return $this->maxDiceArray[$this->getEffectiveTurnsLoaded($fireOrder)];
        }

        protected function getMaxSetDamage(?FireOrder $fireOrder = null): int{
            return $this->setDamageArray[$this->getEffectiveTurnsLoaded($fireOrder)];
        }

        /* Reads the "MSB|d:<dice>|s:<set>" token the client encodes into a fire order's
         * notes, returning array('dice'=>int, 'set'=>int) - or null when the order carries
         * no payload (a client from before set-damage allocation shipped).
         *
         * The token is removed from ->notes as a side effect so nothing downstream appends
         * to or re-parses it. Note what that does and does NOT reach the DB:
         *  - OFFENSIVE orders: calculateHitBase runs later in the same request and overwrites
         *    notes wholesale with its hit breakdown, which is what gets stored.
         *  - SELF-INTERCEPT orders: already INSERTed during FireGamePhase::process, and never
         *    marked ->updated (Firing::prepareFiring skips them), so the stored row KEEPS its
         *    token. That is harmless and mildly useful - it leaves the defensive allocation
         *    auditable, and re-parsing it on a reload yields the same answer. The combat log
         *    never shows it either way: getAllFireOrdersForLogPrint filters on rolled !== 0
         *    and self-intercept orders always have rolled = 0. */
        protected function parseAllocation(FireOrder $order): ?array{
            if (empty($order->notes)) return null;
            if (!preg_match('/MSB\|d:(\d+)\|s:(\d+)/', $order->notes, $matches)) return null;
            $order->notes = trim(str_replace($matches[0], '', $order->notes));
            return array('dice' => (int)$matches[1], 'set' => (int)$matches[2]);
        }

        public function beforeFiringOrderResolution(TacGamedata $gamedata): void{
            $this->damageDice = array();
            $this->setDamage = array();
            $this->guns = 0;

            //Pools are set by charge time and (for the Heavy) by the mode actually declared,
            //so take the mode from the first offensive order rather than $this->firingMode.
            $modeOrder = null;
            foreach ($this->fireOrders as $order) {
                if ($order->type == "normal"){
                    $modeOrder = $order;
                    break;
                }
            }

            $diceLeft = $this->getMaxDice($modeOrder);
            $setLeft = $this->getMaxSetDamage($modeOrder);
            $sawSetPayload = false;
            $anythingDeclared = false;

            foreach ($this->fireOrders as $order) {
                /* Add +1 gun for each order like this so that intercept algorithms allow it any
                   selfIntercepts. Firing::automateIntercept re-derives a split weapon's remaining
                   budget as `guns - count(fireOrders)` and then adds one back per selfIntercept, so
                   padding $guns by the order count makes that expression collapse to
                   (markers + spare) - which IS the Slicer's allowance.

                   ⚠ A MANUAL 'intercept' order must NOT be padded in (bug found in game 4306,
                   2026-08-20). It appears in BOTH terms of that expression, so it cancelled itself
                   out and left the marker it had already spent looking untouched: 22 markers + 22
                   hand-assigned intercepts still handed the automation a budget of 22, and it
                   assigned all 22 over again - 44 defensive shots against 4 missiles. Skipping it
                   here makes the expression collapse to (markers - manual intercepts + spare),
                   which is the allowance actually left. Nothing else changes: a Slicer with no
                   manual orders gets exactly the same number it always did.
                   See MANUAL_INTERCEPTION_PLAN.md §16. */
                if ($order->type != "intercept") $this->guns++;

                if ($order->type != "normal" && $order->type != "selfIntercept") continue;

                $payload = $this->parseAllocation($order);
                if ($payload !== null) $sawSetPayload = true;

                if ($order->type == "normal"){ //Offensive shot.
                    //Dice have always ridden in ->shots; when a payload is present it is
                    //authoritative for both numbers.
                    $dice = ($payload !== null) ? $payload['dice'] : (int)$order->shots;
                    $set = ($payload !== null) ? $payload['set'] : 0;
                }else{ //Defensive shot - one die OR one block of set damage, never both.
                    $dice = ($payload !== null) ? $payload['dice'] : 1; //older clients always spent a die
                    $set = ($payload !== null) ? $payload['set'] : 0;
                }

                //Re-clamp against what is actually left. The client caps its own inputs, but
                //the pools are the server's to enforce.
                $dice = max(0, min($dice, $diceLeft));
                $set = max(0, min($set, $setLeft));
                $diceLeft -= $dice;
                $setLeft -= $set;
                if ($dice > 0 || $set > 0) $anythingDeclared = true;

                $this->damageDice[$order->id] = $dice;
                $this->setDamage[$order->id] = $set;

                if ($order->type == "normal"){
                    $order->shots = 1; //Set to a single shot after capturing dice used for this shot.
                }else{
                    $order->notes = ''; //in-memory only for a self-intercept - see parseAllocation
                }
            }

            //Not one order carried a set-damage payload: orders declared by a pre-update
            //client (or before this update shipped, mid-turn). Fall back to the old
            //behaviour of splitting the flat pool evenly between the offensive shots.
            $this->legacyDamageSplit = !$sawSetPayload;

            //Spare capacity: unused dice plus unused WHOLE blocks of set damage (part-blocks
            //are lost). This is headroom for Firing::automateIntercept's per-gun loop only -
            //how many shots the Slicer may actually engage is governed by the self-intercept
            //orders the player DECLARED (see getInterceptionMod), exactly as spare dice have
            //always worked. Only counted once something has actually been declared, so an
            //idle Slicer still reports no guns.
            $this->spareInterceptCapacity = $diceLeft + (int)floor($setLeft / $this->setDamageBlock);
            if ($anythingDeclared) $this->guns += $this->spareInterceptCapacity;
        }

		public function calculateHitBase(TacGamedata $gamedata, FireOrder $fireOrder): void {
            //If called shot on fighter, 0 called shot mod since Slicers can freely select which fighter to hit.		    
            $target = $gamedata->getShipById($fireOrder->targetid);        
            if($fireOrder->calledid !== -1 && $target instanceof FighterFlight) $this->calledShotMod = 0; 		    
            
            parent::calculateHitBase($gamedata, $fireOrder);
    
		    $hitmod = 0; // Initialize
		    // Find the position of THIS fireOrder in the array
		    $index = 0; // Initialize index

		    foreach ($this->fireOrders as $i => $splitShots) {
		        if ($splitShots->id === $fireOrder->id) {
		            $index = $i;
                    break;
		        }
            }    

		    // Use $index to adjust the hitmod or fireOrder->needed as necessary
		    // Example: Modify hitmod based on shot position                     
		    $hitmod = $index * 5; // Example logic (adjust as needed)             
		    $fireOrder->needed -= $hitmod; // Modify fireOrder->needed based on hitmod 		            
            
		}  

    public function getInterceptionMod(?TacGamedata $gamedata, ?FireOrder $intercepted): int|float{
        //Slicers can freely combine their self-intercepts into a single strong intercept or multiple small ones.
        //Therefore, two self-intercepts at -10 would always be -20 e.g. no degradation.
        //How many separate shots may be engaged is set by the self-intercept orders the
        //player DECLARED - one per die and one per block of set damage committed in the
        //self-interception dialog. Merely leaving capacity unspent does NOT buy engagements
        //(it only pads $guns, which is loop headroom); otherwise a Slicer that committed a
        //single die would get its entire remaining volley as free point defence.
        $allowedIntercepts = 0; //Counter for how many individual intercepts can be made

        foreach ($this->fireOrders as $order){ //Need to  extract normal types from list fo fireOrder objects.
            if($order->type == "intercept"){ //A previous intercept
                if(!(in_array($order->targetid, $this->uniqueIntercepts, true))) { //An intercept order with a targetid we haven't saved yet.
                    $this->uniqueIntercepts[] = $order->targetid;
                }
            }else if($order->type == "selfIntercept"){
                $allowedIntercepts++;
            }
        }
        $noOfIntercepts = count($this->uniqueIntercepts);

        if($noOfIntercepts <= $allowedIntercepts){ //Still headroom to intercept based on number of selfIntercept orders committed by player.
            return $this->intercept * 5;
        }else{
            return 0;
        }

    }//endof  getInterceptionMod

	public function getDamage(?FireOrder $fireOrder): int|float {
        //Both numbers were parsed, clamped and stashed by beforeFiringOrderResolution.
        $damDice = isset($this->damageDice[$fireOrder->id]) ? $this->damageDice[$fireOrder->id] : 0;

        if ($this->legacyDamageSplit){
            //Declared before per-shot set damage existed: split the flat pool evenly between
            //the offensive shots, as this weapon used to.
            $noOfShots = 0;
            foreach ($this->fireOrders as $fOrder) {
                if($fOrder->type == "normal") $noOfShots++; //Only count offensive shots for this.
            }
            $nonDiceDam = $this->getMaxSetDamage($fireOrder);
            if ($noOfShots > 1) $nonDiceDam = floor($nonDiceDam / $noOfShots);
        }else{
            $nonDiceDam = isset($this->setDamage[$fireOrder->id]) ? $this->setDamage[$fireOrder->id] : 0;
        }

        return Dice::d(10, $damDice) + $nonDiceDam;
	}



		/*
		public function getDivider(){ //by how much damage should be divided - depends on mode
			$divider = 1;
			switch($this->firingMode){
					case 2:
							$divider = 3;
							break;
					case 3:
							$divider = 6;
							break;
					default:
							$divider = 1;
							break;
			}
			return $divider;
		}
		
		public function getDamage($fireOrder) {
			//$dmg = 0;
            $diceMod = 0;	
			$loadedtime = $this->turnsloaded;
            $noOfShots = 0;
  
            //Count number of non-intercept orders    
            foreach ($this->fireOrders as $fOrder) {
                if($fOrder->type === "selfIntercept"){
                    $diceMod++;
                }else if($fOrder->type !== "intercept"){
                    $noOfShots++; //Don't add autogenerated intercept shots.
                }    
            }
  
		    // Determine base damage based on turns loaded
            if($this->damageRoll <= 0){//Not rolled yet            
                switch($loadedtime){
                    case 1:
		                $dmg = Dice::d(10, 4 - $diceMod) + 4;   
                        $this->damageRoll = $dmg;                       
                        break;
                    case 2:
		                $dmg = Dice::d(10, 6 - $diceMod) + 6;
                        $this->damageRoll = $dmg;                          
                        break;
                    case 3: //if actual 3 turns - remember to set weapon to overkilling in Piercing mode!
                    default: //3 turns
		                $dmg = Dice::d(10, 8 - $diceMod) + 8;	
                        $this->damageRoll = $dmg;                          		
                        break;
                }
            }    

		    // Adjust damage based on firing mode
            $finalDmg = 0;           
		    if ($noOfShots > 1) {
		        $finalDmg = floor($this->damageRoll / $noOfShots);
		    }else{
                $finalDmg = $this->damageRoll;               
            }

		    return $finalDmg;    		    
			   
		}
*/                    

        public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 8 ;
                    break;
                case 2:
                    $this->minDamage = 12 ;  
                    break;
                default:
                    $this->minDamage = 16 ;  
                    break;
            }
 
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 44 ;
                    break;
                case 2:
                    $this->maxDamage = 66 ;  
                    break;
                default:
                    $this->maxDamage = 88 ;  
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
			$strippedSystem->overrideCallingRestrictions = $this->overrideCallingRestrictions;	            				
			return $strippedSystem;
		}

	}//endof class MolecularSlicerBeamL
	

	/*Molecular Slicer Beam - primary weapon of large Shadow ships. Regular variety.*/
    class MolecularSlicerBeamM extends MolecularSlicerBeamL{
		public ?string $name = "MolecularSlicerBeamM";
        public int|string|null $displayName = "Slicer Beam";
		public ?string $iconPath = "MolecularSlicerBeamM.png";		   
    	public int|float $animationExplosionScale = 0.25; //Manually set, as high-strength of Slicer makes split shots a little too large.
		public array $firingModes = array(1 =>'Sweeping');		
        public int|float $rangePenalty = 0.33;//-1/3 hexes
        public array $fireControl = array(4, 6, 8); // fighters, <=mediums, <=capitals 
		public int $priority = 7;//heavy Raking weapon - with armor-ignoring 

		public int $raking = 15;
        public int|float $intercept = 2;        
        public string $damageType = "Raking"; 
        public string $weaponClass = "Molecular"; 

        //New variables to allow sweeping split shots.
        public int $maxVariableShots = 16; //Default value, will be amended in front end anyway.
		public bool $canSplitShots = true; //Allows Firing Mode 1 to split shots.
        public array $canSplitShotsArray = array(1=>true);
		public bool $specialHitChanceCalculation	= true;	 //To update targeting tooltip in Front End
        //Only the pool tables differ from the Light Slicer - the allocation, clamping and
        //self-interception logic all live on MolecularSlicerBeamL.
        protected array $maxDiceArray = array(1 => 8, 2 => 12, 3 => 16);
        protected array $setDamageArray = array(1 => 12, 2 => 24, 3 => 36);

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 15;
            if ( $powerReq == 0 ) $powerReq = 12;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Uninterceptable. Ignores armor. 15-point rakes.";
			$this->data["Special"] .= "<br>Split fire: may divide d10 dice and set damage freely between several targets; each shot after the first is -5% to hit, cumulative.";
			$this->data["Special"] .= "<br>Can fire accelerated for less damage:";
			$this->data["Special"] .= "<br> - 1 turn: 8d10+12";
            $this->data["Special"] .= "<br> - 2 turns: 12d10+24";
			$this->data["Special"] .= "<br> - 3 turns: 16d10+36";
			$this->data["Special"] .= "<br>Self-intercept: spend 1d10 dice, or " . $this->setDamageBlock . " set damage, for -10 intercept (cumulative, no degradation). Each one also adds a shot the Slicer may intercept and raises the total intercepted.";
        }


        public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 8+12 ;
                    break;
                case 2:
                    $this->minDamage = 12+24 ;  
                    break;
                default:
                    $this->minDamage = 16+36 ;  
                    break;
            }   
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 80+12 ;
                    break;
                case 2:
                    $this->maxDamage = 120+24 ;  
                    break;
                default:
                    $this->maxDamage = 160+36 ;  
                    break;
            }
		}
		
	}//endof class MolecularSlicerBeamM


    class MolecularSlicerBeamH extends MolecularSlicerBeamL{
		public ?string $name = "MolecularSlicerBeamH";
        public int|string|null $displayName = "Heavy Slicer Beam";
		public ?string $iconPath = "MolecularSlicerBeamH.png";		   
    	public int|float $animationExplosionScale = 0.3; //Manually set, as high-strength of Slicer makes split shots a little too large.		
        public array $firingModes = array(1=>'Piercing', 2 =>'Raking');        
	    public int $modeLetters = 1;	
        public int|float $rangePenalty = 0.33;//-1/3 hexes
        public array $fireControl = array(0, 2, 4); // fighters, <=mediums, <=capitals 
        public array $fireControlArray = array(1=>array(0,2,4), 2=>array(4, 6, 8));
		public int $priority = 2;//primary mode being Piercing! otherwise heavy Raking weapon - with armor-ignoring 
		public array $priorityArray = array(1=>2, 2=>3);        

		public int $raking = 15;
        public int|float $intercept = 2;
        public string $damageType = "Piercing"; 
        public string $weaponClass = "Molecular"; 
        public array $startArcArray = array(); 
        public array $endArcArray = array();        
        public bool $splitArcs = false; //two arcs live at once when the ctor is given a second pair - see Weapon::$startArcArray
        
        //New variables to allow sweeping split shots.
        public int $maxVariableShots = 24; //Default value, will be amended in front end anyway.
		public bool $canSplitShots = true; //Allows weapon to split shots.
        public array $canSplitShotsArray = array(1=>true, 2=>true);        
	    protected bool $multiModeSplit = true; //Can split shots across different modes
		public bool $specialHitChanceCalculation	= true;	 //To update targeting tooltip in Front End
        //Only the pool tables (and the Raking cap in getEffectiveTurnsLoaded) differ from the
        //Light Slicer - allocation, clamping and self-interception live on MolecularSlicerBeamL.
        protected array $maxDiceArray = array(1 => 8, 2 => 16, 3 => 24);
        protected array $setDamageArray = array(1 => 12, 2 => 24, 3 => 36);


		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, ?int $startArc2 = null, ?int $endArc2 = null){
            if ( $maxhealth == 0 ) $maxhealth = 18;
            if ( $powerReq == 0 ) $powerReq = 16;     

            if($startArc2 !== null || $endArc2 !== null){      
                $this->startArcArray[0] = $startArc; //Set rear arcs manually
                $this->endArcArray[0] = $endArc; 
                $this->startArcArray[1] = $startArc2;
                $this->endArcArray[1] = $endArc2; 
                $this->splitArcs = true;                          
            }                                   
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		//if charged for 3 turns and mode is Piercing - set doOverkill; otherwise unset it
		public function changeFiringMode(int|string|null $newMode): void{
			parent::changeFiringMode($newMode); 
			if (($this->turnsloaded >=3) && $this->firingMode ==1){                
				$this->doOverkill=true;
			}else{
				$this->doOverkill=false;
			}				
		}
	    
		public function setSystemDataWindow(int|float|null $turn): void{			
			parent::setSystemDataWindow($turn);                 
			$this->data["Special"] = "Uninterceptable. Ignores armor. 15-point rakes.";
			$this->data["Special"] .= "<br>Full power (3 turns armed): fires ONLY in Piercing mode, which becomes Piercing (Standard) with overkill. Raking mode still fires, at 2-turn output.";
			$this->data["Special"] .= "<br>Split fire: may divide d10 dice and set damage freely between several targets; each shot after the first is -5% to hit, cumulative.";
			$this->data["Special"] .= "<br>Can fire accelerated for less damage:";
			$this->data["Special"] .= "<br> - 1 turn: 8d10+12";
			$this->data["Special"] .= "<br> - 2 turns: 16d10+24";
			$this->data["Special"] .= "<br> - 3 turns: 24d10+36";
			$this->data["Special"] .= "<br>Self-intercept: spend 1d10 dice, or " . $this->setDamageBlock . " set damage, for -10 intercept (cumulative, no degradation). Each one also adds a shot the Slicer may intercept and raises the total intercepted.";
        }

        /* Raking can never draw on a full three-turn charge - it is capped at two turns'
         * output. This one override carries that rule into BOTH pools (dice and set damage)
         * and into the legacy even-split fallback. Prefer the mode declared on the fire
         * order: Firing::prepareFiring only calls changeFiringMode AFTER
         * beforeFiringOrderResolution, so $this->firingMode is stale at that point. */
        protected function getEffectiveTurnsLoaded(?FireOrder $fireOrder = null): int{
            $mode = ($fireOrder !== null) ? $fireOrder->firingMode : $this->firingMode;
            $loaded = min(3, max(1, $this->turnsloaded));
            if ($mode == 2) $loaded = min(2, $loaded);
            return $loaded;
        }

		public function calculateHitBase(TacGamedata $gamedata, FireOrder $fireOrder): void {
            //If called shot on fighter, 0 called shot mod since Slicers can freely select which fighter to hit.		    
            $target = $gamedata->getShipById($fireOrder->targetid);        
            if($fireOrder->calledid !== -1 && $target instanceof FighterFlight) $this->calledShotMod = 0; 

		    Weapon::calculateHitBase($gamedata, $fireOrder); //Don't call direct parent, duplicates some hitmods
    
		    $hitmod = 0; // Initialize
		    // Find the position of THIS fireOrder in the array
		    $index = 0; // Initialize index
		    foreach ($this->fireOrders as $i => $splitShots) {
		        if ($splitShots->id === $fireOrder->id) {
		            $index = $i;
		            break; // Exit the loop
		        }
		    }
		    // Use $index to adjust the hitmod or fireOrder->needed as necessary
		    // Example: Modify hitmod based on shot position
		    $hitmod = $index * 5; // Example logic (adjust as needed) 
		    $fireOrder->needed -= $hitmod; // Modify fireOrder->needed based on hitmod 		     
            
            //If piercing mode used on less than full charge, should use Raking Fire Control, so add +20%
            //if($this->turnsloaded < 3 && ($fireOrder->firingMode == 1 || $fireOrder->firingMode == 3)){
            if($this->turnsloaded < 3 && $fireOrder->firingMode == 1){                
                $fireOrder->needed += 20; // Modify fireOrder->needed based on hitmod              
            }            
            
		}  

        public function setMinDamage(): void{
			$loadedtime = $this->turnsloaded;

			if($this->firingMode == 2){//cannot use 3-turns power for shots other than Piercing                
				$loadedtime = min(2,$loadedtime);
			}
            switch($loadedtime){
                case 1:
                    $this->minDamage = 8+12 ;
                    break;
                case 2:
                    $this->minDamage = 16+24 ;  
                    break;
                default:
                    $this->minDamage = 24+36 ;  
                    break;
            } 
		}
             
        public function setMaxDamage(): void{
			$loadedtime = $this->turnsloaded;

			if($this->firingMode == 2){//cannot use 3-turns power for shots other than Piercing                
				$loadedtime = min(2,$loadedtime);
			}
            switch($loadedtime){
                case 1:
                    $this->maxDamage = 80+12 ;
                    break;
                case 2:
                    $this->maxDamage = 160+24 ;  
                    break;
                default:
                    $this->maxDamage = 240+36 ;  
                    break;
            }
		}


    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();    
        $strippedSystem->multiModeSplit = $this->multiModeSplit;
        $strippedSystem->splitArcs = $this->splitArcs;        						                                        
        return $strippedSystem;
	}	        
		
	}//endof class MolecularSlicerBeamH


    /*Shadow "export" light weapon*/
    class MultiphasedCutterL extends Weapon{        
        public ?string $name = "MultiphasedCutterL";
        public ?string $iconPath = "MultiphasedCutterL.png";
        public int|string|null $displayName = "Light Multiphased Cutter";
        public string $animation = "laser";
        public array $animationColor = array(9, 0, 255); //animate as a dark blue beam, like from Shadow Omega light weapons fire in the show

        public int $priority = 5; //medium Standard, with average dmg of 13
		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!
        
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
                
        public int|float $rangePenalty = 0.5;//-1/2 hexes
        public array $fireControl = array(6, 3, 3); // fighters, <mediums, <capitals 
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Molecular"; 
    
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
                
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }    
    }//endof class MultiphasedCutterL



    /*Shadow Destroyer defensive weapon - essentially triple mount of Light Multiphased Cutters (way more power efficient)*/
    class MultiphasedCutter extends MultiphasedCutterL {        
        public ?string $name = "MultiphasedCutter";
        public ?string $iconPath = "MultiphasedCutter.png";
        public int|string|null $displayName = "Multiphased Cutter";
        
        public int|float $guns = 3; 
        public bool $canSplitShots = false; //Allows Firing Mode 2 to split shots.
		public array $canSplitShotsArray = array(1=>false, 2=>true );
        
        public array $firingModes = array( 1 => "Normal", 2=> "Split");        
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }


		public function setSystemDataWindow(int|float|null $turn): void{			
			parent::setSystemDataWindow($turn);   
			$this->data["Special"] = "Can use 'Split' Firing Mode to target different enemy units.";
}


    }//endof class MultiphasedCutter


 

?>
