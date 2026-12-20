<?php declare(strict_types=1);

    class Raking extends Weapon{
        public int $raking = 10; //rake size
        public int $priority = 8;
        public string $damageType = "Raking"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
        //public $animationExplosionScale = 0.5; //appropriate for heavy Raking weapons
        
        public array $firingModes = array( 1 => "Raking");
        
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			if ($this->raking != 10) {//inform about non-standard rake size
				$this->data["Special"] = "Does ".$this->raking." damage per rake.";
			}
		}	    
        
        
    } //endof class Raking
    

    class Laser extends Raking{
        public bool $uninterceptable = true;
				
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            }	    
            $this->data["Special"] .= "Uninterceptable.";
            if($this->overloadable){
            	$this->data["Special"] .= "<br>Can be overcharged during Initial Orders to fire in Sustained mode AFTER a full recharge cycle.";
                $this->data["Special"] .= '<br>When firing in Sustained mode, if the first shot hits, the next turns shot will hit the same target automatically.';
                $this->data["Special"] .= '<br>Subsequent Sustained shots ignore any armour/shields that have applied to first shot.';                             
            } 
		}
    }


    class HeavyLaser extends Laser{
        public ?string $name = "heavyLaser";
        public int|string|null $displayName = "Heavy Laser";
        public string $animation = "laser";
        public array $animationColor = array(230, 0, 0);
        //public $animationExplosionScale = 0.5;
        //public $animationWidth = 4;
        //public $animationWidth2 = 0.2;

        public int|float|null $loadingtime = 4;
        public bool $overloadable = true;
        public int $extraoverloadshots = 2;

        public int $raking = 10;
        public int $priority = 7;
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-4, 2, 3); // fighters, <mediums, <capitals 

        private array $sustainedTarget = array(); //To track for next turn which ship was fired at in Sustained Mode and whether it was hit.
        private array $sustainedSystemsHit = array(); //For tracking systems that were hit and how much armour they should be reduced by following turn if hit again.         
    
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
/*
        public function setSystemDataWindow($turn){			
            parent::setSystemDataWindow($turn);        
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
*/        
                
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

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+20;   }
        public function setMinDamage(): void{     $this->minDamage = 24 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 60 ;      }       
        
    }


    
    class MediumLaser extends Laser{        
        public ?string $name = "mediumLaser";
        public int|string|null $displayName = "Medium Laser";
        public string $animation = "laser";
        //public $animationColor = array(255, 79, 15);
        public array $animationColor = array(179, 45, 0); //same as Heavy Laser
        //public $animationExplosionScale = 0.4;
        //public $animationWidth = 3;
        //public $animationWidth2 = 0.3;
        public int $priority = 8;
        
        public int|float|null $loadingtime = 3;
        
        public int $raking = 10;
        
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-3, 2, 3); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 15 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 42 ;      }    
    }

    
    class LightLaser extends Laser{
        public ?string $name = "lightLaser";
        public int|string|null $displayName = "Light Laser";
        public string $animation = "laser";
        //public $animationColor = array(255, 79, 15);
        public array $animationColor = array(179, 45, 0);  //same as heavy laser
        //public $animationExplosionScale = 0.3;
        //public $animationWidth = 2;
        //public $animationWidth2 = 0.2;
        
        public int|float|null $loadingtime = 2;
        public int $priority = 8;
        
        public int $raking = 10;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(-2, 1, 2); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+7;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 27 ;      }
    }
    

    class BattleLaser extends Laser{
        public ?string $name = "battleLaser";
        public int|string|null $displayName = "Battle Laser";
        public string $animation = "laser";
        public array $animationColor = array(255, 58, 31);

        public array $startArcArray = array(); 
        public array $endArcArray = array();        
        public bool $splitArcs = false; //two arcs live at once when the ctor is given a second pair - see Weapon::$startArcArray
		
        //public $animationExplosionScale = 0.45;
        //public $animationWidth = 4;
        //public $animationWidth2 = 0.2;
        
        public int|float|null $loadingtime = 3;

        public int $raking = 10;
        public int $priority = 7;
        public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!
        
        public array $firingModes = array(
            1 => "Raking",
            2 => "Piercing"
        );
        
        public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
        //public $damageType = $this->damageTypeArray[1]; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
        
        
        
                
        public int|float $rangePenalty = 0.25; //-1/4 hexes
		public array $fireControl = array(-3, 3, 4);
        public array $fireControlArray = array( 1=>array(-3, 3, 4), 2=>array(null,-1,0) ); //Raking and Piercing mode
    
/*
        function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 6;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
*/

		function __construct(int $armour, int $maxhealth, int $powerReq, int|float $startArc, int|float $endArc, ?int $startArc2 = null, ?int $endArc2 = null){           			
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 6;     

            if($startArc2 !== null || $endArc2 !== null){      
                $this->startArcArray[0] = $startArc; //Set rear arcs manually
                $this->endArcArray[0] = $endArc; 
                $this->startArcArray[1] = $startArc2;
                $this->endArcArray[1] = $endArc2; 
                $this->splitArcs = true;                          
            }                                   
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function stripForJson(): stdClass {
			$strippedSystem = parent::stripForJson();    
			$strippedSystem->splitArcs = $this->splitArcs;        						                                        
			return $strippedSystem;
		}	            

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.';
			$this->data["Special"] .= '<br>Can also fire in Piercing Mode.';			
		}
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 16 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 52 ;      }
        
    } //endof class BattleLaser


    
    class AssaultLaser extends Laser{
        public ?string $name = "assaultLaser";
        public int|string|null $displayName = "Assault Laser";
        public string $animation = "laser";
        public array $animationColor = array(255, 58, 31);//same as Battle Laser
        //public $animationExplosionScale = 0.3;
        //public $animationWidth = 3;
        //public $animationWidth2 = 0.35;
        public int $priority = 8;
        
        public int|float|null $loadingtime = 2;
                
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-4, 3, 3); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 34 ;      }
    }

//CUSTOM weapon
    class HvyAssaultLaser extends Laser{        
        public ?string $name = "HvyAssaultLaser";
        public int|string|null $displayName = "Heavy Assault Laser";
        public string $animation = "laser";
        public array $animationColor = array(255, 58, 31);//same as Assault Laser
        public int|float $animationExplosionScale = 0.35;
        
        public int|float|null $loadingtime = 3;
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-4, 3, 3); // fighters, <mediums, <capitals 
    
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
	    //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 8;
            }
            if ( $powerReq == 0 ){
                $powerReq = 62;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
		}

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 5)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 54 ;      }

    }    

//CUSTOM weapon
    class AdvancedAssaultLaser extends Laser{        
        public ?string $name = "advancedAssaultLaser";
        public int|string|null $displayName = "Advanced Assault Laser";
        public string $animation = "laser";
        public array $animationColor = array(255, 58, 31);//same as Assault Laser
        //public $animationColor = array(255, 11, 115);
        //public $animationWidth = 4;
        //public $animationWidth2 = 0.4;
        public int|float $animationExplosionScale = 0.35;
        
        public int|float|null $loadingtime = 2;
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-3, 4, 4); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 13 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40 ;      }
    }
    

    class NeutronLaser extends Laser{
            public ?string $name = "neutronLaser";
            public int|string|null $displayName = "Neutron Laser";
            public string $animation = "laser";
            public array $animationColor = array(175, 225, 175);
            //public $animationWidth = 4;
            //public $animationWidth2 = 0.4;
            //public $animationExplosionScale = 0.5;

            public int|float|null $loadingtime = 3;
            public bool $overloadable = true;

            public int $priority = 7;
            public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

            public array $firingModes = array(
                1 => "Raking",
                2 => "Piercing"
            );
        
            public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
            public array $fireControlArray = array( 1=>array(1, 4, 4), 2=>array(null,0,0) ); //Raking and Piercing mode
        
            public int $extraoverloadshots = 2;        
            public array $extraoverloadshotsArray = array(1=>2, 2=>0); //extra shots from overload are relevant only for Raking mode!

            public int|float $rangePenalty = 0.25;

            private array $sustainedTarget = array(); //To track for next turn which ship was fired at in Sustained Mode and whether it was hit.
            private array $sustainedSystemsHit = array(); //For tracking systems that were hit and how much armour they should be reduced by following turn if hit again.             

            function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
            }

            public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
                $this->data["Special"] = 'Uninterceptable.';
                $this->data["Special"] .= '<br>Can also fire in Piercing Mode.';
                $this->data["Special"] .= "<br>Can be overcharged during Initial Orders to fire in Sustained mode AFTER a full recharge cycle.";
                $this->data["Special"] .= '<br>When firing in Sustained mode, if the first shot hits, the next turns shot will hit the same target automatically.';
                $this->data["Special"] .= '<br>Subsequent Sustained shots ignore any armour/shields that have applied to first shot.';   			
            }

            public function calculateHitBase(TacGamedata $gamedata, FireOrder $fireOrder): void {
                //Check if this is a Sustained weapon firing, and therefore possible automatic hit. 
                // We only care if the overloaded weapon fired last turn and therefore has a targetid stored in sustainedTarget variable.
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


            public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 4)+15; }
            public function setMinDamage(): void{ $this->minDamage = 19 ; }
            public function setMaxDamage(): void{ $this->maxDamage = 55 ; }
    }



    class ImprovedNeutronLaser extends Laser{
        public ?string $name = "improvedNeutronLaser";
        public int|string|null $displayName = "Improved Neutron Laser";
        public ?string $iconPath = "neutronLaser.png";
        public string $animation = "laser";
        public array $animationColor = array(175, 225, 175);
        //public $animationWidth = 5;
        //public $animationWidth2 = 0.5;
        //public $animationExplosionScale = 0.5;

        public int|float|null $loadingtime = 3;
        public bool $overloadable = true;
        public int $priority = 7;
        public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

        private array $sustainedTarget = array(); //To track for next turn which ship was fired at in Sustained Mode and whether it was hit.
        private array $sustainedSystemsHit = array(); //For tracking systems that were hit and how much armour they should be reduced by following turn if hit again. 

            public array $firingModes = array(
                1 => "Raking",
                2 => "Piercing"
            );
        
        public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
        public array $fireControlArray = array( 1=>array(1, 4, 5), 2=>array(null,0,1) ); //Raking and Piercing mode
        
        public int $extraoverloadshots = 3; //3 turns firing in sustained mode.       
        public array $extraoverloadshotsArray = array(1=>3, 2=>0); //extra shots from overload are relevant only for Raking mode!

        public int|float $rangePenalty = 0.25;

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.';
			$this->data["Special"] .= '<br>Can also fire in Piercing Mode.';
            $this->data["Special"] .= "<br>Can be overcharged during Initial Orders to fire in Sustained mode AFTER a full recharge cycle.";
            $this->data["Special"] .= '<br>When firing in Sustained mode, if the first shot hits, the next turns shot will hit the same target automatically.';
            $this->data["Special"] .= '<br>Subsequent Sustained shots ignore any armour/shields that have applied to first shot(s).';   		
		}

        public function calculateHitBase(TacGamedata $gamedata, FireOrder $fireOrder): void {
            //Check if this is a Sustained weapon firing, and therefore possible automatic hit. 
            // We only care if the overloaded weapon fired last turn and therefore has a targetid stored in sustainedTarget variable.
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
                if ($currNote->turn == $gamedata->turn - 1) { // Get target, if hit with latest shot and systems hit from last turn.               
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
                if ($currNote->turn == $gamedata->turn - 2) { // Can Sustain for 3 turns, look at last two turn’s notes for systems hit. 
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

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 4)+18; }
        public function setMinDamage(): void{ $this->minDamage = 22 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 58; }
    }

   
    class PowerLaser extends NeutronLaser{
            public ?string $name = "PowerLaser";
            public int|string|null $displayName = "Power Laser";
            public string $animation = "laser";
            public array $animationColor = array(255, 255, 0);

            public int|float|null $loadingtime = 2;
            public int $raking = 15;

            public int $priority = 7;
            public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

            public array $firingModes = array(
                1 => "Raking",
                2 => "Piercing"
            );
        
            public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
            public array $fireControlArray = array( 1=>array(4, 5, 6), 2=>array(null,1,2) ); //Raking and Piercing mode
        
            public int|float $rangePenalty = 0.25;

            public bool $overloadable = true;
        
            public int $extraoverloadshots = 2;        
            public array $extraoverloadshotsArray = array(1=>2, 2=>0); //extra shots from overload are relevant only for Raking mode!

            private array $sustainedTarget = array(); //To track for next turn which ship was fired at in Sustained Mode and whether it was hit.
            private array $sustainedSystemsHit = array(); //For tracking systems that were hit and how much armour they should be reduced by following turn if hit again.             
           

            function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
                if ( $maxhealth == 0 ){
                    $maxhealth = 15;
                }
                if ( $powerReq == 0 ){
                    $powerReq = 7; 
                }                   
                parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
            }


            public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
                $this->data["Special"] = 'Uninterceptable. Can fire in Piercing mode.';
				$this->data["Special"] .= "<br>" . $this->raking . "-point rakes.";
                $this->data["Special"] .= "<br>Sustained: overcharge in Initial Orders to fire in Sustained mode AFTER a full recharge cycle.";
                $this->data["Special"] .= '<br>If the first Sustained shot hits, next turn\'s shot hits the same target automatically, ignoring armour/shields already applied to the first.';
            }

            public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 8)+18; }
            public function setMinDamage(): void{ $this->minDamage = 26 ; }
            public function setMaxDamage(): void{ $this->maxDamage = 98 ; }
    }    


    class MedPowerLaser extends NeutronLaser{
            public ?string $name = "MedPowerLaser";
            public int|string|null $displayName = "Medium Power Laser";
            public string $animation = "laser";
            public array $animationColor = array(255, 255, 0);

            public int|float|null $loadingtime = 2;
            public int $raking = 15;
            public int $priority = 5;
            public array $priorityArray = array(1=>5, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

            public array $firingModes = array(
                1 => "Raking",
                2 => "Piercing"
            );
        
            public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
            public array $fireControlArray = array( 1=>array(3, 4, 5), 2=>array(null,0,1) ); //Raking and Piercing mode
        
            public int|float $rangePenalty = 0.25;
           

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


            public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
                $this->data["Special"] = 'Uninterceptable. Can fire in Piercing mode.';
				$this->data["Special"] .= "<br>" . $this->raking . "-point rakes.";
                $this->data["Special"] .= "<br>Sustained: overcharge in Initial Orders to fire in Sustained mode AFTER a full recharge cycle.";
                $this->data["Special"] .= '<br>If the first Sustained shot hits, next turn\'s shot hits the same target automatically, ignoring armour/shields already applied to the first.';
            }

            public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 4)+10; }
            public function setMinDamage(): void{ $this->minDamage = 14 ; }
            public function setMaxDamage(): void{ $this->maxDamage = 50 ; }
    }    


    class LaserLance extends HeavyLaser{

        public ?string $name = "laserLance";
        public int|string|null $displayName = "Laser Lance";
        public string $animation = "laser";
        public array $animationColor = array(220, 100, 11);
        //public $animationWidth = 3;
        // public $animationWidth2 = 0.3;
        //public $animationExplosionScale = 0.35;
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
            public array $fireControlArray = array( 1=>array(-5, 3, 3), 2=>array(null,-1,-1) ); //Raking and Piercing mode

        public int|float $rangePenalty = 0.5;
        //public $fireControl = array(-5, 3, 3); // fighters, <mediums, <capitals

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 3)+6; }
        public function setMinDamage(): void{ $this->minDamage = 9 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 36 ; }
        }


    class HeavyLaserLance extends LaserLance{
        public ?string $name = "heavyLaserLance";
        public int|string|null $displayName = "Heavy Laser Lance";
        public array $animationColor = array(220, 100, 11);
        //public $animationWidth = 4;
        //public $animationWidth2 = 0.6;
        //public $animationExplosionScale = 0.45;

        public int|float|null $loadingtime = 4;

        public int $priority = 7;
        public array $priorityArray = array(1=>7, 2=>2); //Piercing shots go early, to do damage while sections aren't detroyed yet!

            public array $firingModes = array(
                1 => "Raking",
                2 => "Piercing"
            );
        
            public array $damageTypeArray=array(1=>'Raking', 2=>'Piercing');
            public array $fireControlArray = array( 1=>array(-5, 3, 3), 2=>array(null,-1,-1) ); //Raking and Piercing mode

        public int|float $rangePenalty = 0.5;
        //public $fireControl = array(-5, 3, 3); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 4)+10; }
        public function setMinDamage(): void{ $this->minDamage = 14 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 50 ; }
    }



    class TacLaser extends Laser{
        public ?string $name = "tacLaser";
        public int|string|null $displayName = "Tactical Laser";
        public string $animation = "laser";
        //public $animationColor = array(220, 60, 120);
        public array $animationColor = array(235, 30, 30); //let's make it similar to Battle Laser but less intense
        //public $animationWidth = 3;
        //public $animationWidth2 = 0.2;
        //public $animationExplosionScale = 0.25;
        public int $priority = 8;

        public int|float|null $loadingtime = 2;

        public int $raking = 10;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-5, 1, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+8; }
        public function setMinDamage(): void{ $this->minDamage = 10 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 28 ; }
    }


class CustomStrikeLaser extends Weapon{
    /*actually StrikeLaser is official weapon, but as Custom version was already in wider use - class name was retained*/
        public ?string $name = "customStrikeLaser";
        public int|string|null $displayName = "Strike Laser";
	    public ?string $iconPath = "customStrikeLaser.png";
		
        //public $animation = "laser";
		public string $animation = "bolt";//a bolt, not a beam
        public array $animationColor = array(255, 30, 30);
        //public $animationExplosionScale = 0.4;
		
        public array $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals
        public int $priority = 6; //heavy Standard weapon    
        public int|float|null $loadingtime = 3;
        public int|float $rangePenalty = 0.5; //-1/2 hexes
		
        public bool $uninterceptable = true;
	    public string $damageType = 'Standard'; 
    	public string $weaponClass = "Laser"; 


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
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

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+8; }
        public function setMinDamage(): void{ $this->minDamage = 10 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 28 ; }
}//CustomStrikeLaser




    class ImperialLaser extends Laser{
        public ?string $name = "imperialLaser";
        public int|string|null $displayName = "Imperial Laser";
        public string $animation = "laser";
        //public $animationColor = array(172, 0, 230);		
        public array $animationColor = array(235, 30, 30); //let's make it similar to Battle Laser but less intense
        //public $animationExplosionScale = 0.45;
        //public $animationWidth = 5;
        //public $animationWidth2 = 0.5;
		
        public int $priority = 7;

        public int|float|null $loadingtime = 4;

        public int $raking = 10;

        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-5, 2, 3); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 4)+8; }
        public function setMinDamage(): void{ $this->minDamage = 12 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 48 ; }
    }




    class BlastLaser extends Weapon{
        public ?string $name = "BlastLaser";
        public int|string|null $displayName = "Blast Laser";
        public ?string $iconPath = "improvedBlastLaser.png"; //can have the same icon all right
		
        public array $animationColor = array(255, 50, 50);
        public string $animation = "bolt"; //a bolt, not beam
        //public $animationExplosionScale = 0.5;
        //public $projectilespeed = 17;
        //public $animationWidth = 25;
        //public $trailLength = 25;
        public int $priority = 6; //heavy Standard weapons
		
		public bool $noPrimaryHits = true;//cannot penetrate to PRIMARY on outer hits
        public int|float|null $loadingtime = 3;

        public int|float $rangePenalty = 0.33; //-1/3 hexes
        public array $fireControl = array(0, 2, 4); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";		
		
        public bool $uninterceptable = true;
        
        

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 5;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.'; 
			$this->data["Special"] .= '<br>Cannot penetrate to PRIMARY when hitting outer section.';
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+14; }
        public function setMinDamage(): void{ $this->minDamage = 16 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 34 ; }

    } //endof class BlastLaser


    class ImprovedBlastLaser extends Weapon{
        public ?string $name = "improvedBlastLaser";
        public int|string|null $displayName = "Improved Blast Laser";
        public ?string $iconPath = "improvedBlastLaser.png";
		
        public array $animationColor = array(255, 50, 50);
        public string $animation = "beam"; //a bolt, not beam
        //public $animationExplosionScale = 0.6;
        //public $projectilespeed = 17;
        //public $animationWidth = 30;
        //public $trailLength = 30;
		
        public int $priority = 6; //heavy Standard weapons
		
		public bool $noPrimaryHits = true;//cannot penetrate to PRIMARY on outer hits
        public int|float|null $loadingtime = 3;


        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-1, 3, 5); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
        public string $weaponClass = "Laser";
        
        public bool $uninterceptable = true;
        

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 10;
            if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.';
			$this->data["Special"] .= '<br>Cannot penetrate to PRIMARY when hitting outer section.';
		}

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 3)+14; }
        public function setMinDamage(): void{ $this->minDamage = 17 ; }
        public function setMaxDamage(): void{ $this->maxDamage = 44 ; }

    } //endof class ImprovedBlastLaser




    class CombatLaser extends Laser{
        /*Abbai variant of Battle Laser - always piercing*/
        public ?string $name = "CombatLaser";
        public int|string|null $displayName = "Combat Laser";        
	    public ?string $iconPath = "battleLaser.png";
		
        public string $animation = "laser";
        public array $animationColor = array(255, 70, 45);//same as Battle Laser, but a touch more intense
        //public $animationExplosionScale = 0.45;
        //public $animationWidth = 3;
        //public $animationWidth2 = 0.2;
        
        public int|float|null $loadingtime = 3;

        public int $raking = 10;
        public int $priority = 2; //Piercing shots go early, to do damage while sections aren't detroyed yet!
        
        public array $firingModes = array(
            1 => "Piercing"
        );
        public string $damageType = 'Piercing';
        public string $weaponClass = "Laser"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
        
                
        public int|float $rangePenalty = 0.33; //-1/3 hexes
        public array $fireControl = array(-2, 3, 3); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 7;
            }
            if ( $powerReq == 0 ){
                $powerReq = 7;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{
			return Dice::d(10, 3)+20;   
		}
        public function setMinDamage(): void{     $this->minDamage = 23 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 50 ;      }
        
    } //endof class CombatLaser





    class LaserCutter extends Laser{
        /*Abbai weapon*/
        public ?string $name = "LaserCutter";
        public int|string|null $displayName = "Laser Cutter";  
	    public ?string $iconPath = "graviticCutter.png";
	    
        public string $animation = "laser";
		//public $animationColor = array(255, 91, 91);
        public array $animationColor = array(200, 45, 0); //let's make it similar to regular Laser line, but less intense
        //public $animationExplosionScale = 0.35;
        //public $animationWidth = 3;
        //public $animationWidth2 = 0.3;
		
        public int $priority = 8;
        
        public int|float|null $loadingtime = 3;
        
        public int $raking = 6;
        
        public int|float $rangePenalty = 0.5; //-1/2 hexes
        public array $fireControl = array(-2, 1, 2); // fighters, <mediums, <capitals 
    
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 4)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 42 ;      }
    } //endof class LaserCutter


/*Torata weapon*/
class LaserAccelerator extends Laser{
		public ?string $name = "LaserAccelerator";
        public int|string|null $displayName = "Laser Accelerator";
        public ?string $iconPath = "LaserAccelerator.png";
        public string $animation = "laser";
        //public $animationColor = array(230, 0, 0);
        public array $animationColor = array(179, 45, 0); //same as heavy laser
        //public $animationExplosionScale = 0.5;
		//public $animationWidth = 4;
		//public $animationWidth2 = 0.2;
        
        public int|float|null $loadingtime = 2;
		public int|float|null $normalload = 4;
		public int $raking = 10;
		public int $priority = 7; //heavy Raking	
		
        public int|float $rangePenalty = 0.33; //-1 per 3 hexes
        public array $fireControl = array(0, 2, 2);

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 7;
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
			$this->data["Special"] .= "Can fire at accelerated RoF for less damage:";  
			$this->data["Special"] .= "<br> - 1 per 2 turns: 2d10+6"; 
			$this->data["Special"] .= "<br> - 1 per 3 turns: 3d10+10"; 
			$this->data["Special"] .= "<br> - 1 per 4 turns: 4d10+16"; 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->turnsloaded){
            	case 0:
            	case 1: 
            	case 2:
                	return Dice::d(10,2)+6;
					break;
            	case 3:
            	   	return Dice::d(10,3)+10;
					break;
			    default:
			    	return Dice::d(10,4)+16;
					break;			
        	}
		return null; }

        public function setMinDamage(): void{
            switch($this->turnsloaded){
            	case 1:
            	case 2:
                    $this->minDamage = 8 ;
                    break;
                case 3:
                    $this->minDamage = 13 ;  
                    break;
                default:
                    $this->minDamage = 20 ;  
                    break;
            }
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                case 2:
                    $this->maxDamage = 26 ;
                    break;
                case 3:
                    $this->maxDamage = 40 ;  
                    break;
                default:
                    $this->maxDamage = 56 ;  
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

} // End of class Laser Accelerator



    class Maser extends Laser{
        public array $trailColor = array(140, 210, 255);

        public ?string $name = "Maser";
        public int|string|null $displayName = "Maser";
		public ?string $iconPath = "Maser.png";
		
        public string $animation = "laser";
        //public $animationColor = array(240, 90, 90);
        public array $animationColor = array(100, 30, 15);
        //public $animationExplosionScale = 0.2;
        //public $animationWidth = 3;
        //public $animationWidth2 = 0.3;
		
        public int $priority = 4; //double accounting for armor puts this weapon in light Standard rather than medium Standard 

        public int|float|null $loadingtime = 1;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(2, 3, 3); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Laser";
        public array $firingModes = array( 1 => "Standard");

        public bool $noOverkill = true;		

        public function getSystemArmourBase(?BaseShip $target, ?ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int|float{ //Maser treats armor as doubled
            $armour = parent::getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
            $armour = $armour * 2;
            $armour = max(0,$armour);
            return $armour;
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

        public function setSystemDataWindow(int|float|null $turn): void{
            //$this->data["Special"] = '<br>Armor counts as double.';
            $this->data["Special"] = "<br>Armor is doubled, and damage from turn of firing doubled for criticals/dropout rolls.";
            $this->data["Special"] .= "<br>Forces a critical roll even if armor is not penetrated.";
			$this->data["Special"] .= "<br>Forces critical on any system or fighter hit, even if Maser does not penetrate armor.";
			$this->data["Special"] .= "<br>No overkill damage.";
            parent::setSystemDataWindow($turn);
        }

		protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!
			parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
			if (WeaponEM::isTargetEMResistant($ship,$system)) return; //no effect on Advanced Armor
			$system->critRollMod+=max(0, ($damage-$armour)); //+twice damage to all critical/dropout rolls on system hit this turn
			$system->forceCriticalRoll = true;
		} //endof function onDamagedSystem

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }  
		
    }  //endof Maser


    class SpinalLaser extends Laser{
        public ?string $name = "SpinalLaser";
        public int|string|null $displayName = "Spinal Laser";
        public string $animation = "laser";
        public array $animationColor = array(255, 79, 15);
        //public $animationWidth = 5;
        //public $animationWidth2 = 0.3;
        //public $animationExplosionScale = 0.75;

        public int|float|null $loadingtime = 5;
        public bool $overloadable = true;
        public int $extraoverloadshots = 2;

        public int $raking = 10;
        public int $priority = 9;
		public int|float $repairPriority = 6;//Make slightly higher than normal weapons :)        
        
        public int|float $rangePenalty = 0.2;
        public array $fireControl = array(null, 2, 4); // fighters, <mediums, <capitals 

        private array $sustainedTarget = array(); //To track for next turn which ship was fired at in Sustained Mode and whether it was hit.
        private array $sustainedSystemsHit = array(); //For tracking systems that were hit and how much armour they should be reduced by following turn if hit again.          
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 12;
            }
            if ( $powerReq == 0 ){
                $powerReq = 12;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function calculateHitBase(TacGamedata $gamedata, FireOrder $fireOrder): void {
            //Check if this is a Sustained weapon firing, and therefore possible automatic hit. 
            // We only care if the overloaded weapon fired last turn and therefore has a targetid stored in sustainedTarget variable.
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

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 6)+40;   }
        public function setMinDamage(): void{     $this->minDamage = 46 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 100 ;      }
        
        
    } // endof Spinal Laser


	//Fighter-sized blast laser
    class LtBlastLaser extends Weapon{  
        public ?string $name = "LtBlastLaser";
        public int|string|null $displayName = "Light Blast Laser";
        public ?string $iconPath = "improvedBlastLaser.png";

        public array $animationColor = array(255, 30, 30);
        public string $animation = "bolt"; //a bolt, not beam
        public bool $uninterceptable = true;
		
		public bool $noPrimaryHits = true;//cannot penetrate to PRIMARY on outer hits
//	    public $rof = 1;
        
        public int|float|null $loadingtime = 1;
		public int $priority = 6;//VERY large fighter weapon
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 
        public string $damageType = "Standard";
        public string $weaponClass = "Laser"; 

		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.'; 
			$this->data["Special"] .= '<br>Cannot penetrate to PRIMARY when hitting outer section.';
		}

        function __construct(int $startArc, int $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6,2)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 7 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 17 /*- $this->dp*/;      }

    }

   //Very deceptive name, this is Torvalus Fighter weapon so actually pretty heavy laser ;)
    class UltralightLaser extends Laser{  
        public ?string $name = "UltralightLaser";
        public int|string|null $displayName = "Ultralight Laser";
        public ?string $iconPath = "PowerLaser.png";

        public array $animationColor = array(255, 255, 0);
        public string $animation = "laser";
        public int|float $animationExplosionScale = 0.2;        
        public bool $uninterceptable = true;
		
		public bool $noPrimaryHits = true;//cannot penetrate to PRIMARY on outer hits
        public int|float|null $loadingtime = 2;
		public int $priority = 6;//VERY large fighter weapon
        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 


		public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = 'Uninterceptable.'; 
		}

        function __construct(int $startArc, int $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6,2)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 10 /*- $this->dp*/;      }
        public function setMaxDamage(): void{     $this->maxDamage = 28 /*- $this->dp*/;      }

    }


class UnreliableBattleLaser extends BattleLaser{

    public ?string $name = "UnreliableBattleLaser";
    public int|string|null $displayName = "Unreliable Battle Laser";
    public ?string $iconPath = "battleLaser.png";

	protected $misfire2;

    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		$this->data["Special"] .= "<br>This Battle Laser is prone to misfires."; 
		$this->data["Special"] .= "<br>10% chance of misfire and doing no damage."; 
	}
	
	public function getDamage(?FireOrder $fireOrder): int|float{
		$misfire2 = Dice::d(10,1);
		if ($misfire2 == 1) {
			$fireOrder->pubnotes .= "<br> Weapon misfire! No damage.";
			return (Dice::d(10, 4)+12)*0;
		}else{
			return Dice::d(10, 4)+12;
		}
	}
	public function setMinDamage(): void{		$this->minDamage = 16;	}
	public function setMaxDamage(): void{		$this->maxDamage = 52;	}
	
} //endof class UnreliableBattleLaser


// GTS_Triad

class PhotonicPrismBeam extends Weapon {
	public ?string $name = "PhotonicPrismBeam";
	public int|string|null $displayName = "Photonic Prism Beam";
	public ?string $iconPath = "PhotonicPrismBeam.png";

	public int $factionAge = 4; //Primordial weapon, which sometimes has consequences!

	public string $animation = "laser";
	public array $animationColor = array(160, 10, 30); //placeholder colour
//	public $animationArray = array(1=>'laser', 2=>'laser', 3=>'laser', 4=>'laser', 5=>'laser');
    public array $animationColorArray = array(1=>array(160, 10, 30), 2=>array(210, 80, 10), 3=>array(160, 220, 0), 4=>array(0, 200, 180), 5=>array(0, 100, 255));

	public int|float|null $loadingtime = 2; //always 2 turns, all modes

	public int|string|null $firingMode = 1;
	public array $firingModes = array(
		1 => "Split",    //1 PPB, 3 independent shots
		2 => "1 PPB",   //1 PPB, 1 combined shot
		3 => "2 PPB",    //2 PPBs combined, 1 shot
		4 => "3 PPB",    //3 PPBs combined, 1 shot
		5 => "4 PPB",    //4 PPBs combined, 1 shot
	);

	//Mode 1 uses split shots (Twin Array pattern); Modes 2-5 are single shots.
	//canSplitShots routes Mode 1 through doMultipleFireOrders in JS.
	public bool $canSplitShots = false;
	public array $canSplitShotsArray = array(1 => true, 2 => false, 3 => false, 4 => false, 5 => false);

	//guns drives how many split shots are available in Mode 1.
	//Modes 2-5 always fire 1 shot so guns=1 for those.
	public int|float $guns = 3;
	public array $gunsArray = array(1 => 3, 2 => 1, 3 => 1, 4 => 1, 5 => 1);

	//No intercept capability in any mode.
	public int|float $intercept = 0;

	public string $damageType = "Raking";
	public string $weaponClass = "Laser";

	public int $raking = 20;
	public array $rakingArray = array(1 => 20, 2 => 20, 3 => 15, 4 => 15, 5 => 10);

	public int|float $rangePenalty = 2;
	public array $rangePenaltyArray = array(1 => 2, 2 => 1, 3 => 0.5, 4 => 0.33, 5 => 0.2);

	public array $fireControl = array(8, 3, 0);
	public array $fireControlArray = array(
		1 => array(8, 3, 0),
		2 => array(6, 4, 1),
		3 => array(3, 4, 4),
		4 => array(4, 5, 6),
		5 => array(3, 6, 8),
	);

	//Number of PPBs required to fire in each mode.
	public array $ppbRequiredArray = array(1 => 1, 2 => 1, 3 => 2, 4 => 3, 5 => 4);

	//NeutronBlaster-style combine flags for Modes 3-5.
	public bool $isCombined = false;
	public bool $alreadyConsidered = false;

	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
		if ($maxhealth == 0) $maxhealth = 24;
		if ($powerReq == 0) $powerReq = 8;
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

	public function setSystemDataWindow(int|float|null $turn): void {
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		} else {
			$this->data["Special"] .= '<br>';
		}
		$this->data["Special"] .= "Primordial weapon. Requires 2 turns to charge. No intercept capability.";
		$this->data["Special"] .= "<br>Mode 1 (Split): 3 independent shots, each 4d10+15 Raking(20), -2/hex. Targets may differ.";
		$this->data["Special"] .= "<br>Mode 2 (1 PPB): 1 combined shot, 8d10+15 Raking(20), -1/hex.";
		$this->data["Special"] .= "<br>Mode 3 (2 PPB): 14d10+20 Raking(15), -1 / 2 hexes.";
		$this->data["Special"] .= "<br>Mode 4 (3 PPB): 20d10+30 Raking(15), -1 / 3 hexes.";
		$this->data["Special"] .= "<br>Mode 5 (4 PPB): 24d10+35 Raking(10), -1 / 5 hexes.";
		$this->data["Special"] .= "<br>Modes 3-5 combine PPBs; every one of them must have the target in arc.";
	}

	public function getDamage(?FireOrder $fireOrder): int|float {
		switch ($this->firingMode) {
			case 1: return Dice::d(10, 4) + 15;
			case 2: return Dice::d(10, 8) + 15;
			case 3: return Dice::d(10, 14) + 20;
			case 4: return Dice::d(10, 20) + 30;
			case 5: return Dice::d(10, 24) + 35;
			default: return Dice::d(10, 4) + 15;
		}
	}

	public function setMinDamage(): void {
		switch ($this->firingMode) {
			case 1: $this->minDamage = 16; break;
			case 2: $this->minDamage = 16; break;
			case 3: $this->minDamage = 21; break;
			case 4: $this->minDamage = 31; break;
			case 5: $this->minDamage = 36; break;
			default: $this->minDamage = 16;
		}
	}

	public function setMaxDamage(): void {
		switch ($this->firingMode) {
			case 1: $this->maxDamage = 55; break;
			case 2: $this->maxDamage = 95; break;
			case 3: $this->maxDamage = 160; break;
			case 4: $this->maxDamage = 230; break;
			case 5: $this->maxDamage = 275; break;
			default: $this->maxDamage = 55;
		}
	}

	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void {
		$this->changeFiringMode($fireOrder->firingMode);
		$this->alreadyConsidered = true;

		//This PPB was marked as a subordinate combiner by another PPB's primary order.
		//Nullify and return - the primary carries the real shot.
		if ($this->isCombined) {
			$fireOrder->chosenLocation = 0;
			$fireOrder->needed = 0;
			$fireOrder->shots = 0;
			$fireOrder->notes = "technical fire order - PPB combined into primary shot";
			$fireOrder->updated = true;
			$this->doNotIntercept = true;
			return;
		}

		$ppbNeeded = $this->ppbRequiredArray[$fireOrder->firingMode];

		if ($ppbNeeded <= 1) {
			//Modes 1 and 2: single PPB, no combining needed.
			parent::calculateHitBase($gamedata, $fireOrder);
			return;
		}

		//Modes 3-5: find sibling PPBs on the same ship targeting the same target in the same mode.
		//All PPBs must have the target in arc - if not, the shot is a mis-declared misfire.
		$firingShip = $gamedata->getShipById($fireOrder->shooterid);
		$subordinateOrders = array();
		$allOrders = $firingShip->getAllFireOrders($gamedata->turn);

		foreach ($allOrders as $subOrder) {
			if ($subOrder->type != 'normal') continue;
			if ($subOrder->targetid != $fireOrder->targetid) continue;
			if ($subOrder->firingMode != $fireOrder->firingMode) continue;
			$subWeapon = $firingShip->getSystemById($subOrder->weaponid);
			if (!($subWeapon instanceof PhotonicPrismBeam)) continue;
			if ($subWeapon->alreadyConsidered) continue;
			$subordinateOrders[] = $subOrder;
			if (count($subordinateOrders) >= ($ppbNeeded - 1)) break;
		}

		if (count($subordinateOrders) < ($ppbNeeded - 1)) {
			//Not enough PPBs found for this mode - mis-declared.
			$fireOrder->chosenLocation = 0;
			$fireOrder->needed = 0;
			$fireOrder->shots = 0;
			$fireOrder->notes = "technical fire order - not enough PPBs combined for this mode";
			$fireOrder->updated = true;
			$this->doNotIntercept = true;
			return;
		}

		//Enough PPBs found. Mark subordinates as combined and fire as primary.
		foreach ($subordinateOrders as $subOrder) {
			$subWeapon = $firingShip->getSystemById($subOrder->weaponid);
			$subWeapon->isCombined = true;
			$subWeapon->alreadyConsidered = true;
			$subWeapon->doNotIntercept = true;
		}

		parent::calculateHitBase($gamedata, $fireOrder);
	}
}//endof class PhotonicPrismBeam



    class LtPrismBeam extends Laser{
        public ?string $name = "LtPrismBeam";
        public int|string|null $displayName = "Light Prism Beam";
	    public ?string $iconPath = "PhotonicPrismBeam.png";
	    
        public string $animation = "laser";
		public array $animationColor = array(255, 255, 255);

        public int|float $intercept = 1; //not very good ant intercepting things... I am going with default as nothing is marged on control card (except default allows merging multiple shots for interception purposes, too)
        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 1;
	    public int|float $guns = 3;
        public int|float $defaultShots = 1;
        public int|float $rangePenalty = 2; // -2/hex... for single fire
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
	    public int $priority = 4;
	    public array $priorityArray = array(1=>4, 2=>6); //alternate mode is stronger
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Laser"; 
		
		public array $firingModes = array(1=>'Single', 2=>'Combined');
		public array $damageTypeArray = array(1=>'Standard', 2=>'Standard'); 
        public array $weaponClassArray = array(1=>'Laser', 2=>'Laser');
		public array $gunsArray = array(1=>3, 2=>1);
        public array $rangePenaltyArray = array(1=>2, 2=>1); //-2/hex and -1 / hex
		
		public int $factionAge = 4; //Primordial
        
        function __construct(int $startArc, int $endArc,bool $dual = false){
			$this->isLinked = false; //shots are separate, not linked! 
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }
	
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "May fire 3 basic shots or combined into one more powerful shot:";
            $this->data["Special"] .= "<br> Individual shots: 1d10+4 damage, -10/hex";
            $this->data["Special"] .= "<br> Combined shot: 3d10+4 damage, -1/hex";
        }
	    
        public function getDamage(?FireOrder $fireOrder): int|float|null{
			switch($this->firingMode){
				case 1:
					return Dice::d(10, 1)+4; 
					break;
				case 2:
					return Dice::d(10, 3)+4; 
					break;
			}
		return null; }
        public function setMinDamage(): void{ 
			switch($this->firingMode){
				case 1:
					$this->minDamage = 5; 
					break;
				case 2:
					$this->minDamage = 7; 
					break;
			}
			$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}
        public function setMaxDamage(): void{
			switch($this->firingMode){
				case 1:
					$this->maxDamage = 14; 
					break;
				case 2:
					$this->maxDamage = 34; 
					break;	
			}
			$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
		}
		
    } //endof class LtPrismBeam





?>
