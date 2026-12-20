<?php declare(strict_types=1);
    
    class InterceptorMkI extends Weapon implements DefensiveSystem{

        public array $trailColor = array(30, 170, 255);
        
        public ?string $name = "interceptorMkI";
        public int|string|null $displayName = "Interceptor I";
        public string $animation = "trail";
        public ?string $iconPath = "interceptor.png";
        public array $animationColor = array(30, 170, 255);
        //public $animationExplosionScale = 0.15;
        public int $priority = 4;

            
        public int|float $intercept = 3;
             
        public int|float|null $loadingtime = 1;
  
        public int|float $rangePenalty = 2;
        public array $fireControl = array(null, null, null); // fighters, <mediums, <capitals 
        
        public $output = 3;
        
        public int|float|string|null $tohitPenalty = 0;
        public int|float|string|null $damagePenalty = 0;

        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";

	    public int|bool $boostable = true;
	    public $boostEfficiency = 0;
	    public ?int $maxBoostLevel = 1;
		protected bool $canShootMines = true; //marker to let weapons that normally can't shoot MCVs to shoot mines.
		public bool $onMine = false;
    
        public function getDefensiveType(): string
        {
            return "Interceptor";
        }
        
        public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
            parent::onConstructed($ship, $turn, $phase);
            $this->tohitPenalty = $this->getOutput();
            $this->damagePenalty = 0;
     
        }
        
        public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
            if($this->isDestroyed($turn-1) || $this->isOfflineOnTurn($turn))
                return 0;

            $output = $this->output;
            $output += $this->outputMod; //outputMod is negative itself
            return $output;
        }

        public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{
            return 0;
        }

         protected function getBoostLevel(int|float|null $turn): int|float{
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

	    public function beforeFiringOrderResolution(TacGamedata $gamedata): void{		
		    parent::beforeFiringOrderResolution($gamedata);
	        if($this->getBoostLevel($gamedata->turn) > 0){
	            $this->intercept = 0; //If weapon is boosted for Offensive Mode, cannot intercept!      	
            	$this->fireControl = array(6, null, null);
	        }        
		} //endof function beforeFiringOrderResolution
  
		
		public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
		{	
			parent::calculateHitBase($gamedata, $fireOrder);

			$targetShip = $gamedata->getShipById($fireOrder->targetid); 
			if($targetShip instanceof Mine) $fireOrder->needed -= 20;	//-20% to hit mines.	
					
		}// end of function calculateHitBase 


        public function setSystemDataWindow(int|float|null $turn): void{
            //$this->data["Weapon type"] = "Particle";
            //$this->data["Damage type"] = "Standard";
            if($this->getBoostLevel($turn) > 0 || $this->onMine){ //Boosted i.e. switched to Offeensive Mode this turn.
            	$this->fireControl = array(6, null, null); //To allow Offensive firing.       	
	            $this->intercept = 0; //If weapon is boosted for Offensive Mode, cannot intercept!            
            } 
            $this->data["Special"] = "Energy Web: -15 to hit on arc with active Interceptor.";
            $this->data["Special"] .= "<br>Can be fired offensively at fighters and mines (-20% to hit) by boosting this system in Initial Orders Phase (at zero cost).";
            $this->data["Special"] .= "<br>However, when boosted system loses its Intercept Rating (E-Web is unaffected).";             
            parent::setSystemDataWindow($turn);
        }

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, bool $mine = false){
            parent::__construct(
                $armour, $maxhealth, $powerReq, $startArc, $endArc, $this->output);
			if($mine) $this->onMine = true;	
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 15 ;      } 
        
		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->fireControl = $this->fireControl;
			$strippedSystem->intercept = $this->intercept;		
			$strippedSystem->canShootMines = $this->canShootMines;										
			return $strippedSystem;
		}        
                      
    } //endof class Interceptor MkI
    


    class InterceptorMkII extends InterceptorMkI{
        public ?string $name = "interceptorMkII";
        public int|string|null $displayName = "Interceptor II";
        
        public $output = 4;
        public int|float $intercept = 4;
        public array $fireControl = array(null, null, null);

	    public function beforeFiringOrderResolution(TacGamedata $gamedata): void{		
		    parent::beforeFiringOrderResolution($gamedata);
	        if($this->getBoostLevel($gamedata->turn) > 0){
	            $this->intercept = 0; //If wepaon is boosted for Offensive Mode, cannot intercept!      	
            	$this->fireControl = array(8, null, null);
	        }        
		} //endof function beforeFiringOrderResolution
                        
        public function setSystemDataWindow(int|float|null $turn): void{
        	parent::setSystemDataWindow($turn);
            if($this->getBoostLevel($turn) > 0){           	
            	$this->fireControl = array(8, null, null); //To allow Offensive firing.       	
	            $this->intercept = 0; //If weapon is boosted for Offensive Mode, cannot intercept!            
            }          
            $this->data["Special"] = "Energy Web: -20 to hit on arc with active Interceptor.";
            $this->data["Special"] .= "<br>Can be fired offensively at fighters and mines (-20% to hit) by boosting this system in Initial Orders Phase (at zero cost).";
            $this->data["Special"] .= "<br>However, when boosted system loses its Intercept Rating (E-Web is unaffected).";              
        }
    }
    

    class InterceptorPrototype extends InterceptorMkI{
        public ?string $name = "interceptorPrototype";
        public int|string|null $displayName = "Interceptor Prototype";
        public int $priority = 3;
        
        public $output = 2;
        public int|float $intercept = 2;
                
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            if($this->getBoostLevel($turn) > 0){ //Boosted i.e. switched to Offeensive Mode this turn.
            	$this->fireControl = array(6, null, null); //To allow Offensive firing.       	
	            $this->intercept = 0; //If weapon is boosted for Offensive Mode, cannot intercept!            
            }            
            $this->data["Special"] = "Energy Web: -10 to hit on arc with active Interceptor.";
            $this->data["Special"] .= "<br>Can be fired offensively at fighters and mines (-20% to hit) by boosting this system in Initial Orders Phase (at zero cost).";
            $this->data["Special"] .= "<br>However, when boosted system loses its Intercept Rating (E-Web is unaffected).";  
		}

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 13 ;      }
    }



    class GuardianArray extends Weapon{
        public array $trailColor = array(30, 170, 255);
        
        public ?string $name = "guardianArray";
        public int|string|null $displayName = "Guardian Array";
        public string $animation = "bolt"; //originally Laser, but bolt seems more appropriate
        public array $animationColor = array(30, 170, 255);
        //public $animationExplosionScale = 0.15;
        public int $priority = 4;
            
        public int|float $intercept = 3;
             
        public bool $freeintercept = true;
        public int|float|null $loadingtime = 1;
  
        
        public int|float $rangePenalty = 3;
        public array $fireControl = array(8, null, null); // fighters, <mediums, <capitals 

        public string $damageType = "Standard";
        public string $weaponClass = "Particle";
		protected bool $canShootMines = true; //marker to let weapons that normally can't shoot MCVs to shoot mines.        
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
		{	
			parent::calculateHitBase($gamedata, $fireOrder);

			$targetShip = $gamedata->getShipById($fireOrder->targetid); 
			if($targetShip instanceof Mine) $fireOrder->needed -= 20;	//-20% to hit mines.	
					
		}// end of function calculateHitBase 

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Can intercept fire directed at other ships, as long as Guardian is between firing unit and target and has firing unit in arc.";
            $this->data["Special"] .= "Can fire offensively at Mines, but has -20% to hit.";			
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 15 ;      }        

		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->canShootMines = $this->canShootMines;										
			return $strippedSystem;
		}   

    }



    class SentinelPointDefense extends GuardianArray{

        public array $trailColor = array(30, 170, 255);
        
        public ?string $name = "sentinelPointDefense";
        public int|string|null $displayName = "Sentinel Point Defense";
        public string $animation = "laser";
        public array $animationColor = array(30, 170, 255);
        public int|float $animationExplosionScale = 0.15; //irrelevant with no offensive mode...

            
        public int|float $intercept = 3;
             
        public bool $freeintercept = true;
        public int|float|null $loadingtime = 1;

        public int|float $rangePenalty = 6;
        public array $fireControl = array(null, null, null); // fighters, <mediums, <capitals 
		protected bool $canShootMines = true; //marker to let weapons that normally can't shoot MCVs to shoot mines.   		

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Can intercept fire directed at other ships, as long as Sentinel Defense is between firing unit and target and has firing unit in arc.";
        }

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0;      }
    } //endof class SentinelPointDefense



    class Particleimpeder extends Weapon implements DefensiveSystem{
        /*Abbai defensive system*/
        /*changed so it can be boosted for power, instead of EW; boost part affects fighters (only!) hit chance*/      
        public ?string $name = "Particleimpeder";
        public int|string|null $displayName = "Particle Impeder";
        public ?string $iconPath = "particleImpeder.png";
	    
        public string $animation = "laser";
        public array $animationColor = array(160, 160, 160);
        public int|float $animationExplosionScale = 0.15; //irrelevant with no offensive mode...
	    
	    
        public int $priority = 1; //will never fire anyway except defensively, purely a defensive system
            
        public int|float $intercept = 3;
             
        public int|float|null $loadingtime = 1;
  
        public int|float $rangePenalty = 2; //irrelevant
        public array $fireControl = array(null, null, null); // fighters, <mediums, <capitals 
        
        public $output = 0;
	
        
        public int|bool $boostable = true; //can be boosted for additional effect
	    public $boostEfficiency = 0; //cost to boost by 1 - FREE (it will impact EW instead)
        public ?int $maxBoostLevel = 20; //maximum boost allowed - just technical limitation, rules dont set any maximum; 20 seems close enough to "unlimited" :)
        public bool $canInterceptUninterceptable = true; //can intercept weapons that are normally uninterceptable
        
        public int|float|string|null $tohitPenalty = 0;
        public int|float|string|null $damagePenalty = 0;
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";
        
    	protected bool $ewBoosted = true;          
        
     	protected array $possibleCriticals = array( //different than usual B5Wars weapon - simplification
            16=>"ForcedOfflineOneTurn"
	);
	    
	    
        private function getBoostLevel(int|float|null $turn): int|float{
            $boostLevel = 0;
            foreach ($this->power as $i){
                    if ($i->turn != $turn) continue;
                    if ($i->type == 2){
                            $boostLevel += $i->amount;
                    }
            }
            return $boostLevel;
        }
	            
        public function getInterceptRating(int|float|null $turn): int|float{
            $ir = 3 + $this->getBoostLevel($turn);
            return $ir;
        }
	    
        public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
            parent::onConstructed($ship, $turn, $phase);
            $this->tohitPenalty = $this->getOutput();
            $this->damagePenalty = 0;
            $this->intercept = $this->getInterceptRating($turn);
            $this->output = $this->getOutput();
        }
        public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
            if ($this->isDestroyed($turn-1) || $this->isOfflineOnTurn($turn)) return 0;
            //now it affects everything, as per rules :)
            //if (!($shooter instanceof FighterFlight)) return 0;//affects fighters only!
            $output = $this->getBoostLevel($turn);
            $output += $this->outputMod; //outputMod is negative itself
            return $output;
        }
        public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{
            //no effect on actual damage
            return 0;
        }
	    
        public function getDefensiveType(): string
        {
            return "Impeder";
        }
	    
  
        public function setSystemDataWindow(int|float|null $turn): void{
			$this->data["Boostlevel"] = $this->getBoostLevel($turn);
            $this->data["Special"] = "Can intercept uninterceptable weapons.";
            $this->data["Special"] .= "<br>Can be boosted for increased intercept rating (5% per step, up to +" . $this->maxBoostLevel . " steps).";
            $this->data["Special"] .= "<br>Boost means channeling EW through Impeder - it does not cost Power, but EW available."; //this effect is handled by EW routines in front end! - function getEWLeft
            $this->data["Special"] .= "<br>Boost itself reduces hit chance of all incoming fire (shield-like, but cumulative with regular shields). Impeder cannot be flown under.";
			$this->data["Special"] .= "<br>Does not reduce damage.";
            parent::setSystemDataWindow($turn);
            
            $this->intercept = $this->getInterceptRating($turn);
			if ($this->data["Boostlevel"] > 0) {
				$this->outputDisplay = $this->data["Boostlevel"]; //display boost level on weapon - this equals to shield rating, which is important - while arming status is irrelevant for 1/turn weapon
			}else{
				$this->outputDisplay = '-'; //because '0' is interpreted as empty and display resets to default!
			}
        }
          
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    if ($maxhealth == 0) $maxhealth = 6;
	    if ($powerReq == 0) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc, $this->output);
        }
   
        private function checkIsFighterUnderShield($target, $shooter, $weapon): bool{ //no flying under Impeder
            return false;
        }
	    
        
        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }
        
		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->ewBoosted = $this->ewBoosted;													
			return $strippedSystem;
		}           
        
    }//endof class ParticleImpeder




    class EMWaveDisruptor extends Weapon{
        public array $trailColor = array(30, 170, 255);        
        public ?string $name = "eMWaveDisruptor";
        public int|string|null $displayName = "EM-Wave Disruptor";
        public string $animation = "laser";
        public array $animationColor = array(30, 170, 255);
        public int|float $animationExplosionScale = 0.15;
        public int|float $animationWidth2 = 0;
        public int|bool $boostable = true; //no limit to number of boosts; +1 shot ber boost. Originally can combine 2 shots for -6 interception (and no further than that), in FV there are no special rules regarding this (eg. may use as many as desired but is affected by degradation as normal)
        public $boostEfficiency = 4;            
        public int|float $intercept = 3;
        public int|float|null $loadingtime = 1;
        public int|float $guns = 2; //2 separate shots; can be boosted
		public ?string $iconPath = "emWaveDisruptor.png";
		public int $priority = 2; //important for AF fire only, but priority 2 stays 2
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(4, null, null); // fighters, <mediums, <capitals 

    public string $damageType = "Standard"; 
    public string $weaponClass = "Electromagnetic";
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    

        public function setSystemDataWindow(int|float|null $turn): void{
	    $this->guns = 2+$this->getBoostLevel($turn);
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Intercept / Dropout";
            $this->data["Special"] .= "<br>Can be boosted to increase number of shots.";
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0;      }


        protected function getBoostLevel(int|float|null $turn): int|float{
            $boostLevel = 0;
            foreach ($this->power as $i){
                    if ($i->turn != $turn)
                            continue;

                    if ($i->type == 2){
                            $boostLevel += $i->amount;
                    }
            }
            return $boostLevel;
        }
	    
	protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{
		/*causes fighter hit to drop out*/
		$crit = null;
		
		if (!$system->advancedArmor){
//		}elseif (!$system->hardAdvancedArmor){//hardened advanced armor prevents effect - GTS
			if ($system instanceof Fighter && !($ship->superheavy)){
				if (!WeaponEM::resistsDropout($ship, $fireOrder)){ //EM hardening: a d6 of 1-2 resists the dropout (tabletop)
					$crit = new DisengagedFighter(-1, $ship->id, $system->id, "DisengagedFighter", $gamedata->turn);
					$crit->updated = true;
					$crit->inEffect = true;
					$system->criticals[] =  $crit;
					$fireOrder->pubnotes .= " DROPOUT! ";
				}
			}
		}
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);		
	}		

    } //endof class EMWaveDisruptor


    class Interdictor extends Weapon{
        public ?string $name = "Interdictor";
        public int|string|null $displayName = "Interdictor";
		public ?string $iconPath = "Interdictor.png";

        public bool $freeintercept = true; //can intercept fire directed at different unit
        public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal

        public int|float|null $loadingtime = 1;
        public int $priority = 1; //will never fire anyway except defensively, purely a defensive system
		public bool $autoFireOnly = true; //this weapon cannot be fired by player

        public int|float $rangePenalty = 2; //irrelevant
        public array $fireControl = array(null, null, null); // fighters, <mediums, <capitals

		public int|string|null $firingMode = 'Intercept'; //firing mode - just a name essentially
		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Particle"; //not important really
        
        public int|float $intercept = 4;
		protected static $alreadyIntercepted = array(); //Only one Interdictor can intercept any shot, including ballistics.

     	protected array $possibleCriticals = array( //different than usual B5Wars weapon
            16=>"ForcedOfflineOneTurn"
		);

		public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "May intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 5 hexes.";
            $this->data["Special"] .= "<br>Only one interdictor can be applied to any incoming shot, including ballistics.";
        }
                
        function __construct(int $armour, int $maxhealth, int $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
//			InterdictorHandler::addInterdictor($this);//so all Interdictors are accessible together, and firing orders can be uniformly created
        }

		public function canFreeInterceptShot(?TacGamedata $gamedata, ?FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
			//target must be within 5 hexes
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 5) return false;
            if ($target instanceof Terrain) return false;			
			
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
		}

	    /*return 0 if given fire order was already intercepted by this weapon - this should prevent such assignment*/

	public function getInterceptionMod(?TacGamedata $gamedata, ?FireOrder $intercepted): int|float
	{
		$wasIntercepted = false;
		$interceptMod = 0;
		
		foreach(Interdictor::$alreadyIntercepted as $alreadyAssignedAgainst){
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
		Interdictor::$alreadyIntercepted[] = $interceptedWeapon;
	}	    
		
        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }

    }  // end of class Interdictor
	



/*fighter-mounted variant*/
    class FtrInterdictor extends Interdictor{
        public ?string $name = "FtrInterdictor";
        public int|string|null $displayName = "Light Interdictor";
		public ?string $iconPath = "Interdictor.png";

        public bool $freeintercept = true; //can intercept fire directed at different unit
        public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal

        public int|float|null $loadingtime = 1;
        public int $priority = 1; //will never fire anyway except defensively, purely a defensive system
		public bool $autoFireOnly = true; //this weapon cannot be fired by player

        public int|float $rangePenalty = 2; //irrelevant
        public array $fireControl = array(null, null, null); // fighters, <mediums, <capitals

		public int|string|null $firingMode = 'Intercept'; //firing mode - just a name essentially
		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Particle"; //not important really
        
        public int|float $intercept = 3;
        
		private array $flightIntercepted = array(); //To track when weapon intercept fighter direct fire and may be able to intercept more.

		function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "May intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 3 hexes.";
            $this->data["Special"] .= "<br>Only one interdictor can be applied to any incoming shot, including ballistics.";
            $this->data["Special"] .= "<br>When intercepting non-ballistic fire from an enemy fighter flight, all enemy fighters have their chance to hit reduced by 15.";
            $this->data["Special"] .= "<br>Note - Automated intercept routines will often prioritise ship or missile fire, so aim Interdictor carefully to make full use of it against enemy fighter fire.";            
        }

		public function canFreeInterceptShot(?TacGamedata $gamedata, ?FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
			//target must be within 3 hexes
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 3) return false;
            if ($target instanceof Terrain) return false;				
			
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
		}

	//return 0 if given fire order was already intercepted by this weapon - this should prevent such assignment
	public function getInterceptionMod(?TacGamedata $gamedata, ?FireOrder $intercepted): int|float
	{
		$wasIntercepted = false;	
		$interceptMod = 0;
		
		foreach(FtrInterdictor::$alreadyIntercepted as $alreadyAssignedAgainst){
			if ($alreadyAssignedAgainst->id == $intercepted->id){ //this fire order was already intercepted by this weapon, cannot do so again
				$wasIntercepted = true;
				break;//foreach
			}
		}
 
		$sameFlight = false;
		         		
		if (!empty($this->flightIntercepted)){ //Is the array populated i.e. at least the 2nd intercepting shot?  Will skip this part if not populated i.e. 1 intercepting shot.     		
			if (isset($this->flightIntercepted[$intercepted->shooterid])){  //Is it the same fighter flight?  		
			$sameFlight = true;	//Mark true if above conditions are met.		
			}				
		}

//If shot hasn't been intercepted by an Interdictor and it's the same flight as this weapon has intercepted (or the first shot it's intercepting from flight), go to usual routine.		
		if($sameFlight){
	        $interceptMod = parent::getInterceptionMod($gamedata, $intercepted);
	        return $interceptMod;
	    }else if(!$wasIntercepted){	    	
	        $interceptMod = parent::getInterceptionMod($gamedata, $intercepted);
	        return $interceptMod;	    	
	    }		
		//Otherwise, return the intialised value of 0 as Intercept value.		
		return $interceptMod;
	}//endof  getInterceptionMod

        
	//on weapon being ordered to intercept - note which shot (fireorder, actually) was intercepted!
	public function fireDefensively(?TacGamedata $gamedata, ?FireOrder $intercepted): void //Gamedata and a fireOrder passed.
	{
		parent::fireDefensively($gamedata, $intercepted);
		FtrInterdictor::$alreadyIntercepted[] = $intercepted;
		
        $shooter = $gamedata->getShipById($intercepted->shooterid);
		$target =  $gamedata->getShipById($intercepted->targetid);       					
		if ($shooter instanceof FighterFlight){ //We're only interested in fighters.
				if (empty($this->flightIntercepted) && $intercepted->type != 'ballistic'){ //Is the array empty?  If so let's fill it with the Fighter Flight fire order that was intercepted, but not if ballistic shot was intercepted.			. 		
					$this->flightIntercepted[] = $intercepted;//Note the specific flight that can be intercepted further.
			        $this->guns += 1; //Add an extra shot for anymore direct fire from this flight, 
				}else{
					foreach($this->flightIntercepted as $interceptedFlight){					
						if ($interceptedFlight->shooterid == $intercepted->shooterid){ //this fire order was already intercepted by this weapon, cannot do so again
				        	$this->guns += 1; //Add an extra shot for anymore direct fire from this flight.
							break;//foreach
						}	
					}	
				}
		}
	}	    

        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }

		
	}// endof FtrInterdictor


/*
	B5Wars-style Shield for fighters (doesn't matter whether it's Gravitic or EM, effect is the same)
	can't fly under fighter shield!
*/
class FtrShield extends Shield implements DefensiveSystem{
    public ?string $name = "FtrShield";
    public int|string|null $displayName = "Shield";
    public ?string $iconPath = "shield.png";
    public int|bool $boostable = false;
    public int|array $baseOutput = 0; //base output, before boost
		
 	protected array $possibleCriticals = array( //irrelevant for fighter system
            16=>"OutputReduced1"
	);
	
    function __construct(int $shieldFactor, int $startArc, int $endArc){
        // shieldfactor is handled as output.
        parent::__construct(0, 1, 0, $shieldFactor, $startArc, $endArc);
		$this->baseOutput = $shieldFactor;
    }
	
    public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
        	parent::onConstructed($ship, $turn, $phase);
		$this->tohitPenalty = $this->getOutput();
		$this->damagePenalty = $this->getOutput();
    }
	
    private function checkIsFighterUnderShield(BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon): bool{ //no flying under fighter shield
        return false;
    }
	
    public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{ 
            return $this->output;
    }
	
    public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
	    return $this->output;
    }
	
    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		$this->data["Basic Strength"] = $this->output;      
		if (!array_key_exists ( "Special" , $this->data )) {
			$this->data["Special"] = "";
		}else{
			$this->data["Special"] .= "<br>";
		}
		$this->data["Special"] .= "Cannot fly under fighter shield.";
    }

} //endof class  FtrShield


/*
	Grav Shield variant that can be dropped during Initial Orders to gain +2 thrust.
	While "open" (active == true) the shield is switched off, so its defensive -1 to-hit / -1 damage
	benefit is lost - which is mechanically equivalent to the rulebook's -1 armour / +5% defence profile.
	The +2 thrust is applied client-side (see FtrGravShield in defensive.js).
	Toggle persistence mirrors FtrPetals.
*/
class FtrGravShield extends FtrShield{
    public ?string $name = "FtrGravShield";
    public int|string|null $displayName = "Grav Shield";
    protected bool $active = false; //true = shield DROPPED/open (traded for thrust)
    protected bool $initializeOnLoad = true; //run initializationUpdate() on page load so tooltips/thrust update immediately

    public function isActive(): bool{
        return $this->active;
    }

    //while open, the shield provides no defensive benefit
    public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
        return $this->active ? 0 : $this->output;
    }

    public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
        return $this->active ? 0 : $this->output;
    }

    public function doIndividualNotesTransfer(): void{
        //data received in variable individualNotesTransfer
        if(is_array($this->individualNotesTransfer)){
            foreach($this->individualNotesTransfer as $shieldChange){
                if($shieldChange == 1){
                    $this->active = true;
                }else{
                    $this->active = false;
                }
            }
        }
        $this->individualNotesTransfer = array(); //empty, just in case
    }

    public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void{ //dbManager is necessary for Initial phase only
        $this->doIndividualNotesTransfer();
        $ship = $this->getUnit();

        switch($gameData->phase){
            case 1:
                if ($this->active) {
                    $notekey = 'Open';
                    $noteHuman = 'Grav shield dropped';
                    $noteValue = 1;
                    $this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$noteValue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue
                }
            break;
        }
    }

    public function onIndividualNotesLoaded(TacGamedata $gamedata): void{
        //Any note for the current turn means the shield was dropped this turn.
        foreach ($this->individualNotes as $currNote){
            if($currNote->turn == $gamedata->turn){
                $this->active = true;
            }
        }
        //and immediately delete notes themselves, they're no longer needed (memory only)
        $this->individualNotes = array();
    }

    public function setSystemDataWindow(int|float|null $turn): void{
        parent::setSystemDataWindow($turn);
        $this->data["Special"] .= "<br>May be toggled off during Initial Orders to gain +2 Thrust; whilst off the shield provides no defensive benefit.";
    }

    public function stripForJson(): stdClass{
        $strippedSystem = parent::stripForJson();
        $strippedSystem->active = $this->active;
        $strippedSystem->initializeOnLoad = $this->initializeOnLoad;
        return $strippedSystem;
    }

} //endof class  FtrGravShield

class HeavyInterceptorBattery extends InterceptorMkI{
        public ?string $name = "HeavyInterceptorBattery";
        public int|string|null $displayName = "Heavy Interceptor Battery";
        public ?string $iconPath = "HeavyInterceptor.png";        
        public int $priority = 6; //that's heavy weapon damage output!
        
        public $output = 4;
        public int|float $intercept = 4;
        public array $fireControl = array(null, null, null); 

	    public function beforeFiringOrderResolution(TacGamedata $gamedata): void{		
		    parent::beforeFiringOrderResolution($gamedata);
	        if($this->getBoostLevel($gamedata->turn) > 0){
	            $this->intercept = 0; //If weapon is boosted for Offensive Mode, cannot intercept!      	
            	$this->fireControl = array(10, null, null);
	        }        
		} //endof function beforeFiringOrderResolution
                                 
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            if($this->getBoostLevel($turn) > 0){ //Boosted i.e. switched to Offeensive Mode this turn.
            	$this->fireControl = array(10, null, null); //To allow Offensive firing.       	
	            $this->intercept = 0; //If weapon is boosted for Offensive Mode, cannot intercept!            
            }                         
            $this->data["Special"] = "Energy Web: -20 to hit on arc with active Interceptor.";
            $this->data["Special"] .= "<br>Can be fired offensively at fighters and mines (-20% to hit) by boosting this system in Initial Orders Phase (at zero cost).";
            $this->data["Special"] .= "<br>However, when boosted system loses its Intercept Rating (E-Web is unaffected).";  
		 }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 26 ;      }
   
}  //end of class HeavyInterceptorBattery


//Adding Thirdspace as unique systems to use different icon and allow modifictions from the Trek systems
class ThirdspaceShield extends Shield implements DefensiveSystem { //defensive values of zero, but still formally there to display arcs!
	    public ?string $name = "ThirdspaceShield";
	    public int|string|null $displayName = "Shield Projection";
	    public bool $primary = true;
		public bool $isPrimaryTargetable = false; //shouldn't be targetable at all, in fact!
		public bool $isTargetable = false; //cannot be targeted ever!
	    public ?string $iconPath = "ThirdspaceShieldF.png"; //overridden anyway - to indicate proper direction
	    
		protected array $possibleCriticals = array(); //no criticals possible
		
		//Shield Projections cannot be repaired at all!
		public int|float $repairPriority = 0;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired
		
		protected bool $doCountForCombatValue = false;//To ignore projection for combat value calculations
		public int|float $baseRating = 0; //effective rating; lowered by phasing crits in onConstructed()
		public int|float $blueprintRating = 0; //original rating from the blueprint, before any phasing reduction
		public $changeThisTurn = 0;	//When shields moved around, change it tracked here to be made into Damage Entry.
		public int|float $currentHealth = 0; //Value for front-end when moving shield power around.
		public int|string $side = '';//Required for prioritising a shield using Generator Presets.
		protected bool $survivesStructureDestruction = true;

	    function __construct(int $armor, int $startHealth, int $rating, int $startArc, int $endArc, string $side = 'F'){ //parameters: $armor, $startHealth, $Rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$this->iconPath = 'ThirdspaceShield' . $side . '.png';
			parent::__construct($armor, $startHealth, 0, $rating, $startArc, $endArc);
			$this->blueprintRating = $rating; //pristine; phasing reduction derived from crits
			$this->baseRating = $rating;
			$this->side = $side;
		}

		//Total base-rating reduction from Phased Gravitic Torpedo phasing: the SUM of the
		//DamageReductionReduced params (one crit per torpedo, amount in param), not the crit count.
		//Thirdspace shields have NO EM-reinforcement layer (getDefensiveDamageMod is always 0), so this
		//crit only reduces the base absorption pool.
		private function getRatingReduction(int|float|null $turn = null): int{
			if ($turn === null) $turn = TacGamedata::$currentTurn;
			return $this->sumCriticalParam("DamageReductionReduced", $turn);
		}

		//Effective base rating after phasing. Derived from the pristine blueprintRating so it never
		//double-counts. The ThirdspaceShieldGenerator regens each shield only UP TO $shield->baseRating,
		//so lowering baseRating here caps future regeneration at the reduced rating (excess in the pool
		//is not dissipated - it drains as the shield absorbs damage).
		public function getEffectiveBaseRating(int|float|null $turn = null): int|float{
			return max(0, $this->blueprintRating - $this->getRatingReduction($turn));
		}

        public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
            parent::onConstructed($ship, $turn, $phase);
			//Apply the phasing reduction to the effective rating ONLY (not maxhealth - the permanent turn-1
			//SetShield! entry is pinned to the original maxhealth; see the ThoughtShield note). Idempotent.
			$this->baseRating = $this->getEffectiveBaseRating($turn);
        }

	    public function setCritical(?Critical $critical, int|float|null $turn = 0): void{
			//Shield projection ignores normal criticals, BUT must keep the permanent phasing-reduction crit
			//(Phased Gravitic Torpedo) - otherwise getCriticalsForShips would silently drop it on load and
			//the reduction would not persist across turns.
			if ($critical->phpclass == 'DamageReductionReduced'){
				$this->criticals[] = $critical;
			}
	    }

	    public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{ //no defensive hit chance change
	            return 0;
	    }
		public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{ //no shield-like damage reduction
			return 0;
		}
	    private function checkIsFighterUnderShield(BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon): bool{ //no flying under shield
	        return false;
	    }
		

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);  
			$this->data["Special"] = "Absorbs damage from incoming shots in its arc, up to its capacity, before the ship is damaged.";
			$this->data["Special"] .= "<br>Cannot be flown under, and does not reduce enemy damage or hit chance.";
			$this->data["Special"] .= "<br>The Shield Generator regenerates shields to their Base Rating at end of turn; excess goes to another shield where possible.";
	        $this->data["Special"] .= "<br>+3 Armor against fighter attacks.";
			$this->data["Special"] .= "<br>Cannot be destroyed.";
 			$this->data["Base Rating"] = $this->baseRating; 									
			$this->currentHealth = $this->getRemainingCapacity();//override on-icon display default
			$this->outputDisplay = $this->currentHealth;//override on-icon display default					
		}	


		public function getRemainingCapacity(): int|float{
			return $this->getRemainingHealth();
		}
		
		public function getUsedCapacity(): int|float{
			return $this->getTotalDamage();
		}

		public function setShields(BaseShip $ship,int|float|null $turn, ?int $phase, int|float $value): void{
			$damageEntry = new DamageEntry(-1, $ship->id, -1, $turn, $this->id, $value, 0, 0, -1, false, false, "SetShield!", "ThirdspaceShield");
			if($phase == 4) $damageEntry->updated = true; //Don't duplicate a damage save in PreFiring phase.
			$this->damage[] = $damageEntry;
		}

		//DORMANT - see checkArmourDeduction(). Kept as a property so the intent stays visible and
		//the behaviour can be switched on deliberately rather than by accident.
		private bool $rakeArmourDedupe = false;

		private function checkArmourDeduction(?TacGamedata $gamedata, FireOrder $fireOrder): bool{
			$deductArmour = true;

			//This "armour applies to the first rake only" dedupe has NEVER actually fired: it matches
			//damage entries by fireorderid, and every shield entry carried a hardcoded -1 until
			//absorbDamage started stamping the real id (so the combat log could report absorption).
			//Enabling it now would change live combat maths, and it would over-apply: a fire order
			//with several shots shares ONE id, so shots 2..n of that order would skip armour too.
			//Flip $rakeArmourDedupe to true only as a deliberate rules change (and fix the per-shot
			//case first).
			if(!$this->rakeArmourDedupe) return $deductArmour;

			foreach($this->damage as $damage){
				if($damage->turn != $gamedata->turn) continue;//Only interested in this turn.
				if($damage->fireorderid == $fireOrder->id) {
					$deductArmour = false;	//Previous damage this turn has been found from this raking weapon.
					break;//No need to search futher.
				}		
			}					
			return 	$deductArmour;		
		}//endof checkArmourDeduction
		
		public function absorbDamage(?BaseShip $ship,?TacGamedata $gamedata,int|float|null $value, ?int $fireOrderid = -1, ?int $shooterid = null, ?int $weaponid = null): void{ //or dissipate, with negative value
			//$fireOrderid ties what the shield soaked to the shot that caused it. The combat log finds
			//a shot's damage by matching entries on fireorderid (weaponManager.getDamagesCausedBy), so
			//without it a fully absorbed shot read as "damaged for 0" and looked like nothing happened.
			//Regeneration/dissipation calls pass no id and stay unlinked (-1), so they are never
			//reported as damage from a shot.
			//$shooterid/$weaponid: an order the SERVER creates mid-resolution (terrain collisions, proximity
			//mines, auto-rams) has no id yet (-1). DBManager::submitDamages back-fills those from the row's
			//shooter + weapon, exactly as it does for the hit's own row (ShipSystem::assignDamageReturnOverkill
			//stamps both), so the absorbed amount lands on the same order as the damage it reduced.
			$damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $value, 0, 0, $fireOrderid, false, false, "Absorb/Regenerate!", "ThirdspaceShield", $shooterid, $weaponid);
			$damageEntry->updated = true;
			$this->damage[] = $damageEntry;
		}
			
		
		//decision whether this system can protect from damage - value used only for choosing strongest shield to balance load.
		public function doesProtectFromDamage(int|float|null $expectedDmg, ?ShipSystem $systemProtected = null, int|bool|null $damageWasDealt = false, int|float|null $inflictingShots = 1, bool $isUnderShield = false, ?BaseShip $shooter = null): int|float {	
			
			if($isUnderShield) return 0; //shield does not protect from internal damage

			$remainingCapacity = $this->getCapacityAgainstShooter($this->getRemainingCapacity(), $shooter); //Walkers of Sigma-957: a fleet that has scanned this race cannot be stopped by this pool's last N points
			$protectionValue = 0;
			if($remainingCapacity>0){
				$protectionValue = ($remainingCapacity / $inflictingShots) + $this->armour; //distribute capacity over shots
			}
			return $protectionValue;
		}
		//actual protection
		public function doProtect(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon, ?ShipSystem $systemProtected, int|float|null $effectiveDamage,int|float $effectiveArmor): array{ //hook for actual effect of protection - return modified values of damage and armor that should be used in further calculations
			$returnValues=array('dmg'=>$effectiveDamage, 'armor'=>$effectiveArmor);
			$damageToAbsorb=$effectiveDamage; //shield works BEFORE armor
			$damageAbsorbed=0;
			
			if($damageToAbsorb<=0) return $returnValues; //nothing to absorb
			
			$remainingCapacity = $this->getCapacityAgainstShooter($this->getRemainingCapacity(), $shooter); //Walkers of Sigma-957: a fleet that has scanned this race cannot be stopped by this pool's last N points
			$absorbedDamage = 0;
			
			if($remainingCapacity>0) { //else projection does not protect
				$absorbedForFree = 0;
				
				//first, armor takes part
				$armour = $this->armour;	
				if($shooter instanceof FighterFlight) $armour = $armour + 3; //Increase armour against fighters only.			
				$deductArmour = true;//Do we want to deduct armour?

				if($weapon instanceof Raking) $deductArmour = $this->checkArmourDeduction($gamedata, $fireOrder);//Check armour assumption on Raking weapons.
				if(!$deductArmour) $armour = 0; //If returns false, Armour already taken into account for raking weapon.
	
				//Then check that damage is actually greater than Armour.		
				$absorbedForFree = min($armour, $damageToAbsorb);//So either armour value, or if damage remaining is less than armour then it's that.
				$damageToAbsorb += -$absorbedForFree;//Reduce amount to absorb by Armour or reduce to 0 if less than Armour.
				
				//next, actual absorbtion
				$absorbedDamage = min($remainingCapacity, $damageToAbsorb ); //no more than remaining capacity; no more than damage incoming
				$damageToAbsorb += -$absorbedDamage;//Deduct the amount of shield absorption from initial damage.
				
				if($absorbedDamage>0){ //Damage was absorbed, update Shield!
					$this->absorbDamage($target,$gamedata,$absorbedDamage, $fireOrder->id, ($shooter ? $shooter->id : null), ($weapon ? $weapon->id : null));
				}
				$returnValues['dmg'] = $damageToAbsorb;
				$returnValues['armor'] = min($damageToAbsorb, $returnValues['armor']);
			}

			return $returnValues;
		} //endof function doProtect

	// this method generates additional non-standard information in the form of individual system notes, in this case: - Initial phase: check setting changes made by user, convert to notes.
	public function doIndividualNotesTransfer(): void{
	//data received in variable individualNotesTransfer, positive if Shield decreased, negative if Shield increased.
	    if (is_array($this->individualNotesTransfer) && isset($this->individualNotesTransfer[0])) { // Check if it's an array and the key exists
	        $shieldChange = $this->individualNotesTransfer[0];
	        $this->changeThisTurn = $shieldChange;
	    }	    
	    // Clear the individualNotesTransfer array
	    $this->individualNotesTransfer = array();
	}
	
		
    public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void{ //dbManager is necessary for Initial phase only
		$ship = $this->getUnit();
		switch($gameData->phase){
					
				case 1: //Initial phase
					//data returned as a number to create a new damage entry.
					if($ship->userid == $gameData->forPlayer){ //only own ships, otherwise bad things may happen!
						//load existing data first - at this point ship is rudimentary, without data from database!
						$listNotes = $dbManager->getIndividualNotesForShip($gameData, $gameData->turn, $ship->id);	
						foreach ($listNotes as $currNote){
							if($currNote->systemid==$this->id){//note is intended for this system!
								$this->addIndividualNote($currNote);	 								
							}
						}
						$this->onIndividualNotesLoaded($gameData);		

						$changeValue = $this->changeThisTurn;//Extract change value for shield this turn.																
												
						$notekey = 'change';
						$noteHuman = 'Shield value has been changed';
						$notevalue = $changeValue;
						$this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$notevalue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue         
					}			
										
			break;				
		}
	} //endof function generateIndividualNotes
	

	public function onIndividualNotesLoaded(TacGamedata $gamedata): void
	{
		$ship = $this->getUnit();
		$damageValue = 0;

		if($gamedata->turn == 1){//Shields will spawn at max possible capacity, reduce this to give starting amount on Turn 1.

			$startRating = $this->baseRating;
			$currentRating = $this->getRemainingHealth();
			
			//Find and account for any Enhancements
			foreach ($ship->enhancementOptions as $enhancement) {
			    $enhID = $enhancement[0];
				$enhCount = $enhancement[2];		        
				if($enhCount > 0) {		            
			        if ($enhID == 'IMPR_THSD'){
			        	$startRating += $enhCount;						        	
			        	if($ship->shipSizeClass == 3){
			        		$currentRating += $enhCount * 3;
						}else{
			        		$currentRating += $enhCount;							
						}				        	     	
					}
				}	
			}			
			
			$adjustment = $currentRating - $startRating;
					    	
			$this->setShields($ship, $gamedata->turn, $gamedata->phase, $adjustment);
		}

		
		//Now make any changes as a result of rearrangements by player.					
	    foreach ($this->individualNotes as $currNote) {
	  		if($currNote->turn == $gamedata->turn) {  				    	
	        $damageValue = $currNote->notevalue; //Positive if decreased, negative if increased.
			}
		}				
		//actual change(damage) entry
		if($damageValue != 0){
			$damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $damageValue, 0, 0, -1, false, false, 'shieldChange', 'shieldChange');
			if($gamedata->phase == 4) $damageEntry->updated = true; //Don't duplicate a damage save in PreFiring phase.
			$this->damage[] = $damageEntry;	
		}	
        //and immediately delete notes themselves, they're no longer needed (this will not touch the database, just memory!)
        $this->individualNotes = array();
	 		  
	}//endof onIndividualNotesLoaded

	public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void
    { 
		parent::criticalPhaseEffects($ship, $gamedata);//Call parent to apply effects like Limpet Bore.	    
		
		if($this->survivesStructureDestruction){ //Should always be true
			foreach ($this->damage as $damage ) if(($damage->turn == $gamedata->turn) && ($damage->destroyed)){ 
					$damage->destroyed = false;
			}
		}
    } //endof function criticalPhaseEffects	

		
	public function stripForJson(): stdClass {
	    $strippedSystem = parent::stripForJson();
		$strippedSystem->currentHealth = $this->currentHealth;
		$strippedSystem->outputDisplay = $this->outputDisplay;
		$strippedSystem->side = $this->side;
					
	    return $strippedSystem;
	} 
	
}//endof class ThirdspaceShield


class ThoughtShield extends Shield implements DefensiveSystem {
	    public ?string $name = "ThoughtShield";
	    public int|string|null $displayName = "Shield Projection";
	    public bool $primary = true;
		public bool $isPrimaryTargetable = false; //shouldn't be targetable at all, in fact!
		public bool $isTargetable = false; //cannot be targeted ever!
	    public ?string $iconPath = "ThirdspaceShieldF.png"; //overridden anyway - to indicate proper direction
	    
		protected array $possibleCriticals = array(); //no criticals possible
		
		//Shield Projections cannot be repaired at all!
		public int|float $repairPriority = 0;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired
		
		protected bool $doCountForCombatValue = false;//To ignore projection for combat value calculations
		
		public $changeThisTurn = 0;	//When shields moved around, change it tracked here to be made into Damage Entry.	
		public int|float $currentHealth = 0; //Value for front-end when moving shield power around.
		public int|string $side = '';//Required for prioritising a shield using Generator Presets.
		public int|float $baseRating = 0; //Will be set when contructed.
		public $defenceMod = 0;	//To allow shield to be reinfored and act as an EM shield as well.
		protected bool $survivesStructureDestruction = true;	
	    
		public int|float $blueprintRating = 0;     //original rating from the blueprint, before any phasing reduction
		public int|float|null $blueprintMaxhealth = 0;  //original max capacity from the blueprint, before any phasing reduction

	    function __construct(int $armor, int $startHealth, int $rating, int $startArc, int $endArc, string $side = 'F'){ //parameters: $armor, $startHealth, $Rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$this->iconPath = 'ThirdspaceShield' . $side . '.png';
			parent::__construct($armor, $startHealth, 0, $rating, $startArc, $endArc);
			//rating not currently used.
			$this->side = $side;
			$this->blueprintRating = $rating;          //keep pristine values; phasing reduction is derived from crits
			$this->blueprintMaxhealth = $this->maxhealth;
			$this->baseRating = $rating;               //effective value; lowered by phasing crits in onConstructed()
		}

		//Total base-rating reduction from Phased Gravitic Torpedo phasing: the SUM of the
		//DamageReductionReduced params (one crit per torpedo, amount in param), not the crit count.
		//The SAME crit also reduces the EM-reinforcement layer in getDefensiveDamageMod - one crit type
		//drives both effects on a Thought Shield (keeps the Self Repair menu uncluttered).
		private function getRatingReduction(int|float|null $turn = null): int{
			if ($turn === null) $turn = TacGamedata::$currentTurn;
			return $this->sumCriticalParam("DamageReductionReduced", $turn);
		}

		//Effective base absorption/regen rating after phasing. Derived from the pristine blueprintRating
		//(NOT the possibly already-reduced baseRating) so it never double-counts and so criticalPhaseEffects
		//and onConstructed always agree. Same-turn hits count too (crit turn <= current), so this turn's
		//regen already reflects a torpedo that hit this turn.
		public function getEffectiveBaseRating(int|float|null $turn = null): int|float{
			return max(0, $this->blueprintRating - $this->getRatingReduction($turn));
		}

        public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
            parent::onConstructed($ship, $turn, $phase);

			//Apply the phasing reduction to the effective absorption/regen rating ONLY. Idempotent:
			//recomputed from the pristine blueprintRating each load.
			//NB do NOT also shrink maxhealth: the permanent turn-1 SetShield! damage entry is pinned to
			//the ORIGINAL maxhealth (spawn-at-max minus rating), so lowering maxhealth here double-counts
			//and the pool would read blueprintRating - 2*param instead of - param (the 22-instead-of-24 bug,
			//game 4223). Reducing baseRating alone lands the operating pool at blueprintRating - param via
			//the regen in criticalPhaseEffects. (Trade-off: the boost ceiling stays at the original max.)
			$redMod = $this->getRatingReduction($turn);
			$this->baseRating = max(0, $this->blueprintRating - $redMod);
        }

	    public function setCritical(?Critical $critical, int|float|null $turn = 0): void{
			//Shield projection ignores normal criticals, BUT must keep the permanent phasing-reduction
			//crit (Phased Gravitic Torpedo) - otherwise getCriticalsForShips would silently drop it on
			//load and the reduction would not persist across turns. This single DamageReductionReduced
			//crit drives BOTH the base pool (onConstructed/getRatingReduction) and the EM-reinforcement
			//layer (getDefensiveDamageMod).
			if ($critical->phpclass == 'DamageReductionReduced'){
				$this->criticals[] = $critical;
			}
	    }

		//ThoughtShield CAN be reinforced to act as a EM Shield as well, so we need to add some checks and not just return 0.
	    public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{ //no defensive hit chance change
	        if ($this->checkIsFighterUnderShield($target, $shooter, $weapon)) return 0;
 
	        return $this->defenceMod;
	    }
		public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{ //normally 0; non-zero only while reinforced (EM-Shield layer)
	        if ($this->checkIsFighterUnderShield($target, $shooter, $weapon)) return 0;

			//The SAME DamageReductionReduced crits that reduce the base pool also reduce the EM-Shield
			//reinforcement (defenceMod) here, exactly like a real EMShield. SUM the params, don't count.
			$redMod = $this->sumCriticalParam("DamageReductionReduced", $turn);

	        return max(0, $this->defenceMod - $redMod);
		}
	    private function checkIsFighterUnderShield(BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon): bool{ //no flying under shield
			if(!($shooter instanceof FighterFlight)) return false; //only fighters may fly under shield!
			if($weapon && $weapon->ballistic) return false; //fighter missiles may NOT fly under shield
		        $dis = mathlib::getDistanceOfShipInHex($target, $shooter);
		        if ( $dis == 0 ){ //If shooter are fighers and range is 0, they are under the shield
		            return true;
		        }
		        return false;
		}
	   		

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);  
			$this->data["Special"] = "Defensive system which absorbs damage from incoming shots within its arc.";
			$this->data["Special"] .= "<br>Can absorb up to its maximum capacity before allowing damage to ship.";		
			$this->data["Special"] .= "<br>Shield system's structure represents damage capacity, if it is reduced to zero system will cease to function.";
			$this->data["Special"] .= "<br>Cannot be flown under, and does not reduce the damage dealt or hit chance of enemy weapons.";
			$this->data["Special"] .= "<br>Cannot be destroyed.";			
			$this->currentHealth = $this->getRemainingCapacity();//override on-icon display default
			$this->outputDisplay = $this->currentHealth;//override on-icon display default					
		}	


		public function getRemainingCapacity(): int|float{
			return $this->getRemainingHealth();
		}
		
		public function getUsedCapacity(): int|float{
			return $this->getTotalDamage();
		}

		public function applyContraction(?BaseShip $ship, TacGamedata $gamedata, $value): void{
			//Check if Contraction has already been applied this turn
			foreach($this->damage as $damage){
				if($damage->turn != $gamedata->turn) continue;
				if($damage->damageclass == "Contraction") return; //Already applied
			}

			//If not, apply it
			$damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $value, 0, 0, -1, false, false, "Contraction", "Contraction");
			if($gamedata->phase == 4) $damageEntry->updated = true; //Don't duplicate a damage save in PreFiring phase.
			$this->damage[] = $damageEntry;
		}

		public function setShields(BaseShip $ship,int|float|null $turn, ?int $phase, int|float $adjustment): void{//On Turn 1, reduce shields to their correct starting amount.
			//For Mind's Eye, need to adjust on Turn 1 if Contraction is used to change shields.
			$mindriderEngine = $ship->getSystemByName("MindriderEngine");			    
			if($mindriderEngine) $adjustment -= $mindriderEngine->contraction;		

			$damageEntry = new DamageEntry(-1, $ship->id, -1, $turn, $this->id, $adjustment, 0, 0, -1, false, false, "SetShield!", "ThoughtShield");
			if($phase == 4) $damageEntry->updated = true; //Don't duplicate a damage save in PreFiring phase.
			$this->damage[] = $damageEntry;
		}
		
		public function absorbDamage(?BaseShip $ship,?TacGamedata $gamedata,int|float|null $value, ?int $fireOrderid = -1, ?int $shooterid = null, ?int $weaponid = null): void{ //or dissipate, with negative value
			//$fireOrderid ties what the shield soaked to the shot that caused it, and $shooterid/$weaponid
			//let submitDamages link it when that order has no id yet - see the identical note on
			//ThirdspaceShield::absorbDamage. Regeneration calls pass none of them and stay unlinked (-1).
			$damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $value, 0, 0, $fireOrderid, false, false, "Absorb/Regenerate!", "ThoughtShield", $shooterid, $weaponid);
			//Don't duplicate a damage save in PreFiring phase - but a SHOT's absorption is always saved. The
			//guard dates from when MindriderEngine replayed Contraction through this method at LOAD time (it
			//uses applyContraction now); left on shots it threw away everything the shield soaked in
			//Pre-Firing (rams, collisions), so it faced the Fire Phase at full strength again.
			if($gamedata->phase == 4 || $shooterid !== null) $damageEntry->updated = true;
			$this->damage[] = $damageEntry;
		}
		

		//DORMANT - see checkShieldDeduction().
		private bool $rakeShieldDedupe = false;

		private function checkShieldDeduction(?TacGamedata $gamedata, FireOrder $fireOrder): bool{
			$deductShieldRating = true;
			//how to check it's this turn?  Check damage entries for this turn instead, with Shooter and Weapon ids?

			//This "reinforcement charged on the first rake only" dedupe has NEVER actually fired: it
			//matches damage entries by fireorderid, and every shield entry carried a hardcoded -1
			//until absorbDamage started stamping the real id (so the combat log could report
			//absorption). Enabling it now would change live combat maths for reinforced shields
			//(defenceMod > 0), and it would over-apply: a fire order with several shots shares ONE
			//id, so shots 2..n of that order would also skip the charge. Flip $rakeShieldDedupe to
			//true only as a deliberate rules change (and fix the per-shot case first).
			if(!$this->rakeShieldDedupe) return $deductShieldRating;

			foreach($this->damage as $damage){
				if($damage->turn != $gamedata->turn) continue;//Only interested in this turn.
				if($damage->fireorderid == $fireOrder->id) {
					$deductShieldRating = false;	//Previous damage this turn has been found from this raking weapon.
					break;
				}
			}
					
			return 	$deductShieldRating;		
		}//endof checkShieldDeduction		
		
		//decision whether this system can protect from damage - value used only for choosing strongest shield to balance load.
		public function doesProtectFromDamage(int|float|null $expectedDmg, ?ShipSystem $systemProtected = null, int|bool|null $damageWasDealt = false, int|float|null $inflictingShots = 1, bool $isUnderShield = false, ?BaseShip $shooter = null): int|float {
			
			if($isUnderShield) return 0; //shield does not protect from internal damage

			$remainingCapacity = $this->getCapacityAgainstShooter($this->getRemainingCapacity(), $shooter); //Walkers of Sigma-957: a fleet that has scanned this race cannot be stopped by this pool's last N points
			$protectionValue = 0;
			if($remainingCapacity>0){
				$protectionValue = $remainingCapacity;
				
				//If there are multiple shots, we need to return the AVERAGE protection over the shots - accounting for the fact that the shield may be depleted by the first shot.
				if($inflictingShots > 1){
					$totalProtection = min($remainingCapacity, $expectedDmg * $inflictingShots);
					$protectionValue = $totalProtection / $inflictingShots;
				}
			}
			return $protectionValue;
		}


		//actual protection
		public function doProtect(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon, ?ShipSystem $systemProtected, int|float|null $effectiveDamage,int|float $effectiveArmor): array{ //hook for actual effect of protection - return modified values of damage and armor that should be used in further calculations
			$returnValues=array('dmg'=>$effectiveDamage, 'armor'=>$effectiveArmor);
			$damageToAbsorb=$effectiveDamage; //shield works BEFORE armor
			$damageAbsorbed=0;
			
			if($damageToAbsorb<=0) return $returnValues; //nothing to absorb
			
			$remainingCapacity = $this->getCapacityAgainstShooter($this->getRemainingCapacity(), $shooter); //Walkers of Sigma-957: a fleet that has scanned this race cannot be stopped by this pool's last N points
			$absorbedDamage = 0;
			
			if($remainingCapacity>0) { //else projection does not protect

				$armour = $this->armour;				
				$AddShieldRating = true;//Do we want to deduct armour?
				if($weapon instanceof Raking) $AddShieldRating = $this->checkShieldDeduction($gamedata, $fireOrder);//Check armour assumption on Raking weapons.
				if($AddShieldRating) $damageToAbsorb += $this->defenceMod; //Usually 0, but if not (due to reinforcement) add Shield Rating to damage in 1st rake.

				//next, actual absorbtion				
				$absorbedDamage = min($remainingCapacity, $damageToAbsorb ); //no more than remaining capacity; no more than damage incoming
				$damageToAbsorb += -$absorbedDamage;//Reduce amount to absorb by Armour or reduce to 0 if less than Armour.
					
				if($absorbedDamage>0){ //Damage was absorbed, update Shield!
					$this->absorbDamage($target,$gamedata,$absorbedDamage, $fireOrder->id, ($shooter ? $shooter->id : null), ($weapon ? $weapon->id : null));
				}
				$returnValues['dmg'] = $damageToAbsorb;
				$returnValues['armor'] = min($damageToAbsorb, $returnValues['armor']);
			}
			
			return $returnValues;
		} //endof function doProtect


		//effects that happen in Critical phase (after criticals are rolled) - replenishment from active Generator 
		public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
			
			parent::criticalPhaseEffects($ship, $gamedata);//Call parent to apply effects like Limpet Bore.
	
			//if($this->isDestroyed()) return; //destroyed shield does not work...shouldn't happen.
			if($this->survivesStructureDestruction){ //Should always be true
				foreach ($this->damage as $damage ) if(($damage->turn == $gamedata->turn) && ($damage->destroyed)){ 
						$damage->destroyed = false;
				}
			}			

				//Use the phasing-adjusted rating so a Phased Gravitic Torpedo that hit THIS turn already
				//lowers the regen target now (its crits are on this system by the fire phase). $this->baseRating
				//still holds the pre-torpedo value this turn (set at load), so recompute from the crits.
				$baseRegen = $this->getEffectiveBaseRating($gamedata->turn);
				$generator = $ship->getSystemByName("ThoughtShieldGenerator");
				if($generator){//Fighters don't have Generators, and can't offline anyway!	
          	 		if($generator->isOfflineOnTurn($gamedata->turn)) return; //Generator is offline, can't restore shields.
          	 	}
					
				if(!$ship instanceof FighterFlight){//Fighters don't have CnC!	
					$cnc = $ship->getSystemByName("CnC");
					$secondaryCnC = $ship->getSystemByName("SecondaryCnC");					
					if($secondaryCnC->isDestroyed()) $baseRegen = round($baseRegen/2);
					if($cnc->isDestroyed()) $baseRegen = 0;				
				}
					
		    	$currentRating = $this->getRemainingHealth();
		    	
		    	$toReplenish = 0;
				$toReplenish = $currentRating - $baseRegen; //Create a plus or minus figure to restore shield to start strength.
				
				if($generator){//Fighters don't have Generators!
					if($generator->isDestroyed()) $toReplenish = $currentRating; //Generator was destroyed, reduce shields to zero.
				}
																									
				if($toReplenish != 0){ //something changes!
					$this->absorbDamage($ship,$gamedata,$toReplenish);
				}				


		} //endof function criticalPhaseEffects

	// this method generates additional non-standard information in the form of individual system notes, in this case: - Initial phase: check setting changes made by user, convert to notes.	
	public function doIndividualNotesTransfer(): void{
	//data received in variable individualNotesTransfer, positive if Shield decreased, negative if Shield increased.
	    if (is_array($this->individualNotesTransfer) && isset($this->individualNotesTransfer[0])) { // Check if it's an array and the key exists
	        $shieldChange = $this->individualNotesTransfer[0];
	        $this->changeThisTurn = $shieldChange;
	    }	    
	    // Clear the individualNotesTransfer array
	    $this->individualNotesTransfer = array();
	}
	
		
    public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void{ //dbManager is necessary for Initial phase only
		$ship = $this->getUnit();
		switch($gameData->phase){
					
				case 1: //Initial phase
					//data returned as a number to create a new damage entry.
					if($ship->userid == $gameData->forPlayer){ //only own ships, otherwise bad things may happen!
						//load existing data first - at this point ship is rudimentary, without data from database!
						$listNotes = $dbManager->getIndividualNotesForShip($gameData, $gameData->turn, $ship->id);	
						foreach ($listNotes as $currNote){
							if($currNote->systemid==$this->id){//note is intended for this system!
								$this->addIndividualNote($currNote);	 								
							}
						}
						$this->onIndividualNotesLoaded($gameData);		

						$changeValue = $this->changeThisTurn;//Extract change value for shield this turn.																
												
						$notekey = 'change';
						$noteHuman = 'Shield value has been changed';
						$notevalue = $changeValue;
						$this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$notevalue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue         
					}			
										
			break;				
		}
	} //endof function generateIndividualNotes
	

	public function onIndividualNotesLoaded(TacGamedata $gamedata): void
	{
		$ship = $this->getUnit();
		$damageValue = 0;

		if($gamedata->turn == 1){//Shields will spawn at max possible capacity, reduce this to give starting amount on Turn 1.

			$startRating = $this->baseRating;
			$currentRating = $this->getRemainingHealth();

			//Find and account for any Enhancements
			foreach ($ship->enhancementOptions as $enhancement) {
			    $enhID = $enhancement[0];
				$enhCount = $enhancement[2];		        
				if($enhCount > 0) {		            
			        if ($enhID == 'IMPR_TS'){
			        	$startRating += $enhCount;						        	
			        	$currentRating += $enhCount * 2;			        	     	
					}
				}	
			}
			
			//Adjust the adjustment
			$adjustment = $currentRating - $startRating;

			if(!$ship instanceof FighterFlight){//Fighters don't have Generators, and can't offline anyway!	
				$generator = $ship->getSystemByName("ThoughtShieldGenerator");				
		        if($generator->isOfflineOnTurn($gamedata->turn)) {
		            $adjustment = $currentRating;//In the bizarre situation where player deactivates Generator on Turn 1...	
				}			
			}
			//Actually adjust shields		    	
			$this->setShields($ship, $gamedata->turn, $gamedata->phase, $adjustment);
		}
		
		//Now make any manual readjustments the player has made to shield strengths					
	    foreach ($this->individualNotes as $currNote) {
	  		if($currNote->turn == $gamedata->turn) {  				    	
	        $damageValue = $currNote->notevalue; //Positive if decreased, negative if increased.
			}
		}	
				
		//actual change(damage) entry
		if($damageValue != 0){
		$damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $damageValue, 0, 0, -1, false, false, 'shieldChange', 'shieldChange');
		if($gamedata->phase == 4) $damageEntry->updated = true; //Don't duplicate a damage save in PreFiring phase.
		$this->damage[] = $damageEntry;	
		}	
        //and immediately delete notes themselves, they're no longer needed (this will not touch the database, just memory!)
        $this->individualNotes = array();
	 		  
	}//endof onIndividualNotesLoaded

		
	public function stripForJson(): stdClass {
	    $strippedSystem = parent::stripForJson();
		$strippedSystem->currentHealth = $this->currentHealth;
		$strippedSystem->outputDisplay = $this->outputDisplay;
		$strippedSystem->side = $this->side;
		$strippedSystem->defenceMod = $this->defenceMod;
		$strippedSystem->baseRating = $this->baseRating;							
	    return $strippedSystem;
	} 

	
}//endof class ThoughtShield


?>
