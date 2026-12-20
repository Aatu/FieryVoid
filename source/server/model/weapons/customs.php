<?php declare(strict_types=1);


class CustomERLightPBeam extends Particle{
        public ?string $name = "CustomERLightPBeam";
        public int|string|null $displayName = "Extended Range Light Particle Beam";
		public ?string $iconPath = "lightParticleBeamShip.png";
        public string $animation = "bolt";
        public array $animationColor = array(255, 250, 230);
        
        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;      
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals 


        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }

} //endof CustomERLightPBeam


class CustomLightMatterCannon extends Matter {
    /*Light Matter Cannon, as used on Ch'Lonas ships*/
        public ?string $name = "customLightMatterCannon";
        public int|string|null $displayName = "Light Matter Cannon";
	public ?string $iconPath = "customLightMatterCannon.png";
        public string $animation = "bolt";
        public array $animationColor = array(250, 250, 190);
        public int $priority = 6;

        public int|float|null $loadingtime = 2;
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-1, 3, 2); // fighters, <mediums, <capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 2;
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
} //customLightMatterCannon



class CustomLightMatterCannonF extends Matter {
    /*fighter version of Light Matter Cannon, as used on Ch'Lonas fighters*/
    /*NOT done as linked weapon!*/
    /*limited ammo*/
        public ?string $name = "customLightMatterCannonF";
        public int|string|null $displayName = "Light Matter Cannon";
	public ?string $iconPath = "customLightMatterCannon.png";
        public string $animation = "trail";
        public array $animationColor = array(250, 250, 190);
        public int $priority = 9; //Matter weapon
        
        public int|float|null $loadingtime = 3;
        public int $ammunition = 6; //limited ammo!
        public bool $exclusive = false; //this is not an exclusive weapon!
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 

        function __construct(int $startArc, int $endArc){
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
            $this->ammunition--;
            Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
        }        
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+4;   }
        public function setMinDamage(): int{   return  $this->minDamage = 5 ;      }
        public function setMaxDamage(): int{   return  $this->maxDamage = 14 ;      }
}//CustomLightMatterCannonF



class CustomHeavyMatterCannon extends Matter{
    /*Heavy Matter Cannon, as used on Ch'Lonas ships*/
        public ?string $name = "customHeavyMatterCannon";
        public int|string|null $displayName = "Heavy Matter Cannon";
		public ?string $iconPath = "customHeavyMatterCannon.png";   
        public string $animation = "bolt";
        public array $animationColor = array(250, 250, 190);
        public int $priority = 9;   

        public int|float|null $loadingtime = 3;
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-3, 3, 4); // fighters, <mediums, <capitals 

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

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 35 ;      }
} //CustomHeavyMatterCannon




class CustomMatterStream extends Matter {
    /*Matter Stream, as used on Ch'Lonas ships*/
        public ?string $name = "customMatterStream";
        public int|string|null $displayName = "Matter Stream";
	public ?string $iconPath = "customMatterStream.png";
        public string $animation = "laser";
        public array $animationColor = array(60, 60, 45);
        public int|float $animationExplosionScale = 0.45; //deliberate, make it larger than automatically calculated
        public int $priority = 7; //Matter Raking mode, but with low damage per rake so before other Matter weapons - together with heavy Raking weapons (I assume this weapon will be relatively lightly mitigated by multiple systems)
	
        public int|float|null $loadingtime = 3;
        
        public int|float $rangePenalty = 0.66; //-2 per 3 hexes
		
        public int $raking = 6;
	
        // Set to make the weapon start already overloaded.
        public bool $alwaysoverloading = true;
        public ?int $overloadturns = 3;
        public int $extraoverloadshots = 2;
        public ?int $overloadshots = 2;
	
        public array $fireControl = array(-3, 2, 2); // fighters, <mediums, <capitals 

        public array $firingModes = array( 1 => "Sustained");	
        public string $damageType = "Raking"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Matter"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
		private array $sustainedTarget = array(); //Variable used to track for next turn which ship was fired at in Sustained Mode and whether it was hit.
        private array $sustainedSystemsHit = array(); //Variable for tracking systems that were hit and how much armour they should be reduced by following turn if hit again.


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
		$this->data["Special"] .= "<br>Ignores armor, does not overkill.";			                                                               
	} 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 6;
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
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
 

        public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void {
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
        public function shieldInteractionDamage(BaseShip $target, ?BaseShip $shooter, ?array $pos, int|float|null $turn, ShipSystem $shield, int|float $mod): int|float {
            $toReturn = max(0, $mod);
         
            // Ensure sustainedTarget is set and not an empty array before checking its keys
            if (!empty($this->sustainedTarget) && is_array($this->sustainedTarget) && array_key_exists($target->id, $this->sustainedTarget)) {
                $toReturn = 0;
            }
               
            return $toReturn;
        }

        public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
            if (isset($this->sustainedTarget) && !empty($this->sustainedTarget)) {
                $strippedSystem->sustainedTarget = $this->sustainedTarget;
            }                       			
			return $strippedSystem;
		}    		

        public function isOverloadingOnTurn(int|float|null $turn = null): bool{
            return true;
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+8;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 28 ;      }

} //customMatterStream



class CustomGatlingMattergunLight extends Pulse{
    /*Light Gatling Mattergun, as used on Ch'Lonas ships*/
        public ?string $name = "customGatlingMattergunLight";
        public int|string|null $displayName = "Light Gatling Mattergun";
		public ?string $iconPath = "customGatlingMattergunLight.png";
        public string $animation = "trail";
        public array $animationColor = array(225, 225, 150);
        public int $priority = 3; //very light weapons; at this damage output there's no point worrying about overkill lost, and this weapon should be great system sweeper

        public int|float $grouping = 25; //+1 per 5
        public int|float $maxpulses = 4;
        protected int $useDie = 3; //die used for base number of hits
        public int|float|null $loadingtime = 1;
        
        public int|float $rangePenalty = 2; //-2/hex
        public array $fireControl = array(4, 2, 2); // fighters, <mediums, <capitals 
		
        public bool $noOverkill = true;//Matter weapons do not overkill
        public bool $ballisticIntercept = true; //can intercept ballistic weapons only
        public int|float $intercept = 2;
        
		public int|string|null $firingMode = 'Standard'; //firing mode - just a name essentially
		public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
   
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 4;
            }
            if ( $powerReq == 0 ){
                $powerReq = 2;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void
        {
            parent::setSystemDataWindow($turn);
			$this->data["Special"] .= "<br>Ignores armor, does not overkill.";
			$this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
        }        
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 1);   }
        public function setMinDamage(): void{     $this->minDamage = 1 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6 ;      }
} //CustomGatlingMattergunLight




class CustomGatlingMattergunMedium extends Pulse{
    /*Gatling Mattergun, as used on Ch'Lonas ships*/
        public ?string $name = "customGatlingMattergunMedium";
        public int|string|null $displayName = "Gatling Mattergun";
		public ?string $iconPath = "customGatlingMattergunMedium.png";
        public string $animation = "trail";
        public array $animationColor = array(225, 225, 150);
        public int $priority = 5; //medium STandard weapons; their low and random damage output per shot doesn't qualify them for Matter damage step

        public int|float $grouping = 20; //+1 per 4
        public int|float $maxpulses = 4;
        protected int $useDie = 2; //die used for base number of hits
        protected int $fixedBonusPulses = 1; //d2+1 hits
        public int|float|null $loadingtime = 2;
        
        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(1, 2, 3); // fighters, <mediums, <capitals 
		
        public bool $noOverkill = true;//Matter weapons do not overkill
        public bool $ballisticIntercept = true; //can intercept ballistic weapons only
        public int|float $intercept = 1;
        
		public int|string|null $firingMode = 'Standard'; //firing mode - just a name essentially
		public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
   
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
			//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 6;
            }
            if ( $powerReq == 0 ){
                $powerReq = 5;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void
        {
            parent::setSystemDataWindow($turn);
			$this->data["Special"] .= "<br>Ignores armor, does not overkill.";
			$this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1);   }
        public function setMinDamage(): void{     $this->minDamage = 1 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
} //CustomGatlingMattergunMedium




class CustomGatlingMattergunHeavy extends Pulse{
    /*Heavy Gatling Mattergun, as used on Ch'Lonas ships*/
        public ?string $name = "customGatlingMattergunHeavy";
        public int|string|null $displayName = "Heavy Gatling Mattergun";
		public ?string $iconPath = "customGatlingMattergunHeavy.png";
        public string $animation = "trail";
        public array $animationColor = array(225, 225, 150);
        public int $priority = 9; //Matter weapons

        public int|float $grouping = 20; //+1 per 4
        public int|float $maxpulses = 4;
        protected int $useDie = 2; //die used for base number of hits
        protected int $fixedBonusPulses = 1; //d2+1 hits
        public int|float|null $loadingtime = 3;
        
        public int|float $rangePenalty = 0.5; //-1/2hexes
        public array $fireControl = array(-2, 3, 4); // fighters, <mediums, <capitals 
		
        public bool $noOverkill = true;//Matter weapons do not overkill
        public bool $ballisticIntercept = true; //can intercept ballistic weapons only
        public int|float $intercept = 1;
        
		public int|string|null $firingMode = 'Standard'; //firing mode - just a name essentially
		public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
   
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
			//maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 8;
            }
            if ( $powerReq == 0 ){
                $powerReq = 7;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void
        {
            parent::setSystemDataWindow($turn);
			$this->data["Special"] .= "<br>Ignores armor, does not overkill.";
			$this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
        }		
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 ;      }
} //CustomGatlingMattergunHeavy



class CustomPulsarLaser extends Pulse{
    /*Pulsar Laser, as used on Ch'Lonas ships*/
        public ?string $name = "customPulsarLaser";
        public int|string|null $displayName = "Pulsar Laser";
	public array $animationColor = array(255, 58, 31);
        public string $animation = "bolt"; 	
	
        public bool $uninterceptable = true;
        public int $priority = 5;

        public int|float $grouping = 25;
        public int|float $maxpulses = 4;
        protected int $useDie = 3; //die used for base number of hits
        public int|float|null $loadingtime = 3;
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-1, 3, 3); // fighters, <mediums, <capitals 
        
	public string $weaponClass = "Laser"; 
   
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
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
		
		
        public function setSystemDataWindow(int|float|null $turn): void
        {
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Uninterceptable.";      
		}
        
        
        public function getDamage(?FireOrder $fireOrder): int{        return 12;   }
} //customPulsarLaser


/* moved to official Lasers!
class CustomStrikeLaser extends Weapon{
    //Strike Laser, as used on Ch'Lonas ships
        public $name = "customStrikeLaser";
        public $displayName = "Strike Laser";
		
        //public $animation = "laser";
		public $animation = "bolt";//a bolt, not a beam
        public $animationColor = array(255, 30, 30);
        public $animationExplosionScale = 0.45;
		
        public $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals
        public $priority = 6; //heavy Standard weapon    
        public $loadingtime = 3;
        public $rangePenalty = 0.5; //-1/2 hexes
		
        public $uninterceptable = true;
	    public $damageType = 'Standard'; 
    	public $weaponClass = "Laser"; 


        function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc)
        {
			//maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ){
				$maxhealth = 5;
			}
			if ( $powerReq == 0 ){
				$powerReq = 4;
			}
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage($fireOrder){ return Dice::d(10, 2)+8; }
        public function setMinDamage(){ $this->minDamage = 10 ; }
        public function setMaxDamage(){ $this->maxDamage = 28 ; }
}//CustomStrikeLaser
*/


class HLPA extends Weapon{ 
/*Heavy Laser-Pulse Array - let's try to create it using new mode change mechanism...*/	
        public ?string $name = "hlpa";
        public int|string|null $displayName = "Heavy Laser-Pulse Array";
	    public ?string $iconPath = "hlpa.png";
	
	//visual display - will it be enough to ensure correct animations?...
	public array $animationArray = array(1=>'laser', 2=>'bolt');
        public array $animationColorArray = array(1=>array(255, 11, 11), 2=>array(190, 75, 20));
        //public $animationExplosionScale = 0.20;//not used for Laser animation?...
	
	
	//actual weapons data
        public array $groupingArray = array(1=>0, 2=>20);
        public int|float $maxpulses = 6; //only useful for Pulse mode
	public int $raking = 10; //only useful for Raking mode
        public array $priorityArray = array(1=>7, 2=>6);
	public array $uninterceptableArray = array(1=>true, 2=>false);
	public array $defaultShotsArray = array(1=>1, 2=>6); //for Pulse mode it should be equal to maxpulses
	
        public array $loadingtimeArray = array(1=>4, 2=>3); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.33, 2=>0.5);
        public array $fireControlArray = array( 1=>array(-4, 2, 3), 2=>array(-1,3,4) ); // fighters, <mediums, <capitals 
	
	public array $firingModes = array(1=>'Laser', 2=>'Pulse');
	public array $damageTypeArray = array(1=>'Raking', 2=>'Pulse'); //indicates that this weapon does damage in Pulse mode
    	public array $weaponClassArray = array(1=>'Laser', 2=>'Particle'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	public int|float $intercept = 1; //technically only Pulse Cannon can intercept, but entire weapon is fired anyway - so it affects visuals only, and mode 1 should be the one with interception for technical reasons
 
	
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
			$this->data["Special"] = 'Can fire as either Heavy Laser or Heavy Pulse Cannon. ';
        }

	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 4)+20; //Heavy Laser
				break;
			case 2:
				return 15; //Heavy Pulse
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 24; //Heavy Laser
				break;
			case 2:
				$this->minDamage = 15; //Hvy Pulse
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 60; //Hvy Laser
				break;
			case 2:
				$this->maxDamage = 15; //Hvy Pulse
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
	
	//necessary for Pulse mode
        protected function getPulses(int|float|null $turn): int|float
        {
            return Dice::d(5);
        }
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
	
	
} //endof class HLPA




class MLPA extends Weapon{ 
/*Medium Laser-Pulse Array - let's try to create it using new mode change mechanism...*/	
        public ?string $name = "mlpa";
        public int|string|null $displayName = "Medium Laser-Pulse Array";
	    public ?string $iconPath = "mlpa.png";
	
	//visual display - will it be enough to ensure correct animations?...
	public array $animationArray = array(1=>'laser', 2=>'bolt');
        public array $animationColorArray = array(1=>array(255, 11, 11), 2=>array(190, 75, 20));	
	
	//actual weapons data
        public array $groupingArray = array(1=>0, 2=>20);
        public int|float $maxpulses = 6; //only useful for Pulse mode
	public int $raking = 10; //only useful for Raking mode
        public array $priorityArray = array(1=>8, 2=>4);
	public array $uninterceptableArray = array(1=>true, 2=>false);
	public array $defaultShotsArray = array(1=>1, 2=>6); //for Pulse mode it should be equal to maxpulses
	
        public array $loadingtimeArray = array(1=>3, 2=>2); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.5, 2=>1); //-1/2 hexes and -1/hex, for Laser and Pulse respectably
        public array $fireControlArray = array( 1=>array(-3, 2, 3), 2=>array(1,3,4) ); // fighters, <mediums, <capitals 
	
	public array $firingModes = array(1=>'Laser', 2=>'Pulse');
	public array $damageTypeArray = array(1=>'Raking', 2=>'Pulse'); //indicates that this weapon does damage in Pulse mode
    	public array $weaponClassArray = array(1=>'Laser', 2=>'Particle'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	public int|float $intercept = 2; //technically only Pulse Cannon can intercept, but entire weapon is fired anyway - so it affects visuals only, and mode 1 should be the one with interception for technical reasons
 
	
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 9;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 5;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Can fire as either Medium Laser or Medium Pulse Cannon. ';
        }

	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 3)+12; //Medium Laser
				break;
			case 2:
				return 10; //Medium Pulse
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 15; //Medium Laser
				break;
			case 2:
				$this->minDamage = 10; //Medium Pulse
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 42; //Medium Laser
				break;
			case 2:
				$this->maxDamage = 10; //Medium Pulse
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
	
	
	//necessary for Pulse mode
        protected function getPulses(int|float|null $turn): int|float
        {
            return Dice::d(5);
        }
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
	
} //endof class MLPA





/***   DRAKH Weapons ***/
/*
	Drakh Absorbtion Shield: does not affect profile
	protects vs all weapoon classes
	doubly effective vs Raking weapons (to simulate longer burst)
*/
class AbsorbtionShield extends Shield implements DefensiveSystem{
    public ?string $name = "absorbtionshield";
    public int|string|null $displayName = "Absorption Shield"; //typo corection: 'Absorption' is correct rather than 'Absorbtion'!
    public ?string $iconPath = "shield.png";
    public int|bool $boostable = true; //$this->boostEfficiency and $this->maxBoostLevel in __construct() 
    public int|array $baseOutput = 0; //base output, before boost
	
	
 	protected array $possibleCriticals = array( //different than usual B5Wars shield
            16=>"OutputReduced1",
            23=>array("OutputReduced1", "OutputReduced1")
	);
	
    function __construct(int $armour, int $maxhealth, int $powerReq, int $shieldFactor, int $startArc, int $endArc){
        // shieldfactor is handled as output.
        parent::__construct($armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc);
		$this->baseOutput = $shieldFactor;
		$this->boostEfficiency = $powerReq;
		$this->maxBoostLevel = min(2,$shieldFactor); //maximum of +2 effect, costs $powerReq each - but can't more than double shield!
    }
	
    public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
        parent::onConstructed($ship, $turn, $phase);
		$this->tohitPenalty = 0;
		$this->damagePenalty = $this->getOutput();
    }
	
    public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{ //no defensive hit chance change
            return 0;
    }
    private function checkIsFighterUnderShield(BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon): bool{ //no flying under absorbtion shield
        return false;
    }
	
    public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
        if($this->isDestroyed($turn-1) || $this->isOfflineOnTurn()) return 0; //destroyed shield gives no protection
        $output = $this->output + $this->getBoostLevel($turn);
		$output += $this->outputMod; //outputMod itself is negative!
		if( ($weapon->damageType == 'Raking') && !($this->unit instanceof FighterFlight) ) $output = 2*$output;//Raking - double effect! Feb 2022 - but not vs fighters (due to rule "Raking vs fighters is resolved as Standard)
		$output=max(0,$output); //no less than 0!
        return $output;
    }
	
    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		//$this->output = $this->baseOutput + $this->getBoostLevel($turn); //handled in front end
		$this->data["Basic Strength"] = $this->baseOutput; 
		/*standard shield description is misleading!
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}	    
		*/
		$this->data["Special"] = "Reduces damage done by incoming shots (by shield rating), but does not decrease profile."; 
		$this->data["Special"] .= "<br>Cannot be flown under."; 
		if (!($this->unit instanceof FighterFlight)) $this->data["Special"] .= "<br>Doubly effective vs Raking weapons."; //Raking vs Fighters should be resolved as Standard
		$this->data["Special"] .= "<br>Can be boosted."; 
    }
	  
	private function getBoostLevel(int|float|null $turn): int{
		$boostLevel = 0;
		foreach ($this->power as $i){
				if ($i->turn != $turn) continue;
				if ($i->type == 2){
						$boostLevel += $i->amount;
				}
		}
		return $boostLevel;
	}
	
} //endof class  AbsorbtionShield



class customPhaseDisruptor extends Raking{
    /*Phase Disruptor for Drakh ships*/
	public ?string $name = "customPhaseDisruptor";
	public int|string|null $displayName = "Phase Disruptor";
	public ?string $iconPath = "PhaseDisruptor.png";
	public string $animation = "laser";
	public array $animationColor = array(50, 125, 210);
	public bool $uninterceptable = false;
	public int|float|null $loadingtime = 1;
	public int|float|null $normalload = 2;
	public array $loadingtimeArray = array(1=>1, 2=>2); //can fire accelerated, but only in Concentrated mode
	public int|float $rangePenalty = 0.5;
	public array $fireControl = array(2, 4, 6); // fighters, <mediums, <capitals
	public int $priority = 8;
	public array $rakes = array();
	public array $firingModes = array(1=>'Concentrated', 2=>'Split');
	public array $damageTypeArray = array(1=>'Raking', 2=>'Raking'); 
	public array $gunsArray = array(1=>1,2=>3);
	
	public int $factionAge = 2; //Middle-born
	
	public string $damageType = 'Raking'; 
    	public string $weaponClass = "Molecular"; 



        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 9;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 5;
		}
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

	public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1: //damage for concentrated shot
				$this->rakes = array();
				$damage = 0;
				$rake = Dice::d(6, 3);
				$damage+=$rake;
				$this->rakes[] = $rake;
				if ($this->turnsloaded > 1) { //more rakes - for full arming cycle only
					$rake = Dice::d(6, 3);
					$damage+=$rake;
					$this->rakes[] = $rake;
					$rake = Dice::d(6, 3);
					$damage+=$rake;
					$this->rakes[] = $rake;
				}
				return $damage; 
				break;
			case 2:
				$damage = Dice::d(6, 3); //damage for separate shot
				$this->rakes = array($damage);
				return $damage;
				break;	
		}
	return null; }
	
	public function getRakeSize(): int{
		//variable rake size: first entry from $this->rakes (min of 3, in case of trouble - should not happen!)	
		$rakesize = array_shift($this->rakes);
		$rakesize = max(3,$rakesize); //just in case of trouble
		return $rakesize;		
	}
	
	public function setMinDamage(): void{
		switch($this->firingMode){
			case 1: //concentrated
				switch($this->turnsloaded){
					case 1:
						$this->minDamage = 3;
						break;
					case 2:
						$this->minDamage = 9;
						break;
					default:
						$this->minDamage = 9;
						break;
				}
				break;
			case 2:
				$this->minDamage = 3; //split
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
    public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				switch($this->turnsloaded){
					case 1:
						$this->maxDamage = 18;
						break;
					case 2:
						$this->maxDamage = 18*3;
						break;
					default:
						$this->maxDamage = 18*3;
						break;
				}
				break;
			case 2:
				$this->maxDamage = 18; //split
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		$this->data["Special"] = 'In concentrated mode does 3 rakes, each 3d6 strong.';
		$this->data["Special"] .= '<br>Can fire accelerated, with only 1 rake.';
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
	
}//customPhaseDisruptor



class customLtPhaseDisruptorShip extends Raking{
    /*LightPhase Disruptor for Drakh ships*/
        public ?string $name = "customLtPhaseDisruptorShip";
        public int|string|null $displayName = "Light Phase Disruptor";
	 public ?string $iconPath = "LtPhaseDisruptor.png";
        public string $animation = "laser";
        public array $animationColor = array(50, 125, 210);
        public bool $uninterceptable = false;
        public int|float|null $loadingtime = 1;
        public int|float $rangePenalty = 1;
        public array $fireControl = array(4, 4, 4); // fighters, <mediums, <capitals
        public int $priority = 8;
	public array $rakes = array();
	public int|float $guns = 1;
	
	public array $firingModes = array(1=>'Concentrated', 2=>'Split');
	public array $damageTypeArray = array(1=>'Raking', 2=>'Raking'); 
	public array $gunsArray = array(1=>1,2=>2);
	
    	public string $weaponClass = "Molecular"; 

		public int $factionAge = 2; //Middle-born


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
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

	public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1: //damage for concentrated shot: two rakes of 3d6
				/* rolled die by die, so an Expert Anticipator (OFFICERS_PLAN.md Stage 23) adds ONE die to the shot's 6d6 and drops
				   its lowest (Dice::keepBest), not one to each rake; the kept dice are then split three and three */
				$dice = array();
				for ($i = 0; $i < 6; $i++) $dice[] = Dice::d(6);
				$dice = Dice::keepBest($dice, 6);
				$this->rakes = array(array_sum(array_slice($dice, 0, 3)), array_sum(array_slice($dice, 3, 3)));
				return array_sum($this->rakes);
				break;
			case 2:
				$damage = Dice::d(6, 3); //damage for separate shot
				$this->rakes = array($damage);
				return $damage;
				break;	
		}
	return null; }
	
	public function getRakeSize(): int{
		//variable rake size: first entry from $this->rakes (min of 3, in case of trouble - should not happen!)	
		$rakesize = array_shift($this->rakes);
		$rakesize = max(3,$rakesize); //just in case of trouble
		return $rakesize;		
	}
	
        public function setMinDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->minDamage = 6; //concentrated
				break;
			case 2:
				$this->minDamage = 3; //split
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 18*2; //concentrated
				break;
			case 2:
				$this->maxDamage = 18; //split
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
    public function setSystemDataWindow(int|float|null $turn): void{
	parent::setSystemDataWindow($turn);
	$this->data["Special"] = 'In concentrated mode does 2 rakes, each 3d6 strong.';
    }
	
}//customLtPhaseDisruptorShip




class customLtPolarityPulsar extends Pulse{
        public ?string $name = "customLtPolarityPulsar";
        public int|string|null $displayName = "Light Polarity Pulsar";
	public ?string $iconPath = "LightPolarityPulsar.png";
        
        public array $animationColor = array(255,140,0);
        public string $animation = "trail";
		
	public string $weaponClass = "Molecular"; 
	
        public int|float|null $loadingtime = 1;
        public int $priority = 4;
        public int $rof = 2;
	        
        public int|float $rangePenalty = 1.5; //-3/2 hexes; decreased from original -2/hex
        public array $fireControl = array(4, 3, 3); // fighters, <mediums, <capitals 
        
	public int|float $grouping = 15; //+1 per 3
	public int|float $maxpulses = 6; 
	protected int $useDie = 5; //die used for base number of hits;
        public int|float $intercept = 2;
		
		public int $factionAge = 2; //Middle-born
		
	
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 4;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 3;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 10;   }

    } //customLtPolarityPulsar


class customMedPolarityPulsar extends Pulse{
        public ?string $name = "customMedPolarityPulsar";
        public int|string|null $displayName = "Medium Polarity Pulsar";
	public ?string $iconPath = "MediumPolarityPulsar.png";
        
        public array $animationColor = array(255,140,0);
        public string $animation = "trail";

		
        public int|float|null $loadingtime = 2;
        public int $priority = 5;
	public string $weaponClass = "Molecular"; 
        public int $rof = 2;
	        
        public int|float $rangePenalty = 0.66; //-2/3hexes; decreased from original -1/hex
        public array $fireControl = array(2, 3, 4); // fighters, <mediums, <capitals 
        
	public int|float $grouping = 15; //+1 per 3
	public int|float $maxpulses = 6;//increased from original 5
	protected int $useDie = 4; //die used for base number of hits;
        public int|float $intercept = 2;
	
		public int $factionAge = 2; //Middle-born
		
	
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 6;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 4;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 12;   }

    } //customMedPolarityPulsar


class customHeavyPolarityPulsar extends Pulse{
        public ?string $name = "customHeavyPolarityPulsar";
        public int|string|null $displayName = "Heavy Polarity Pulsar";
	public ?string $iconPath = "HeavyPolarityPulsar.png";
        
        public array $animationColor = array(255,140,0);
        public string $animation = "trail";
		
        public int|float|null $loadingtime = 3;
        public int $priority = 6;
	public string $weaponClass = "Molecular"; 
        public int $rof = 2;
	        
        public int|float $rangePenalty = 0.4; //-2/5 hexes; decreased from original -1/2 hexes
        public array $fireControl = array(0, 3, 5); // fighters, <mediums, <capitals 
        
	public int|float $grouping = 15; //+1 per 3
	public int|float $maxpulses = 6;//increased from original 5
	protected int $useDie = 4; //die used for base number of hits; increased from original 3
        public int|float $intercept = 1;
	
		public int $factionAge = 2; //Middle-born
			
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 9;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 6;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 18;   }

    } //customHeavyPolarityPulsar




class customMphasedBeamAcc extends Weapon{
	public ?string $name = "customMphasedBeamAcc";
	public int|string|null $displayName = "Multiphased Beam Accelerator";
	public ?string $iconPath = "MultiphasedBeamAccelerator.png";
	    
	public string $animation = "laser";
	public array $animationColor = array(225,130,0);
	
	public int $raking = 10;
	    
	public string $damageType = 'Raking'; 
	public string $weaponClass = "Molecular"; 
	public bool $uninterceptable = true;
	
	public int $priority = 7;
	public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!
	public array $firingModes = array(
		1 => "Raking",
		2 => "Piercing"
	);        
	public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
	
	
	public int|float|null $loadingtime = 1;  //can fire every turn, but achieves full charge after 3 turns
	public int|float|null $normalload = 3;
	
	public int|float $rangePenalty = 0.33; //-1/3 hexes
	public array $fireControl = array(3, 4, 5); // fighters, <=mediums, <=capitals 
	public array $fireControlArray = array( 1=>array(3, 4, 5), 2=>array(null,0,1) ); //Raking and Piercing mode
	
	public int $factionAge = 2; //Middle-born
		
	    
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);   
		$this->data["Special"] = "Ignores half of armor. Uninterceptable.";  		
		$this->data["Special"] .= "<br>Can fire accelerated for less damage";  
		$this->data["Special"] .= "<br> - 1 turn: 2d10+2"; 
		$this->data["Special"] .= "<br> - 2 turns: 4d10+4"; 
		$this->data["Special"] .= "<br> - 3 turns (full): 8d10+8"; 
	}
	    
		
	public function getDamage(?FireOrder $fireOrder): int|float|null{
            switch($this->turnsloaded){
                case 0: //should not happen
                case 1:
                    return Dice::d(10,2)+2;
                    break;
                case 2:
                    return Dice::d(10, 4)+4;
                    break;
                case 3:
                default:
                    return Dice::d(10,8)+8;
                    break;
            }
	return null; }
        
        public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 4 ;
                    break;
                case 2:
                    $this->minDamage = 8 ;  
                    break;
                case 3:
                default:
                    $this->minDamage = 16 ;  
                    break;
            }
		 //$this->minDamage = 16 ;  
	}
                
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 22 ;
                    break;
                case 2:
                    $this->maxDamage = 44 ;  
                    break;
                case 3:
                default:
                    $this->maxDamage = 88 ;  
                    break;
            }
		//$this->maxDamage = 88 ;  
	}
	    
	    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 11;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 10;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
	    //Multiphased Beam ignores half armor!
		public function getSystemArmourBase(?BaseShip $target, ?ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int|float{
			$armour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
			if (is_numeric($armour)){
				$toIgnore = ceil($armour /2);
				$new = $armour - $toIgnore;
				return $new;
			}
			else {
				return 0;
			}
		}
	    	    
		/*allow accelerated changes (damage output) to be displayed*/
		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->maxDamage = $this->maxDamage;
			$strippedSystem->minDamage = $this->minDamage;			
			return $strippedSystem;
		}
    }//endof class customMphasedBeamAcc




/*Drakh fighter weapon - basic mode fast-firing antifigher, alternate concentrated antiship!*/
    class customLtPhaseDisruptor extends Weapon{
        public array $trailColor = array(255, 170, 10);
        public ?string $name = "customLtPhaseDisruptor";
        public int|string|null $displayName = "Light Phase Disruptor";
	   public  ?string $iconPath = "LtPhaseDisruptor.png";
        public string $animation = "trail";
        public array $animationColor = array(255, 170, 10);
	    
        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 1;
	    public int|float $guns = 3;
        public int|float $defaultShots = 1;
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
	    public int $priority = 4;
	    public array $priorityArray = array(1=>4, 2=>6); //alternate mode is far stronger
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Molecular"; 
		
		public array $firingModes = array(1=>'Split', 2=>'Concentrated');
		public array $damageTypeArray = array(1=>'Standard', 2=>'Standard'); 
		public array $gunsArray = array(1=>3, 2=>1);
        public array $fireControlArray = array( 1=>array(0, 0, 0), 2=>array(-3,0,0) ); // fighters, <mediums, <capitals 
        public array $rangePenaltyArray = array(1=>2, 2=>1.5); //-2/hex and -3/2 hexes
		
		public int $factionAge = 2; //Middle-born
	            
        function __construct(int $startArc, int $endArc){
			$this->isLinked = false; //shots are separate, not linked! 
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
	
	
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Primary mode of fire: 3 shots, 4d3 damage, -10/hex (antifighter)";
            $this->data["Special"] .= "<br> alternate: 1 shot, 4d4+6 damage, -7.5/hex (antiship)";
        }
	    
        public function getDamage(?FireOrder $fireOrder): int|float|null{
			switch($this->firingMode){
				case 1:
					return Dice::d(3, 4); //4d3, Antifighter
					break;
				case 2:
					return Dice::d(4, 4)+6; //4d4+6, Antiship
					break;
			}
		return null; }
        public function setMinDamage(): void{ 
			switch($this->firingMode){
				case 1:
					$this->minDamage = 4; //Antifighter
					break;
				case 2:
					$this->minDamage = 8; //Antiship
					break;	
			}
			$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}
        public function setMaxDamage(): void{
			switch($this->firingMode){
				case 1:
					$this->maxDamage = 12; //Antifighter
					break;
				case 2:
					$this->maxDamage = 22; //Antiship
					break;	
			}
			$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
		}
		
    } //endof class customLtPhaseDisruptor


/*Drakh fighter weapon - interception and dogfight oriented*/
    class customPhaseSweeper extends Weapon{
        public array $trailColor = array(255, 170, 10);
        public ?string $name = "customPhaseSweeper";
        public int|string|null $displayName = "Phase Sweeper";
	   public  ?string $iconPath = "LtPhaseDisruptor.png";
	    
        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 1;
	    public int|float $guns = 4;
        public int|float $defaultShots = 1;
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
	    public int $priority = 4;
	    
	    
        public string $animation = "trail";
        public array $animationColor = array(255, 170, 10);
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Molecular"; 
	    
		public int $factionAge = 2; //Middle-born
        
        function __construct(int $startArc, int $endArc){
	    $this->isLinked = false; //shots are separate, not linked! 
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            //$this->data["Special"] = "Shots are NOT linked"; //not needed
        }
	    
        public function getDamage(?FireOrder $fireOrder): int|float|null{
			return Dice::d(3, 4); //4d3   
		return null; }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
    } //endof class customPhaseSweeper



/*//Moved to Pulse
class LightScattergun extends Pulse{
    //Markab fighter weapon - d3 shots (here treated as a single Pulse shot, no grouping bonus)
       public $shots = 2; //overridden by Pulse, but still used for estimation of threat for interception
	public  $iconPath = "scatterGun.png";
	
	//for Pulse mode
	public $grouping = 2500; //NO GROUPING BONUS
	public $maxpulses = 3;	
	protected $useDie = 3; //die used for base number of hits
 
	public $name = "LightScattergun";
	public $displayName = "Light Scattergun";
	
    public $damageType = "Pulse"; 
    public $weaponClass = "Particle";
   
	public $animation = "bolt";
	public $animationColor = array(190, 75, 20);
	
	public $intercept = 2;	
	public $rangePenalty = 2; //-2/hex	
	public $priority = 4;
	
	function __construct($startArc, $endArc){//more than a single emplacement not supported!
		$this->maxpulses = 3;
		$this->defaultShots = 2;	
						
		parent::__construct(0, 1, 0, $startArc, $endArc);
	}    
		
	public function setSystemDataWindow($turn){
		parent::setSystemDataWindow($turn);
		$this->data["Special"] = 'does always d3 pulses, no grouping bonus';
	}
	
    
	public function rollPulses($turn, $needed, $rolled){
		$pulses = $this->getPulses($turn); //$this->useDie usually
		//$pulses+= $this->getExtraPulses($needed, $rolled); //no grouping bonus for this weapon
		return $pulses;
	}	
	
	public function getDamage($fireOrder){        return Dice::d(6,2);   }
	public function setMinDamage(){     $this->minDamage = 2 ;      }
	public function setMaxDamage(){     $this->maxDamage = 12 ;      }
} //end of class LightScattergun
*/

class CustomBPALight extends Weapon{ 
/*Light Bolt-Pulse Array - custom weapon, combining Light Bolter and Pulse Cannon*/	
        public ?string $name = "CustomBPALight";
        public int|string|null $displayName = "Light Bolt-Pulse Array";
	    public ?string $iconPath = "CustomBPALight.png";
	
	//visual display
	public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(255, 11, 11), 2=>array(255, 250, 230));
		
	//actual weapons data
        public array $groupingArray = array(1=>0, 2=>20);
        public int|float $maxpulses = 6; //only useful for Pulse mode
        public array $priorityArray = array(1=>5, 2=>3);
	public array $uninterceptableArray = array(1=>false, 2=>false);
	public array $defaultShotsArray = array(1=>1, 2=>6); //for Pulse mode it should be equal to maxpulses
	
        public array $loadingtimeArray = array(1=>1, 2=>1); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>1, 2=>2); //-1/hex and -1/2hex, for Bolt and Pulse respectably
        public array $fireControlArray = array( 1=>array(4, 3, 3), 2=>array(4,3,3) ); // fighters, <mediums, <capitals ; this weapons uses Pulse FC for both weapons
	
	public array $firingModes = array(1=>'Bolt', 2=>'Pulse');
	public array $damageTypeArray = array(1=>'Standard', 2=>'Pulse'); 
    	public array $weaponClassArray = array(1=>'Particle', 2=>'Particle'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	public int|float $intercept = 2; 
 
	
    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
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
		parent::setSystemDataWindow($turn);
		$this->data["Special"] = 'Can fire as either Light Bolter or Light Pulse Cannon. ';
    }

	
    public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return 12; //Light Bolter
				break;
			case 2:
				return 8; //Light Pulse
				break;	
		}
	return null; }
    
	public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 12; //Light Bolter
				break;
			case 2:
				$this->minDamage = 8; //Light Pulse
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
    
	public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 12; //Light Bolter
				break;
			case 2:
				$this->maxDamage = 8; //Light Pulse
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
	//necessary for Pulse mode
        protected function getPulses(int|float|null $turn): int|float
        {
            return Dice::d(5);
        }
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
	
} //endof class CustomBPALight


class CustomBPAMedium extends Weapon{ 
/*Medium Bolt-Pulse Array - custom weapon, combining Medium Bolter and Pulse Cannon*/	
        public ?string $name = "CustomBPAMedium";
        public int|string|null $displayName = "Medium Bolt-Pulse Array";
	    public ?string $iconPath = "CustomBPAMedium.png";
	
	//visual display
	public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(255, 11, 11), 2=>array(255, 250, 230));	
	
	//actual weapons data
        public array $groupingArray = array(1=>0, 2=>20);
        public int|float $maxpulses = 6; //only useful for Pulse mode
        public array $priorityArray = array(1=>6, 2=>4);
	public array $uninterceptableArray = array(1=>false, 2=>false);
	public array $defaultShotsArray = array(1=>1, 2=>6); //for Pulse mode it should be equal to maxpulses
	
        public array $loadingtimeArray = array(1=>2, 2=>2); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.5, 2=>1); //-1/2 hexes and -1/hex, for Bolt and Pulse respectably
        public array $fireControlArray = array( 1=>array(1, 3, 4), 2=>array(1,3,4) ); // fighters, <mediums, <capitals ; this weapons uses Pulse FC for both weapons
	
	public array $firingModes = array(1=>'Bolt', 2=>'Pulse');
	public array $damageTypeArray = array(1=>'Standard', 2=>'Pulse'); 
    	public array $weaponClassArray = array(1=>'Particle', 2=>'Particle'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	public int|float $intercept = 2; 
 
	
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
	{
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
		$this->data["Special"] = 'Can fire as either Medium Bolter or Medium Pulse Cannon. ';
		parent::setSystemDataWindow($turn);
	}

	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return 18; //Medium Bolter
				break;
			case 2:
				return 10; //Medium Pulse
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 18; //Medium Bolter
				break;
			case 2:
				$this->minDamage = 10; //Medium Pulse
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 18; //Medium Bolter
				break;
			case 2:
				$this->maxDamage = 10; //Medium Pulse
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
	
	
	//necessary for Pulse mode
        protected function getPulses(int|float|null $turn): int|float
        {
            return Dice::d(5);
        }
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
	
} //endof class CustomBPAMedium



class CustomBPAHeavy extends Weapon{ 
/*Heavy Bolt-Pulse Array - custom weapon, combining Heavy Bolter and Pulse Cannon*/	
        public ?string $name = "CustomBPAHeavy";
        public int|string|null $displayName = "Heavy Bolt-Pulse Array";
	    public ?string $iconPath = "CustomBPAHeavy.png";
	
	//visual display
	public array $animationArray = array(1=>'trail', 2=>'trail');
        public array $animationColorArray = array(1=>array(255, 11, 11), 2=>array(255, 250, 230));	
	
	//actual weapons data
        public array $groupingArray = array(1=>0, 2=>20);
        public int|float $maxpulses = 6; //only useful for Pulse mode
        public array $priorityArray = array(1=>6, 2=>6); //both weapons fall into Heavy Standard category
	public array $uninterceptableArray = array(1=>false, 2=>false);
	public array $defaultShotsArray = array(1=>1, 2=>6); //for Pulse mode it should be equal to maxpulses
	
        public array $loadingtimeArray = array(1=>3, 2=>3); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.33, 2=>0.5); //-1/3 hexes and -1/2hexes, for Bolt and Pulse respectably
        public array $fireControlArray = array( 1=>array(-1, 3, 4), 2=>array(-1,3,4) ); // fighters, <mediums, <capitals ; this weapons uses Pulse FC for both weapons
	
	public array $firingModes = array(1=>'Bolt', 2=>'Pulse');
	public array $damageTypeArray = array(1=>'Standard', 2=>'Pulse'); 
    	public array $weaponClassArray = array(1=>'Particle', 2=>'Particle'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
	public int|float $intercept = 1; 
 
	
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
		$this->data["Special"] = 'Can fire as either Heavy Bolter or Heavy Pulse Cannon. ';
		parent::setSystemDataWindow($turn);
	}


	public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return 24; //Heavy Bolter
				break;
			case 2:
				return 15; //Heavy Pulse
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 24; //Heavy Bolter
				break;
			case 2:
				$this->minDamage = 15; //Heavy Pulse
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 24; //Heavy Bolter
				break;
			case 2:
				$this->maxDamage = 15; //Heavy Pulse
				break;	
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}
	
	//necessary for Pulse mode
        protected function getPulses(int|float|null $turn): int|float
        {
            return Dice::d(5);
        }
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
	
} //endof class CustomBPAHeavy



class CustomIndustrialGrappler extends Weapon {
    /*Industrial Grappler - fluff feature on mining units*/
        public ?string $name = "customIndustrialGrappler";
        public int|string|null $displayName = "Industrial Grappler";
	public ?string $iconPath = "grapplingClaw.png";
    public string $weaponClass = "Particle";
        public int|float|null $loadingtime = 1;        
        public int|float $rangePenalty = 0; //no range penalty to speak about
        public array $fireControl = array(null, null, null); // fighters, <mediums, <capitals //no in game effect!

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 0;
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
	
    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}	    
		$this->data["Special"] .= "Has no actual in-game effect. Used to attach unit to asteroid."; 
    }

        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }
} //CustomIndustrialGrappler


    class CustomMiningCutter extends Laser{
        public ?string $name = "customMiningCutter";
        public int|string|null $displayName = "Mining Cutter";
	public ?string $iconPath = "miningCutter.png";
        public string $animation = "laser";
        public array $animationColor = array(255, 250, 230);
	    
        public string $damageType = "Raking"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Particle"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
        		
        public bool $uninterceptable = false;
        
        public int|float|null $loadingtime = 3;
        public int $priority = 8; //light Raking weapon
        
        public int $raking = 6;
        public int|float $rangePenalty = 1; //-1 per hex
        public array $fireControl = array(0, 1, 2); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 25 ;      }
    } //CustomMiningCutter


class CustomLightSMissileRack extends Weapon{
        public ?string $name = "CustomLightSMissileRack";
        public int|string|null $displayName = "Light S-Missile Rack";
		    public ?string $iconPath = "missile1.png";
        public string $animation = "trail";
        public array $trailColor = array(141, 240, 255);
        public array $animationColor = array(50, 50, 50);

        public bool $useOEW = false; //missile
        public bool $ballistic = true; //missile
        public int|float $range = 15;
        public int $distanceRange = 45;
        public int $ammunition = 20; //limited number of shots	    
        
        public int|float|null $loadingtime = 2; // 1/2 turns
        public int|float $rangePenalty = 0;
        public array $fireControl = array(6, 6, 6); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
		public bool $noOverkill = false; //Ballistic weapon
		public int $priority = 6; //Ballistic weapon
	    
		public int|string|null $firingMode = 'Standard'; //firing mode - just a name essentially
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
             $this->data["Ammunition"] = $this->ammunition;
        }
        
        public function getDamage(?FireOrder $fireOrder): int{
            $dmg = 12;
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
    
        public function setMinDamage(): void{     $this->minDamage = 12;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12;      }
		
		
        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
}//endof CustomLightSMissileRack


class CustomLightSoMissileRack extends CustomLightSMissileRack{
        public ?string $name = "CustomLightSoMissileRack";
        public int|string|null $displayName = "Light SO-Missile Rack";
        public int|float|null $loadingtime = 2; // 1/3 turns
        public array $fireControl = array(5, 5, 5); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
        public int $ammunition = 12; //limited number of shots	    
}//endof CustomLightSoMissileRack


class CustomLightOMissileRack extends CustomLightSMissileRack{
        public ?string $name = "CustomLightOMissileRack";
        public int|string|null $displayName = "Light O-Missile Rack";
        public int|float|null $loadingtime = 3; // 1/3 turns
        public array $fireControl = array(4, 4, 4); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
        public int $ammunition = 8; //limited number of shots	    
}//endof CustomLightOMissileRack





//Grome special shell railguns
//Listed in Customs as these are official options for the Grome.
//However, I did not want these in Matter as they do not adhear the to proper shell limits.
//OLD VERSION OF FULL GROME RAILGUN - REPLACED WITH SHELL AMMO FROM APR 2024 - TO BE DELETED with 'FULL' Variants files
class GromeLgtRailgun extends Weapon{ 
/*Multi-mode weapon based off the EA Laser-Pulse Array code. This fires as:
	Standard light railgun (S): Matter, 1d10+5, -1/hex, +0/+2/+3, 1/2 turns
	Flash shell (F): Plasma (Flash), 1d10+5, -1/hex, +0/+2/+3, 1/2 turns, cost 3
	Heavy shell (H): Matter, 1d10+10, -1/hex, +0/+2/+3, 1/2 turns, cost 6
	Scatter shell (P): Matter (Pulse), 1 shot, max 4, +1/5, -1/hex, -2/+0/+1, 1/2 turns, cost 2
	Note, the light railgun cannot use a long-range shell. */
        public ?string $name = "GromeLgtRailgun";
        public int|string|null $displayName = "Light Railgun";
	    public ?string $iconPath = "LightRailgun.png";
	
	public string $animation = "bolt";
	public array $animationColor = array(250, 250, 190);
		//public $animationArray = array(1=>'trail', 2=>'trail', 3=>'trail', 4=>'trail');	
        //public $animationColorArray = array(1=>array(250, 250, 190), 2=>array(250, 250, 190), 3=>array(250, 250, 190), 4=>array(250, 250, 190));
	/*
        public $animationWidthArray = array(1=>4, 2=>4, 3=>4, 4=>4);
		public $trailColor = array(190, 75, 20); 
        public $trailLength = 3;//not used for Laser animation?...
        public $projectilespeed = 30;//not used for Laser animation?...
        public $animationExplosionScaleArray = array(1=>0.2, 2=>0.4, 3=>0.3, 4=>0.3);
	*/
	
		//actual weapons data
		public array $groupingArray = array(1=>0, 2=>0, 3=>0, 4=>25);
		public int|float $maxpulses = 4; //Pulse mode only
		public array $priorityArray = array(1=>6, 2=>1, 3=>7, 4=>5);
		public array $uninterceptableArray = array(1=>false, 2=>false, 3=>false, 4=>false);
		public array $defaultShotsArray = array(1=>1, 2=>1, 3=>1, 4=>4); 
	
        public array $loadingtimeArray = array(1=>2, 2=>2, 3=>2, 4=>2); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>1, 2=>1, 3=>1, 4=>1);
        public array $fireControlArray = array(1=>array(3, 2, 0), 2=>array(3, 2, 0), 3=>array(3, 2, 0), 4=>array(1, 0, -2)); // fighters, <mediums, <capitals 
		public array $noOverkillArray = array(1=>true, 2=>false, 3=>true, 4=>true);

		public array $firingModes = array(1=>'Standard', 2=>'Flash', 3=>'Heavy', 4=>'Pulse');
		public array $damageTypeArray = array(1=>'Standard', 2=>'Flash', 3=>'Standard', 4=>'Pulse'); //indicates that this weapon does damage in Pulse mode
    	public array $weaponClassArray = array(1=>'Matter', 2=>'Plasma', 3=>'Matter', 4=>'Matter'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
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

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'The Light Railgun has four different shell options.';
			$this->data["Special"] .= '<br>Standard (S): 1d10+5 dmg, -1/hex, +15/+10/+0, 1 per 2 turns.';
			$this->data["Special"] .= '<br>Flash (F): 1d10+5 dmg, Plasma (Flash) - ignores half armor, -1/hex, +15/+10/+0, 1 per 2 turns. ';
			$this->data["Special"] .= '<br>Heavy (H): 1d10+10 dmg, -1/hex, +15/+10/+0, 1 per 2 turns.';
			$this->data["Special"] .= '<br>Pulse (P): 1d6+1 dmg, +1/5, max 4 shots, -1/hex, +5/+0/-10, 1 per 2 turns.';
        } 
	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 1)+5; //Standard shot
				break;
			case 2:
				return Dice::d(10, 1)+5; //Flash
				break;	
			case 3:
				return Dice::d(10, 1)+10; //Heavy
				break;
			case 4:
				return Dice::d(6, 1)+1; //Pulse
				break;	
		}
	return null; }
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 6; //Standard shot
				break;
			case 2:
				$this->minDamage = 6; //Flash
				break;	
			case 3:
				$this->minDamage = 11; //Heavy
				break;
			case 4:
				$this->minDamage = 2; //Pulse
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 15; //Standard shot
				break;
			case 2:
				$this->maxDamage = 15; //Flash
				break;	
			case 3:
				$this->maxDamage = 20; //Heavy
				break;
			case 4:
				$this->maxDamage = 7; //Pulse
				break;			}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}

	//necessary for Pulse mode
        protected function getPulses(int|float|null $turn): int
        {
            return 1;
        }
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}	
	
} //endof class GromeLgtRailgun


//OLD VERSION OF FULL GROME RAILGUN - REPLACED WITH SHELL AMMO FROM APR 2024 - TO BE DELETED with 'FULL' Variants files
class GromeMedRailgun extends Weapon{ 
/*Multi-mode weapon based off the EA Laser-Pulse Array code. This fires as:
	Standard light railgun (S): Matter, 3d10+3, -1/2 hexes, +2/+2/-3, 1/3 turns
	Flash shell (F): Plasma (Flash), 3d10+3, -1/2 hexes, +2/+2/-3, 1/3 turns, cost 6
	Heavy shell (H): Matter, 3d10+13, -1/2 hexes, +2/+2/-3, 1/3 turns, cost 12
	Scatter shell (P): Matter (Pulse), 1d10+3 dmg, 1 shot, max 4, +1/5, -1/2 hexs, +0/+0/-5, 1/3 turns, cost 5
	Long-range shell (L): Matter, 1d10+5, -1/3 hexes, +2/+2/-3, 1/3 turns, cost 2 */
        public ?string $name = "GromeMedRailgun";
        public int|string|null $displayName = "Medium Railgun";
	    public ?string $iconPath = "Railgun.png";
	
	public string $animation = "bolt";
	public array $animationColor = array(250, 250, 190);
		//public $animationArray = array(1=>'trail', 2=>'trail', 3=>'trail', 4=>'trail', 5=>'trail');
        //public $animationColorArray = array(1=>array(250, 250, 190), 2=>array(250, 250, 190), 3=>array(250, 250, 190), 4=>array(250, 250, 190), 5=>array(250, 250, 190));
        /*
	public $animationWidthArray = array(1=>5, 2=>5, 3=>5, 4=>5, 5=>5);
		public $trailColor = array(190, 75, 20); 
        public $trailLength = 3;//not used for Laser animation?...
        public $projectilespeed = 25;//not used for Laser animation?...
        public $animationExplosionScaleArray = array(1=>0.25, 2=>0.45, 3=>0.35, 4=>0.35, 5=>0.2);
	*/
	
		//actual weapons data
		public array $groupingArray = array(1=>0, 2=>0, 3=>0, 4=>25, 5=>0);
		public int|float $maxpulses = 4; //Pulse mode only
		public array $priorityArray = array(1=>7, 2=>1, 3=>7, 4=>5, 5=>6);
		public array $uninterceptableArray = array(1=>false, 2=>false, 3=>false, 4=>false, 5=>false);
		public array $defaultShotsArray = array(1=>1, 2=>1, 3=>1, 4=>4, 5=>1); 
	
        public array $loadingtimeArray = array(1=>3, 2=>3, 3=>3, 4=>3, 5=>3); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.5, 2=>0.5, 3=>0.5, 4=>0.5, 5=>0.33);
        public array $fireControlArray = array(1=>array(-3, 2, 2), 2=>array(-3, 2, 2), 3=>array(-3, 2, 2), 4=>array(-5, 0, 0), 5=>array(-3, 2, 2)); // fighters, <mediums, <capitals 
		public array $noOverkillArray = array(1=>true, 2=>false, 3=>true, 4=>true, 5=>true);
	
		public array $firingModes = array(1=>'Standard', 2=>'Flash', 3=>'Heavy', 4=>'Pulse', 5=>'Long-range');
		public array $damageTypeArray = array(1=>'Standard', 2=>'Flash', 3=>'Standard', 4=>'Pulse', 5=>'Standard'); //indicates that this weapon does damage in Pulse mode
    	public array $weaponClassArray = array(1=>'Matter', 2=>'Plasma', 3=>'Matter', 4=>'Matter', 5=>'Matter'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
			//maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ){
				$maxhealth = 9;
			}
			if ( $powerReq == 0 ){
				$powerReq = 6;
			}
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Five shell types, each firing once per 3 turns (damage, range penalty, fire control):';
			$this->data["Special"] .= '<br> - Standard (S): 3d10+3, -1/2 hexes, -15/+10/+10.';
			$this->data["Special"] .= '<br> - Flash (F): 3d10+3 Plasma (Flash, ignores half armor), -1/2 hexes, -15/+10/+10.';
			$this->data["Special"] .= '<br> - Heavy (H): 3d10+13, -1/2 hexes, -15/+10/+10.';
			$this->data["Special"] .= '<br> - Pulse (P): 1d10+3, +1/5, max 4 shots, -1/2 hexes, -25/+0/+0.';
			$this->data["Special"] .= '<br> - Long-range (L): 1d10+5, -1/3 hexes, -15/+10/+10.';
        } 
	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 3)+3; //Standard shot
				break;
			case 2:
				return Dice::d(10, 3)+3; //Flash
				break;	
			case 3:
				return Dice::d(10, 3)+13; //Heavy
				break;
			case 4:
				return Dice::d(10, 1)+3; //Pulse
				break;	
			case 5:
				return Dice::d(10, 1)+5; //Long-range
				break;			
		}
	return null; }
	
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 6; //Standard shot
				break;
			case 2:
				$this->minDamage = 6; //Flash
				break;	
			case 3:
				$this->minDamage = 16; //Heavy
				break;
			case 4:
				$this->minDamage = 4; //Pulse
				break;	
			case 5:
				$this->minDamage = 6; //Long-range
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 33; //Standard shot
				break;
			case 2:
				$this->maxDamage = 33; //Flash
				break;	
			case 3:
				$this->maxDamage = 43; //Heavy
				break;
			case 4:
				$this->maxDamage = 13; //Pulse
				break;			
			case 5:
				$this->maxDamage = 15; //Long-range
				break;			
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}

	//necessary for Pulse mode
        protected function getPulses(int|float|null $turn): int
        {
            return 1;
        }
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}	
	
} //endof class GromeMedRailgun


//OLD VERSION OF FULL GROME RAILGUN - REPLACED WITH SHELL AMMO FROM APR 2024 - TO BE DELETED with 'FULL' Variants files
class GromeHvyRailgun extends Weapon{ 
/*Multi-mode weapon based off the EA Laser-Pulse Array code. This fires as:
	Standard light railgun (S): Matter, 5d10+7, -1/3 hexes, +2/+2/-3, 1/4 turns
	Flash shell (F): Plasma (Flash), 5d10+7, -1/3 hexes, +2/+2/-3, 1/4 turns, cost 10
	Heavy shell (H): Matter, 5d10+22, -1/3 hexes, +2/+2/-3, 1/4 turns, cost 18
	Scatter shell (P): Matter (Pulse), 1d10+5 dmg, 1 shot, max 6, +1/5, -1/3 hexs, +0/+0/-5, 1/4 turns, cost 10
	Long-range shell (L): Matter, 3d10+3, -1/4 hexes, +2/+2/-3, 1/4 turns, cost 4 
	Ultra long-range shell (U): Matter, 1d10+5, -1/5 hexes, +2/+2/-3, 1/4 turns, cost 6*/
        public ?string $name = "GromeHvyRailgun";
        public int|string|null $displayName = "Heavy Railgun";
	    public ?string $iconPath = "HeavyRailgun.png";
	
	public string $animation = "bolt";
	public array $animationColor = array(250, 250, 190);
	/*
		public $animationArray = array(1=>'trail', 2=>'trail', 3=>'trail', 4=>'trail', 5=>'trail', 6=>'trail');
        public $animationColorArray = array(1=>array(250, 250, 190), 2=>array(250, 250, 190), 3=>array(250, 250, 190), 4=>array(250, 250, 190), 5=>array(250, 250, 190), 6=>array(250, 250, 190));
	
        public $animationWidthArray = array(1=>6, 2=>6, 3=>6, 4=>6, 5=>6, 6=>6);
		public $trailColor = array(190, 75, 20); 
        public $trailLength = 3;//not used for Laser animation?...
        public $projectilespeed = 25;//not used for Laser animation?...
        public $animationExplosionScaleArray = array(1=>0.3, 2=>0.5, 3=>0.4, 4=>0.4, 5=>0.25, 6=>0.2);
	*/
	
		//actual weapons data
		public array $groupingArray = array(1=>0, 2=>0, 3=>0, 4=>25, 5=>0, 6=>0);
		public int|float $maxpulses = 6; //Pulse mode only
		public array $priorityArray = array(1=>7, 2=>1, 3=>7, 4=>5, 5=>7, 6=>6);
		public array $uninterceptableArray = array(1=>false, 2=>false, 3=>false, 4=>false, 5=>false, 6=>false);
		public array $defaultShotsArray = array(1=>1, 2=>1, 3=>1, 4=>5, 5=>1, 6=>1); 
	
        public array $loadingtimeArray = array(1=>4, 2=>4, 3=>4, 4=>4, 5=>4, 6=>4); //mode 1 should be the one with longest loading time
        public array $rangePenaltyArray = array(1=>0.33, 2=>0.33, 3=>0.33, 4=>0.33, 5=>0.25, 6=>0.2);
        public array $fireControlArray = array(1=>array(-3, 2, 2), 2=>array(-3, 2, 2), 3=>array(-3, 2, 2), 4=>array(-5, 0, 0), 5=>array(-3, 2, 2), 6=>array(-3, 2, 2)); // fighters, <mediums, <capitals 
		public array $noOverkillArray = array(1=>true, 2=>false, 3=>true, 4=>true, 5=>true, 6=>true);
	
		public array $firingModes = array(1=>'Standard', 2=>'Flash', 3=>'Heavy', 4=>'Pulse', 5=>'Long-range', 6=>'Ultra long-range');
		public array $damageTypeArray = array(1=>'Standard', 2=>'Flash', 3=>'Standard', 4=>'Pulse', 5=>'Standard', 6=>'Standard'); //indicates that this weapon does damage in Pulse mode
    	public array $weaponClassArray = array(1=>'Matter', 2=>'Plasma', 3=>'Matter', 4=>'Matter', 5=>'Matter', 6=>'Matter'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
	
        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
		//maxhealth and power reqirement are fixed; left option to override with hand-written values
		if ( $maxhealth == 0 ){
		    $maxhealth = 12;
		}
		if ( $powerReq == 0 ){
		    $powerReq = 9;
		}
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Six shell types, each firing once per 4 turns (damage, range penalty, fire control):';
			$this->data["Special"] .= '<br> - Standard (S): 5d10+7, -1/3 hexes, -15/+10/+10.';
			$this->data["Special"] .= '<br> - Flash (F): 5d10+7 Plasma (Flash, ignores half armor), -1/3 hexes, -15/+10/+10.';
			$this->data["Special"] .= '<br> - Heavy (H): 5d10+22, -1/3 hexes, -15/+10/+10.';
			$this->data["Special"] .= '<br> - Pulse (P): 1d10+4, +1/5, max 6 shots, -1/3 hexes, -25/+0/+0.';
			$this->data["Special"] .= '<br> - Long-range (L): 3d10+3, -1/4 hexes, -15/+10/+10.';
			$this->data["Special"] .= '<br> - Ultra long-range (U): 1d10+5, -1/5 hexes, -15/+10/+10.';
        } 
	
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
				return Dice::d(10, 5)+7; //Standard shot
				break;
			case 2:
				return Dice::d(10, 5)+7; //Flash
				break;	
			case 3:
				return Dice::d(10, 5)+22; //Heavy
				break;
			case 4:
				return Dice::d(10, 1)+5; //Pulse
				break;	
			case 5:
				return Dice::d(10, 3)+3; //Long-range
				break;			
			case 6:
				return Dice::d(10, 1)+5; //Ultra long-range
				break;			
		}
	return null; }
	
        public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 12; //Standard shot
				break;
			case 2:
				$this->minDamage = 12; //Flash
				break;	
			case 3:
				$this->minDamage = 27; //Heavy
				break;
			case 4:
				$this->minDamage = 5; //Pulse
				break;	
			case 5:
				$this->minDamage = 12; //Long-range
				break;	
			case 6:
				$this->minDamage = 6; //Ultra long-range
				break;	
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
        public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 57; //Standard shot
				break;
			case 2:
				$this->maxDamage = 57; //Flash
				break;	
			case 3:
				$this->maxDamage = 72; //Heavy
				break;
			case 4:
				$this->maxDamage = 14; //Pulse
				break;			
			case 5:
				$this->maxDamage = 33; //Long-range
				break;			
			case 6:
				$this->maxDamage = 15; //Ultra long-range
				break;			
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}

	//necessary for Pulse mode
        protected function getPulses(int|float|null $turn): int
        {
            return 1;
        }
        protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float
        {
            return floor(($needed - $rolled) / ($this->grouping));
        }
	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}	
	
} //endof class GromeHvyRailgun




/*custom-made light version of official Particle Cutter*/
    class CustomLtParticleCutter extends Raking{
        public ?string $name = "customLtParticleCutter";
        public int|string|null $displayName = "Light Particle Cutter";
	    public ?string $iconPath = "customLtParticleCutter.png";
		public string $animation = "laser";
        public array $animationColor = array(255, 153, 102);
	    
        public array $firingModes = array( 1 => "Sustained");
        
        public string $damageType = "Raking"; 
        public string $weaponClass = "Particle";
		public int $raking = 8; //smaller rake size
        
        // Set to make the weapon start already overloaded.
        public bool $alwaysoverloading = true;
        public ?int $overloadturns = 2;
        public int $extraoverloadshots = 2;
        public ?int $overloadshots = 2;
        public int|float|null $loadingtime = 2;
        public int $priority = 8; //light Raking weapon

        public int|float $rangePenalty = 1; //-1/hex
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals
        private array $sustainedTarget = array(); //To track for next turn which ship was fired at in Sustained Mode and whether it was hit.
        private array $sustainedSystemsHit = array(); //For tracking systems that were hit and how much armour they should be reduced by following turn if hit again. 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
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
 

        public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void {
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
        public function shieldInteractionDamage(BaseShip $target, ?BaseShip $shooter, ?array $pos, int|float|null $turn, ShipSystem $shield, int|float $mod): int|float {
            $toReturn = max(0, $mod);
         
            // Ensure sustainedTarget is set and not an empty array before checking its keys
            if (!empty($this->sustainedTarget) && is_array($this->sustainedTarget) && array_key_exists($target->id, $this->sustainedTarget)) {
                $toReturn = 0;
            }
               
            return $toReturn;
        }

        public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
            if (isset($this->sustainedTarget) && !empty($this->sustainedTarget)) {
                $strippedSystem->sustainedTarget = $this->sustainedTarget;
            }                        			
			return $strippedSystem;
		}    

        public function isOverloadingOnTurn(int|float|null $turn = null): bool{
            return true;
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(6, 8)+8;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 24 ;      }
    } //endof class CustomLtParticleCutter


/*custom-made light version of official Particle Cutter - make it early*/
    class CustomEarlyLtParticleCutter extends CustomLtParticleCutter{
        public ?string $name = "customEarlyLtParticleCutter";
        public int|string|null $displayName = "Early Light Particle Cutter";
	    public ?string $iconPath = "customLtParticleCutter.png";
		
		public int $raking = 6; //smaller rake size
        
        public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(8, 2)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 ;      }
    } //endof class CustomEarlyLtParticleCutter


//Custom weapon requested by Abraxas for his Campaign - Apr 24 - DK
  class GaimPhotonBomb extends Weapon{
        public ?string $name = "GaimPhotonBomb";
        public int|string|null $displayName = "Photon Bomb";
	    public ?string $iconPath = "GaimPhotonBomb.png";
		public string $animation = "laser";
        public array $animationArray = array(1=>"laser", 2=>"bolt");		
        public array $animationColor = array(255, 153, 102);
		public int|float $animationExplosionScale = 0.5; //single hex explosion
			    
        public array $firingModes = array( 1 =>"Razzle", 2 =>"Dazzle");
        
        public string $damageType = "Flash";
        public array $damageTypeArray = array(1=> 'Flash', 2=>'Standard');
                 
        public string $weaponClass = "Particle";
        
        public int|float|null $loadingtime = 1;
        public int $priority = 4;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(4, 0, 0); // fighters, <mediums, <capitals

    	public int|float $range = 0;
    	public array $rangeArray = array(1=>0, 2=>10);
    
    	public int|float $intercept = 2;        
   	 	public bool $hextarget = false; //this weapon is targeted on hex, not unit
   		public array $hextargetArray = array(1=>false, 2=>true);
   		
		protected bool $autoHit = false;//To show 100% hit chance in front end.   			        
   		protected array $autoHitArray = array(1=>false, 2=>true);
   			
		public static $alreadyDazzled = array();
		public static $alreadyRazzled = array();				

        function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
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

        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);        
            $this->data["Special"] = "Can fire in two modes:";
            $this->data["Special"] .= "<br>  Razzle - Deals 12 damage in Flash mode to target, -5% to hit for enemy fighters.";
            $this->data["Special"] .= "<br>  Dazzle - Hex targeted, enemy fighters suffer 50% reduction to Offensive Bonus, and enemy ships have -1 EW next turn.";            
            $this->data["Special"] .= "<br>Only one 'Dazzle' effect can apply to an enemy unit each turn.";
            $this->data["Special"] .= "<br>Intercept rating is doubled against ballistics.";            
		}

	public function getInterceptionMod(?TacGamedata $gamedata, ?FireOrder $fireOrder): int|float{
						
		$interceptMod = parent::getInterceptionMod($gamedata, $fireOrder);		
	    $shooter = $gamedata->getShipById($fireOrder->shooterid);
	    $firingweapon = $shooter->getSystemById($fireOrder->weaponid);		

		if($firingweapon->ballistic) $interceptMod = $interceptMod *2;//Doubly effective against ballistics.		

		return $interceptMod;
	}


	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
	{
		switch($this->firingMode){
			
			case 1:
				parent::calculateHitBase($gamedata, $fireOrder);
				break;
			
			case 2:				
				$fireOrder->needed = 100; //always true
				$fireOrder->updated = true;
				break;
		}
	}


    public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void
    { 
    
    	switch($this->firingMode){
			
			case 1:	
				
				parent::fire($gamedata, $fireOrder);
				break;
						
			case 2://redefined for hex-targeting
				
		        $this->changeFiringMode($fireOrder->firingMode);//changing firing mode may cause other changes, too!
		        $shooter = $gamedata->getShipById($fireOrder->shooterid);

		        $movement = $shooter->getLastTurnMovement($fireOrder->turn);
		        $posLaunch = $movement->position;//at moment of launch!!!
		        //sometimes player does manage to target ship after all..
		        if ($fireOrder->targetid != -1) {
		            $targetship = $gamedata->getShipById($fireOrder->targetid);
		            //insert correct target coordinates: last turns' target position
		            $movement = $targetship->getLastTurnMovement($fireOrder->turn);
		            $fireOrder->x = $movement->position->q;
		            $fireOrder->y = $movement->position->r;
		            $fireOrder->targetid = -1; //correct the error
		        }
		        $target = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
		        $rolled = Dice::d(100);
		        $fireOrder->rolled = $rolled; //...and hit, regardless of value rolled

				$fireOrder->shotshit++;            
				//Affect ships in range
				$affectedUnits = $gamedata->getShipsInDistance($target);
							
				foreach ($affectedUnits as $targetShip) {	
					if (!$targetShip->isDestroyed()) { //no point allocating to destroyed ship		

						if (isset(GaimPhotonBomb::$alreadyDazzled[$targetShip->id])) return; //target already engaged by Dazzle attack
						GaimPhotonBomb::$alreadyDazzled[$targetShip->id] = true; //Mark engaged now.
																
						if (isset($affectedUnits[$targetShip->id])) { //units on target hex! direction damage is coming from: launch hex
							$sourceHex = $posLaunch;
						} else { //other units in range! direction damage is coming from: impact hex
							$sourceHex = $target;
						}
						$this->AOEdamage($targetShip, $shooter, $fireOrder, $sourceHex, 0, $gamedata);													}
				}
		        $fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case.
	        
	        break;
		} 
    } //endof function fire	
	

	public function AOEdamage($target, $shooter, FireOrder $fireOrder, $sourceHex, int $damage, $gamedata): void
	{						
		if ($target instanceOf FighterFlight) {
			$firstFighter = $target->getSampleFighter(); //place effect on the first fighter, even if it's already destroyed - entire flight will be affected!
			$this->onDamagedSystem($target, $firstFighter, 0, 0, $gamedata, $fireOrder);//no actual damage, proceed to apply effects
		}else{//Ships!
			$scanner = $target->getSystemByName("Scanner");//EW always reduced by 1 for ships.			
			$this->onDamagedSystem($target, $scanner, 0, 0, $gamedata, $fireOrder);					
		}	
	}		

	public function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ 

		switch($this->firingMode){
				
			case 1:	
				parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);		
				if ($system->advancedArmor) return; //no additional effect on Advanced Armor		
//				if ($system->hardAdvancedArmor) return; //no additional effect on Hardened Advanced Armor - GTS
				//+1 to dropout roll (in case we want to add later)
				if ($ship instanceof FighterFlight)	{
					$mod = 1;		
					$system->critRollMod += $mod;

					$effectHit = 5;//Reduce Offensive Bonus by 5%
					$allFire = $ship->getAllFireOrders($gamedata->turn);
					
					foreach($allFire as $currFireOrder) {
						if ($currFireOrder->type == 'normal') {
							if ($currFireOrder->rolled > 0) {
							}else{
								if (isset(GaimPhotonBomb::$alreadyRazzled[$ship->id])) return; //target already engaged by Razzle attack
								$currFireOrder->needed -= $effectHit; //$needed works on d100								
							}
						}
					}

					GaimPhotonBomb::$alreadyRazzled[$ship->id] = true; //Mark engaged now.					
  					//place effect on first fighter, even if it's already destroyed!
					$firstFighter = $ship->getSampleFighter();     
					if($firstFighter){
						$crit = new tmphitreduction(-1, $ship->id, $firstFighter->id, 'tmphitreduction', $gamedata->turn, $gamedata->turn); 
						$crit->updated = true;
						$firstFighter->criticals[] =  $crit;
					}								
				} 
				break;	
						
			case 2:	
				if ($system->advancedArmor) return; //no additional effect on Advanced Armor.
//				if ($system->hardAdvancedArmor) return; //no additional effect on Hardened Advanced Armor - GTS
				
					$effectHit = 0; //Initialise.
					$effectHit5 = $effectHit * 5;//For notes only.

					
				if ($ship instanceof FighterFlight){
					$effectHit = round($ship->offensivebonus)/2;//Reduce Offensive Bonus by half.
					$allFire = $ship->getAllFireOrders($gamedata->turn);
					$fireOrder->pubnotes .= " All non-ballistic weapon fire by fighter flight reduced by $effectHit5 percent (does not stack).";					
					foreach($allFire as $currFireOrder) {
						if ($currFireOrder->type == 'normal') {
							if ($currFireOrder->rolled > 0) {
							}else{
								$currFireOrder->needed -= $effectHit *5; //$needed works on d100
							}
						}
					}

  					//place effect on first fighter, even if it's already destroyed!
					$firstFighter = $ship->getSampleFighter();     
						if($firstFighter){
							for($i=1; $i<=$effectHit;$i++){
								$crit = new tmphitreduction(-1, $ship->id, $firstFighter->id, 'tmphitreduction', $gamedata->turn, $gamedata->turn); 
								$crit->updated = true;
								$firstFighter->criticals[] =  $crit;
							}
						}
					}else{ //ship - place effect on Scanner next turn!
						$scanner = $ship->getSystemByName("Scanner");//EW always reduced by 1 for ships.	    
						if($scanner){
							$crit = new OutputReduced1(-1, $ship->id, $scanner->id, 'OutputReduced1', $gamedata->turn+1, $gamedata->turn+1); 
							$crit->updated = true;
							$scanner->criticals[] =  $crit;
							$fireOrder->pubnotes .= " Affected ships have their EW reduced by 1 point next turn (does not stack).";										
						}
					}					
				break;				
			}
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);            
			
	} //endof function onDamagedSystem

        
        public function getDamage(?FireOrder $fireOrder): int|float|null{ 
			switch($this->firingMode){
				case 1:
					return 12;
					break;
				case 2:
					return 0;
					break;	
			}
		return null; }
        public function setMinDamage(): void{ 
			switch($this->firingMode){
				case 1:
					$this->minDamage = 12;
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
					$this->maxDamage = 12;
					break;
				case 2:
					$this->maxDamage = 0;
					break;	
			}
			$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
		}

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->autoHit = $this->autoHit;
            $strippedSystem->autoHitArray = $this->autoHitArray;                          
            return $strippedSystem;
		}


} //endof class GaimPhotonBomb


    //purely a technical test weapon
    class TestLaser extends Laser{
        public ?string $name = "testLaser";
        public int|string|null $displayName = "TEST Laser";
        public string $animation = "laser";
        public array $animationColor = array(255, 58, 31);
        public int $priority = 8;
		public ?string $iconPath = "MultiphasedBeamAccelerator.png";
        
        public int|float|null $loadingtime = 1;
                
        public int|float $rangePenalty = 0.1;
        public array $fireControl = array(5, 5, 5); // fighters, <mediums, <capitals

			public int $raking = 1;
    
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc) {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 2;
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return 5;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 5 ;      }
    } //TestLaser




    class FtrDefenseGun extends Weapon{
        public ?string $name = "FtrDefenseGun";
        public int|string|null $displayName = "Defense Gun";
		public ?string $iconPath = "sentinelPointDefense.png";

        public int|float|null $loadingtime = 1;
        public int $priority = 1; //will never fire anyway except defensively, purely a defensive system
		public bool $autoFireOnly = true; //this weapon cannot be fired by player

        public int|float $rangePenalty = 2; //irrelevant
        public array $fireControl = array(null, null, null); // fighters, <mediums, <capitals

		public int|string|null $firingMode = 'Intercept'; //firing mode - just a name essentially
		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Particle"; //not important really
        
        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);        
            $this->data["Special"] = "Can only fire to intercept ballistics.";            
		}
		
        public bool $ballisticIntercept = true; //can intercept ballistic weapons only
        public int|float $intercept = 4;
        
		function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int{        return 0;   }
        public function setMinDamage(): void{     $this->minDamage = 0 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }

		
	} //end of FtrDefenseGun


// Weapons for the Orieni from The Great Crusade

    class WarLance extends LaserLance{
        public ?string $name = "WarLance";
        public int|string|null $displayName = "War Lance";
        public array $animationColor = array(220, 100, 11);
        public ?string $iconPath = "WarLance.png";

        public int|float|null $loadingtime = 4;

        public int $priority = 7;
        public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

            public array $firingModes = array(
                1 => "Raking",
                2 => "Piercing"
            );
        
            public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
            public array $fireControlArray = array( 1=>array(-5, 3, 4), 2=>array(null,-1,0) ); //Raking and Piercing mode

        public int|float $rangePenalty = 0.5;
        //public $fireControl = array(-5, 3, 3); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 9;
            if ( $powerReq == 0 ) $powerReq = 6;
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 5)+15; }
        public function setMinDamage(): void{ $this->minDamage = 20 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 65 ; }
    }

    class LightLaserLance extends LaserLance{
        public ?string $name = "LightLaserLance";
        public int|string|null $displayName = "Light Laser Lance";
        public array $animationColor = array(220, 100, 11);
        public ?string $iconPath = "LightLaserLance.png";

        public int|float|null $loadingtime = 2;

        public int $priority = 4;
        public array $priorityArray = array(1=>4, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

            public array $firingModes = array(
                1 => "Raking",
                2 => "Piercing"
            );
        
            public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
            public array $fireControlArray = array( 1=>array(-5, 3, 4), 2=>array(null,-1,0) ); //Raking and Piercing mode

        public int|float $rangePenalty = 0.66;
        //public $fireControl = array(-5, 3, 3); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 5;
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+10; }
        public function setMinDamage(): void{ $this->minDamage = 12 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 30 ; }
    }

    class ImpRapidGatling extends Matter{
        public ?string $name = "ImpRapidGatling";
        public int|string|null $displayName = "Improved Gatling Railgun";
        public ?string $iconPath = "rapidGatling.png";

        public int|float $guns = 2;
        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public bool $ballisticIntercept = true;
        public int $priority = 5; //low damage, worth firing early!
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(6, 4, 3); // fighters, <mediums, <capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 2;
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
            $this->data["Special"] .= "Can intercept ballistic weapons only.";
        }
	    
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
    }

    class GaussRifle extends MatterCannon
    {
        public ?string $name = "GaussRifle";
        public int|string|null $displayName = "Gauss Rifle";

        public int|float|null $loadingtime = 2;        
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-6, 3, 4); // fighters, <mediums, <capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 4;
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+15;   }
        public function setMinDamage(): void{     $this->minDamage = 16 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 25 ;      }
    }

    class HeavyGaussRifle extends MatterCannon
    {
        public ?string $name = "HeavyGaussRifle";
        public int|string|null $displayName = "Heavy Gauss Rifle";
        public ?string $iconPath = "HeavyGaussRifle.png";

        public int|float|null $loadingtime = 3;        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(null, 3, 3); // fighters, <mediums, <capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 12;
            if ( $powerReq == 0 ) $powerReq = 5;
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+18;   }
        public function setMinDamage(): void{     $this->minDamage = 21 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 48 ;      }
    }

class OrieniFlakArray extends Weapon{ 
    public ?string $name = "OrieniFlakArray";
    public int|string|null $displayName = "Flak Array";
	public  ?string $iconPath = "FlakArray.png";

	public string $animation = "bolt";
    public array $animationColor = array(255, 250, 230);
//    public $animationExplosionScale = 0.5;
        
    public int|float $guns = 2;
    public int $priority = 1;
    public int|float $intercept = 3;
    public bool $freeintercept = true; //can intercept fire directed at different unit
    public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal
    public int|float|null $loadingtime = 1;
	public bool $canInterceptUninterceptable = true;

    public int|float $rangePenalty = 2;    
    public array $fireControl = array(5, 4, 3); // fighters, <mediums, <capitals 	
	public array $firingModes = array(1=>'Offensive Mode');    
	public string $damageType = 'Flash';    
    public string $weaponClass = 'Matter'; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	    
	protected bool $autoHit = false;//To show 100% hit chance in front end.    
	
    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 3;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Intercepts all shots from an enemy ship automatically if not fired.";
			$this->data["Special"] .= "<br>Will also automatically intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 5 hexes.";
			$this->data["Special"] .= "<br>Can intercept uninterceptable weapons at 50% effectiveness, but not when intercepting for other units.";			
			$this->data["Special"] .= "<br>Offensive mode can target any unit.";			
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
			
	public function canFreeInterceptShot(?TacGamedata $gamedata, ?FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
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

	public function getInterceptionMod(?TacGamedata $gamedata, ?FireOrder $fireOrder): int|float{
		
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
								if($subOrder->targetid == $ship->id){ //Has shooter targeted ship with Flak Cannon e.g. Not free intercept!, if so intercept at 50% effectiveness.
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
		return Dice::d(10, 1)+6; //Offensive mode
				break;	

			case 2:
				return 0; //Manual intercept
				break;
		}
	return null; }
	
    public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 7; //Offensive mode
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
				$this->maxDamage = 16; //Offensive mode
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

}	//endof class OrieniFlakArray




class HvyGraviticBolt extends Gravitic
    {
        public ?string $name = "HvyGraviticBolt";
        public int|string|null $displayName = "Heavy Gravitic Bolt";
        public string $animation = "bolt";
		public ?string $iconPath = "HvyGraviticBolt.png";
        public array $animationColor = array(99, 255, 00);

        public int|bool $boostable = true;
        public $boostEfficiency = 3;
        public ?int $maxBoostLevel = 2;
        public int|float|null $loadingtime = 2;
        public int $curDamage = 12;
        public int $priority = 5;
		
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(0, 2, 4); // fighters, <mediums, <capitals 
        public int|float $intercept = 1;
        
		public string $damageType = 'Standard'; 
    	public string $weaponClass = "Gravitic"; 
	    
		function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 3;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

        public function setSystemDataWindow(int|float|null $turn): void{
	    $this->data["Special"] = "Standard power: 12 damage, intercept -5,  no cooldown";
	    $this->data["Special"] .= "<br>Double power: 16 damage, intercept -10, cooldown 1 turns";
	    $this->data["Special"] .= "<br>Triple power: 20 damage, intercept -15, cooldown 2 turns and forced critical";
        
            switch($this->getBoostLevel($turn)){
                case 0:
                    $this->data["Damage"] = '12';
                    break;
                case 1:
                    $this->data["Damage"] = '16';
                    break;
                case 2:
                    $this->data["Damage"] = '20';
                    break;
                default:
                    $this->data["Damage"] = '12';
                    break;
            }            
            
            $this->curDamage = $this->getCurDamage($turn);
            
            parent::setSystemDataWindow($turn);
        }

        private function getBoostLevel(int|float|string|null $turn): int|float{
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
        
        private function getCurDamage(int|float|string|null $turn): int{
            $dam = 12;
            
            switch($this->getBoostLevel($turn)){
                case 1:
                    $dam = 16;
                    break;
                case 2:
                    $dam = 20;
                    break;
                default:
                    break;
            }            
            
            return $dam;
        }

        public function getInterceptRating(int|float|null $turn): int|float{
            return 1 + $this->getBoostLevel($turn);            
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

	protected function applyCooldown(?TacGamedata $gamedata): void{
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
		
            // If fully boosted: test for possible crit.
            if($currBoostlevel === $this->maxBoostLevel){
            	$this->forceCriticalRoll = true;
            }
		
		$this->applyCooldown($gamedata);
        }
	    
	    // applying cooldown when firing defensively, too

	    public function fireDefensively(?TacGamedata $gamedata, ?FireOrder $interceptedWeapon): void
	    {
		if ($this->firedDefensivelyAlready==0){ //in case of multiple interceptions during one turn - suffer backlash only once
			$this->applyCooldown($gamedata);	
		}
		parent::fireDefensively($gamedata, $interceptedWeapon);
	    }

        public function setTimes(): void{		
                $this->loadingtime = 1;
                $this->turnsloaded = 1;
                $this->normalload = 2;
        }
        
        public function getDamage(?FireOrder $fireOrder): int{        return $this->getCurDamage($fireOrder->turn);   }
        public function setMinDamage(): void{  $this->minDamage = $this->curDamage ;      }
        public function setMaxDamage(): void{  $this->maxDamage = $this->curDamage ;      }

    }//endof HvyGraviticBolt

    class BoltRailgun extends Matter{
        public ?string $name = "BoltRailgun";
        public int|string|null $displayName = "Bolt Railgun";
        public ?string $iconPath = "rapidGatling.png";

        public int|float $guns = 1;
        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public bool $ballisticIntercept = true;
        public int $priority = 4; //low damage, worth firing early!
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 1, 0); // fighters, <mediums, <capitals 

		function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
            $this->data["Special"] .= "Can intercept ballistic weapons only.";
        }
	    
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 1)+1;   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 7 ;      }
    }

    class EarlyParticleCannon extends ParticleCannon{
        public ?string $name = "EarlyParticleCannon";
        public int|string|null $displayName = "Early Particle Cannon";
	    
        public array $fireControl = array(0, 2, 3); // fighters, <mediums, <capitals

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 7;
            if ( $powerReq == 0 ) $powerReq = 6;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 12 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30 ;      }
    }

    class LightParticleGun extends StdParticleBeam{
        public ?string $name = "LightParticleGun";
        public int|string|null $displayName = "Light Particle Gun";
        public ?string $iconPath = "lightParticleBeamShip.png";

        public int $priority = 3;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 1, 0); // fighters, <mediums, <capitals

		function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
    }

    class ChargedParticleGun extends StdParticleBeam{
        public ?string $name = "ChargedParticleGun";
        public int|string|null $displayName = "Charged Particle Gun";
        public ?string $iconPath = "lightParticleBeamShip.png";

        public int $priority = 3;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 1, 1); // fighters, <mediums, <capitals

		function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 11 ;      }
    }

    class InterceptorArray extends Interdictor{
        public ?string $name = "InterceptorArray";
        public int|string|null $displayName = "Interceptor Array";
		public ?string $iconPath = "Interdictor.png";

        public int|float $intercept = 3;

		public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "May intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 3 hexes.";
            $this->data["Special"] .= "<br>Only one interdictor can be applied to any incoming shot, including ballistics.";
        }
                
        function __construct(int $armour, int $maxhealth, int $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

    }  // end of class Interdictor

    class HvyPlasmaGunFtr extends Weapon{  
        public ?string $name = "HvyPlasmaGunFtr";
        public int|string|null $displayName = "Heavy Plasma Gun";

	    public int $rof = 1;
        public int|float $intercept = 2;
        
        public int|float|null $loadingtime = 1;
		public int $priority = 6;//VERY large fighter weapon
        
        public int|float $rangePenalty = 1.5;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 
        public string $damageType = "Standard";
        public string $weaponClass = "Plasma"; 

        function __construct(int $startArc, int $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3,3)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 9 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 15 /*- $this->dp*/;      }

    }

    class FusionGun extends FusionCannon{
        public ?string $name = "FusionGun";
        public int|string|null $displayName = "Fusion Gun";

        public int|float $rangePenalty = 1.5;
        public array $fireControl = array(3, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 5;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+7;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 17 ;      }
        
    }

    class HeavySlugCannon extends Matter{
        public ?string $name = "HeavySlugCannon";
        public int|string|null $displayName = "Heavy Slug Cannon";
        public ?string $iconPath = "rapidGatling.png";

        public int|float $guns = 2;
        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public bool $ballisticIntercept = true;
        public int $priority = 3; //low damage, worth firing early!
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 1, 0); // fighters, <mediums, <capitals 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
            $this->data["Special"] .= "Can intercept ballistic weapons only.";
        }
	    
        public function getDamage(?FireOrder $fireOrder): int{        return 4;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 4 ;      }
    }

    class AttackLaser extends Laser{
        public ?string $name = "AttackLaser";
        public int|string|null $displayName = "Attack Laser";
        public ?string $iconPath = "defenseLaser.png";

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int $priority = 3; //low damage, worth firing early!
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(4, 2, 2); // fighters, <mediums, <capitals 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 2;
            if ( $powerReq == 0 ) $powerReq = 1;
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
	    
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 13 ;      }
		
    }


//Weapon for Joe's Campaign
    class MolecularSlicerBeamA extends MolecularSlicerBeamL{
		public ?string $name = "MolecularSlicerBeamA";
        public int|string|null $displayName = "Advanced Slicer Beam";
		public ?string $iconPath = "MolecularSlicerBeamA.png";		   
    	public int|float $animationExplosionScale = 0.3; //Manually set, as high-strength of Slicer makes split shots a little too large.		
        public array $firingModes = array(1=>'Piercing', 2 =>'Piercing');        
	    public int $modeLetters = 1;	
        public int|float $rangePenalty = 0.33;//-1/3 hexes
        public array $fireControl = array(0, 2, 4); // fighters, <=mediums, <=capitals 
        public array $fireControlArray = array(1=>array(0,2,4), 2=>array(0, 2, 4));
		public int $priority = 2;//primary mode being Piercing! otherwise heavy Raking weapon - with armor-ignoring 
		public array $priorityArray = array(1=>2, 2=>3);        

//		public $raking = 15;
        public int|float $intercept = 2;
        public string $damageType = "Piercing"; 
        public string $weaponClass = "Molecular"; 
        public array $startArcArray = array(); 
        public array $endArcArray = array();        
        public bool $splitArcs = false; //two arcs live at once when the ctor is given a second pair - see Weapon::$startArcArray
        
        //New variables to allow sweeping split shots.
        public int $maxVariableShots = 16; //Default value, will be amended in front end anyway.
		public bool $canSplitShots = true; //Allows weapon to split shots.
        public array $canSplitShotsArray = array(1=>true, 2=>true);        
	    protected bool $multiModeSplit = true; //Can split shots across different modes
		public bool $specialHitChanceCalculation	= true;	 //To update targeting tooltip in Front End
        //Only the pool tables (and the mode-2 cap in getEffectiveTurnsLoaded) differ from the
        //Light Slicer - the dice/set-damage allocation, clamping and self-interception logic
        //all live on MolecularSlicerBeamL (molecular.php).
        protected array $maxDiceArray = array(1 => 8, 2 => 12, 3 => 16);
        protected array $setDamageArray = array(1 => 12, 2 => 24, 3 => 36);


		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 15;
            if ( $powerReq == 0 ) $powerReq = 15;     
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		//if charged for 3 turns and mode is Piercing - set doOverkill; otherwise unset it
		public function changeFiringMode(int|string|null $newMode): void{
			parent::changeFiringMode($newMode); 
			if (($this->turnsloaded >=3) && $this->firingMode ==1){                
				$this->doOverkill=true;
			}else{
				$this->doOverkill=true;
			}				
		}
	    
		public function setSystemDataWindow(int|float|null $turn): void{			
			parent::setSystemDataWindow($turn);                 
			$this->data["Special"] = "Uninterceptable. Ignores armor. Always fires in Piercing (standard) mode, with overkill.";
			$this->data["Special"] .= "<br>Split fire: may divide d10 dice and set damage freely between several targets; each shot after the first is -5% to hit, cumulative.";
			$this->data["Special"] .= "<br>Can fire accelerated for less damage:";
			$this->data["Special"] .= "<br> - 1 turn: 8d10+12";
			$this->data["Special"] .= "<br> - 2 turns: 12d10+24";
			$this->data["Special"] .= "<br> - 3 turns: 16d10+36";
			$this->data["Special"] .= "<br>Self-intercept: spend 1d10 dice, or " . $this->setDamageBlock . " set damage, for -10 intercept (cumulative, no degradation). Each one also adds a shot the Slicer may intercept and raises the total intercepted.";
        }

        /* Mode 2 is capped at two turns' output (as on the Heavy Slicer this was derived
         * from). One override carries that into both pools and the legacy fallback. */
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
                    $this->minDamage = 12+24 ;  
                    break;
                default:
                    $this->minDamage = 16+36 ;  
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
                    $this->maxDamage = 120+24 ;  
                    break;
                default:
                    $this->maxDamage = 160+36 ;  
                    break;
            }
		}


    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();    
        $strippedSystem->multiModeSplit = $this->multiModeSplit;
        $strippedSystem->splitArcs = $this->splitArcs;        						                                        
        return $strippedSystem;
	}	        
		
	}//endof class MolecularSlicerBeamA


?>
