<?php declare(strict_types=1);

//Only one ally targeting Weapon right now, but potential to grow!!!

class AbbaiShieldProjector extends Weapon implements DefensiveSystem{        
	public ?string $name = "abbaiShieldProjector";
	public int|string|null $displayName = "Shield Projector";
	public ?string $iconPath = "shieldProjector.png";

	public string $damageType = "Raking"; //To prevent called shots
	public string $weaponClass = "Support";

	public bool $uninterceptable = true; 
	public bool $doNotIntercept = true;
	public int $priority = 1;
		
    public bool $useOEW = false;	
	public bool $noLockPenalty = false;	        
		
	public int|float|null $loadingtime = 1;	
    public array $fireControl = array(0, 0, 0); //No fire control per se, but gets automatic +3 points.		
		
	public string $animation = "bolt";
	public array $animationColor = array(150, 150, 220);
		
	public $output = 0;
	public $outputDisplay = ''; //if not empty - overrides default on-icon display text		
	public int|float $animationExplosionScale = 0.4; //single hex explosion
	public int|float $repairPriority = 5;		
	public bool $ballistic = true; //Fires during Initial Orders
		
    //defensive system
    public ?int $startArc = 0;
    public ?int $endArc = 0;
    public bool $defensiveSystem = true;
    public int|float|string|null $tohitPenalty = 0;
    public int|float|string|null $damagePenalty = 0;
    public int|float $rangePenalty = 0;
    public int|float $range = 10; //Let it target double it's effective range.
    public bool $canOffLine = true;    
	
	public bool $isPrimaryTargetable = true; //can this system be targeted by called shot if it's on PRIMARY?
    		
	public array $firingModes = array(
			1 => "Shield Projector"
		);

	protected bool $autoHit = true;//To show 100% hit chance in front end.
	protected bool $canTargetAllies = true; //To allow front end to target allies.
	private bool $outOfRange	= false; //To track when a target moves out of range by Firing phase.
		
	private static $shieldProjected = array();	//To track and prevent multiple Shield Projectors applying to same target.	
	 
	 
    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, int $shieldFactor){
		if ( $maxhealth == 0 ) $maxhealth = 9;
        if ( $powerReq == 0 ) $powerReq = 0;                           
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        $this->startArc = $startArc;       	
        $this->endArc = $endArc;
        $this->output = $shieldFactor;
 		$this->outputDisplay = $this->output;         
    }

    protected array $possibleCriticals = array(
            16=>"OutputReduced1",
            20=>"DamageReductionRemoved",
            25=>array("OutputReduced1", "DamageReductionRemoved"));

		public function getOutput(): int|float
		{
			return $this->output;			
		}

    private function checkIsFighterUnderShield($target, BaseShip $shooter, ShipSystem $weapon): bool{
	if(!($shooter instanceof FighterFlight)) return false; //only fighters may fly under shield!
	if($weapon && $weapon->ballistic) return false; //fighter missiles may NOT fly under shield
        $dis = mathlib::getDistanceOfShipInHex($target, $shooter);
        if ( $dis == 0 ){ //If shooter are fighers and range is 0, they are under the shield
            return true;
        }
        return false;
    }
    
    public function getDefensiveType(): string
    {
        return "Shield";
    }
    
    public function getDefensiveHitChangeMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
		//Cannot shield if destroyed, offline or has fired in Initial Orders phase.
        if($this->isDestroyed($turn-1) || $this->isOfflineOnTurn() || $this->getTurnsloaded() < 1)
            return 0;
        
        if ($this->checkIsFighterUnderShield($target, $shooter, $weapon))
            return 0;

        $output = $this->output;
        $output += $this->outputMod; //outputMod itself is negative!
        return $output;
    }
    
    public function getDefensiveDamageMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float{
		//Cannot shield if destroyed, offline or has fired in Initial Orders phase.
        if($this->isDestroyed($turn-1) || $this->isOfflineOnTurn() || $this->getTurnsloaded() < 1)
            return 0;
        
        if ($this->checkIsFighterUnderShield($target, $shooter, $weapon))
            return 0;
        
        if ($this->hasCritical('DamageReductionRemoved'))
            return 0;
        
        $output = $this->output;
        $output += $this->outputMod; //outputMod itself is negative!
        return $output;
    }
		    		
    public function setSystemDataWindow(int|float|null $turn): void{
        parent::setSystemDataWindow($turn);
		$damageReduction = $this->output;
		$profileReduction = $this->output *5;
		$this->data["Special"] = "Fire at allied units within 5 hexes (by the Firing Phase) to boost their Gravitic Shields by $damageReduction. Several Projectors boost a unit only once.";
		$this->data["Special"] .= "<br>When not fired, acts as a Gravitic Shield: -$damageReduction damage and -$profileReduction hit chance.";
		$this->data["Special"] .= "<br>As a Gravitic Shield it is ignored by fighter direct fire at range 0 (fighters flying under shields).";
	}	


	public function beforeFiringOrderResolution(TacGamedata $gamedata): void
	{
	    // Get all firing orders for the current turn
	    $weaponFiringOrders = $this->getFireOrders($gamedata->turn);

	    $weaponFireOrder = null;

	    // Loop through firing orders to find the first ballistic type
	    foreach ($weaponFiringOrders as $fireOrder) { 
	        if ($fireOrder->type == 'ballistic') { 
	            $weaponFireOrder = $fireOrder;
	            break; // No need to search further
	        }
	    }

	    // If no appropriate fire order, end the function
	    if ($weaponFireOrder == null) return;

	    // Get the target ship by ID
		$ship = $this->getUnit();
	    $target = $gamedata->getShipById($weaponFireOrder->targetid);
//		$targetBearing = $ship->getBearingOnUnit($target); //And still in Arc!
			    
//        if (Mathlib::getDistanceHex($target, $ship ) > 5 || !Mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)){ //Target unit must be within 5 hexes by Firing phase.
		if (Mathlib::getDistanceHex($target, $ship ) > 5){ //Target unit must be within 5 hexes by Firing phase.
			$this->outOfRange = true;	        
        	return;	    
		}
		
	    // Check if the target is already engaged with sufficient shield projected
	    if (isset(AbbaiShieldProjector::$shieldProjected[$target->id]) && (AbbaiShieldProjector::$shieldProjected[$target->id] >= $this->output)) return;

	    // No effect on enormous targets, mark as engaged and return
	    if ($target->Enormous) {
	        AbbaiShieldProjector::$shieldProjected[$target->id] = true;
	        return;
	    }

	    // If the target is a FighterFlight, find all shields in the fighter flight
	    if ($target instanceof FighterFlight){
	    	if($target->faction = "Abbai Matriarchate") {//Only boost Abbai fighters, since FtrShield is generic.
		        foreach ($target->systems as $ftr) {
		            foreach ($ftr->systems as $sys) {
		                if ($sys instanceof FtrShield) {
		                    $sys->output += $this->output;	                    
		                }
		            }
		        }
			}    
	    } else { // For ships
	        foreach ($target->systems as $system) {
	            if ($system instanceof GraviticShield) {
	                $system->output += $this->output;
	            }
	        }
	    }

	    // Mark the target as engaged
	    AbbaiShieldProjector::$shieldProjected[$target->id] = $this->output;
	    
	} // end of beforeFiringOrderResolution 

		
	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
	{

		if($this->outOfRange){
			$fireOrder->needed = 0; //always misses
			$fireOrder->updated = true;		
			$fireOrder->pubnotes .= " <br>Target was out of range when a Shield Projector fired!";
		}else{//Normal firing always hits.		
			$fireOrder->needed = 100; //always true
			$fireOrder->updated = true;			
			$fireOrder->pubnotes .= " <br>A Shield Projector boosts any Gravitic Shields by " . $this->output ."!";
		}								
	}//endof calculateHitBase
			
			
	public function getDamage(?FireOrder $fireOrder): int{       return 0;   } //no actual damage
	public function setMinDamage(): void{     $this->minDamage = 0 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();    
        $strippedSystem->autoHit = $this->autoHit; 
        $strippedSystem->canTargetAllies  = $this->canTargetAllies ;                                    
        return $strippedSystem;
	}
		
		    
} //endof class ShieldProjector


class ShieldReinforcement extends Weapon{
	public ?string $name = "ShieldReinforcement";
	public int|string|null $displayName = "Shield Reinforcement";
	public ?string $iconPath = "ShieldReinforcement.png";

	public string $damageType = "Raking"; //To prevent called shots
	public string $weaponClass = "Support";

	public bool $uninterceptable = true; 
	public bool $doNotIntercept = true;
	public int $priority = 1;
		
    public bool $useOEW = false;	
	public bool $noLockPenalty = false;	        
		
	public int|float|null $loadingtime = 1;	
    public array $fireControl = array(0, 0, 0); //No fire control per se, but gets automatic +3 points.		
		
	public string $animation = "bolt";
	public array $animationColor = array(204, 153, 255);
		
	public $output = 0;
	public $outputDisplay = ''; //if not empty - overrides default on-icon display text		
	public int|float $animationExplosionScale = 0.4; //single hex explosion
	public int|float $repairPriority = 5;		
	public bool $ballistic = true; //Fires during Initial Orders

    public int|bool $boostable = true; //can be boosted for additional effect
	public $boostEfficiency = 0; //cost to boost by 1 - FREE
    public ?int $maxBoostLevel = 20; //maximum boost allowed - just technical limitation, rules dont set any maximum; 20 seems close enough to "unlimited" :)		
 
    public int|float $rangePenalty = 0;
    public int|float $range = 20;
    public bool $canOffLine = true;    
	
	public bool $isPrimaryTargetable = false; //can this system be targeted by called shot if it's on PRIMARY?
    		
	public array $firingModes = array(
			1 => "Shield Reinforcement"
		);

	protected bool $autoHit = true;//To show 100% hit chance in front end.
	protected bool $canTargetAllies = true; //To allow front end to target allies.
	private bool $outOfRange	= false; //To track when a target moves out of range by Firing phase.
	
	private $reinforceAmount = 0;//Updated by Notes so we know how much we're reinforcing ally.
		
	private static $shieldReinforced = array();	//To track and prevent multiple Shield Projectors applying to same target.	
	 
	 
    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, int $shieldFactor){
		if ( $maxhealth == 0 ) $maxhealth = 9;
        if ( $powerReq == 0 ) $powerReq = 0;                           
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        $this->startArc = $startArc;       	
        $this->endArc = $endArc;
        $this->output = $this->getCapacity();
 		$this->outputDisplay = $this->output;         
    }

    protected array $possibleCriticals = array(
	);

	public function getOutput(): int|float
	{
		return $this->output;			
	}

	public function getCapacity(): int|float{
		return $this->getRemainingHealth();
	}
		    		
    public function setSystemDataWindow(int|float|null $turn): void{
        parent::setSystemDataWindow($turn);
		$damageReduction = $this->output;
		$profileReduction = $this->output *5;
		$this->data["Special"] = "Fire at allied ships in Initial Orders to reinforce their Thought Shields with EM Shield properties (hit chance and damage reduction).";
		$this->data["Special"] .= "<br>Boost this system to set the amount, then target the ally. It must be within 20 hexes at the end of Movement.";
		$this->data["Special"] .= "<br>Each level costs 1 capacity per shield; all of a ship's shields are boosted equally.";
		$this->data["Special"] .= "<br>Unused capacity reinforces this ship's own shields.";
	}	


	public function beforeFiringOrderResolution(TacGamedata $gamedata): void
	{
		if($this->isDestroyed($gamedata->turn)) return;
		if($this->isOfflineOnTurn($gamedata->turn)) return;			
		$ship = $this->getUnit();
		$deployTurn = $ship->getTurnDeployed($gamedata);
		if($deployTurn > $gamedata->turn) return;  //Ship not deployed yet, don't fire weapon!

	    // Get all firing orders for the current turn
		$weaponFiringOrders = $this->getFireOrders($gamedata->turn);
	    $weaponFireOrder = null;

	    // Loop through firing orders to find the first ballistic type
	    foreach ($weaponFiringOrders as $fireOrder) { 
	        if ($fireOrder->type == 'ballistic') { 
	            $weaponFireOrder = $fireOrder;
	            break; // No need to search further
	        }
	    }

	    // If no appropriate fire order, end the function
	    if ($weaponFireOrder != null) {

			    // Get the target ship by ID
			    $target = $gamedata->getShipById($weaponFireOrder->targetid);

				if (Mathlib::getDistanceHex($target, $ship ) > 20){ //Target unit must be within 20 hexes by Firing phase.
					$this->outOfRange = true;	        
		        	return;	    
				}
				
			    // Check if the target is already engaged with sufficient shield projected, only stronger reinforcements proceed.
			    if (isset(ShieldReinforcement::$shieldReinforced[$target->id]) && (ShieldReinforcement::$shieldReinforced[$target->id] >= $this->output)) return;

				$usedOutput = 0;//Initialise	
			    // If the target is a FighterFlight, find all shields in the fighter flight
			    if ($target instanceof FighterFlight){
				        foreach ($target->systems as $ftr) {
				            foreach ($ftr->systems as $sys) {
				                if ($sys instanceof ThoughtShield) {
				                    $sys->defenceMod = $this->reinforceAmount;	
				                    $usedOutput += $this->reinforceAmount;                    
				                }
				            }
				        }			    
			    } else { // For ships just find Thought Shields and update.
			        foreach ($target->systems as $system) {
			            if ($system instanceof ThoughtShield) {
			                $system->defenceMod = $this->reinforceAmount;
			                $usedOutput += $this->reinforceAmount; 	                 
			            }
			        }
			    }
			//Then see what what is left over and reinforce this ship's shields.
			$this->reinforceOwnShields($gamedata, $ship, $usedOutput);

			// Mark the target as engaged in Staic variable
			ShieldReinforcement::$shieldReinforced[$target->id] = $this->output;
			
		}else{//No fireOrder, just improve own shields.
			$this->reinforceOwnShields($gamedata, $ship, 0);						
		} 
		   
	} // end of beforeFiringOrderResolution 


	private function reinforceOwnShields(TacGamedata $gamedata, BaseShip $ship, int|float $usedOutput): void{
		//Then see what what is left over and reinforce this ship's shields.				
		$remainingOutput = $this->getCapacity() - $usedOutput;//Deduct amount used on allies from total capacity (e.g. system health).  Front end checks shoudl stop this from being under 0.
		$remainingOutput = max(0, $remainingOutput);
		$ownShields = array();
		$reinforcePerShield = 0;

		if($remainingOutput > 0){//No point if remaining output is 0!		
				foreach ($ship->systems as $system) {
				    if ($system instanceof ThoughtShield) {//Find all Thought Shields on ship.
				        $ownShields[] = $system; //Add to array.
				    }
				}			

			$noOfOwnShields = count($ownShields); // 3 for Consortium, 6 for Mind's Eye, etc.
			         
			if ($noOfOwnShields > 0) { // Ensure we don't divide by zero
			    $reinforcePerShield = floor($remainingOutput / $noOfOwnShields); // Divide capacity by number of own shields, rounding down.

			    foreach ($ownShields as $shield) {
			        $shield->defenceMod = $reinforcePerShield;
			    }        
			}
		}
		
		//Now create fireOrder to show in Combat Log
		$newFireOrder = new FireOrder(
		    -1, "normal", $ship->id, $ship->id,
		    $this->id, -1, $gamedata->turn, 1, 
		    100, 100, 1, 1, 0, // needed, rolled, shots, shotshit, intercepted
		    0, 0, $this->weaponClass, -1 // X, Y, damageclass, resolutionorder
		);        

		$newFireOrder->addToDB = true;
		$newFireOrder->pubnotes .= " <br>Ship enhances its own Thought Shields with EM Shield properties (" . $reinforcePerShield . ")."; 
		$this->fireOrders[] = $newFireOrder;				

	}//endof reinforceOwnShields()
		
	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
	{

		if($this->outOfRange){
			$fireOrder->needed = 0; //always misses
			$fireOrder->updated = true;		
			$fireOrder->pubnotes .= " <br>Target was out of range when Shield Reinforcement was attempted!";
		}else if($fireOrder->type == "normal"){
			$fireOrder->needed = 100; //always true
			$fireOrder->updated = true;				
		}else{//Normal firing always hits.		
			$fireOrder->needed = 100; //always true
			$fireOrder->updated = true;			
			$fireOrder->pubnotes .= " <br>Shield Reinforcement enhances Thought Shields with EM Shield properties (" . $this->reinforceAmount . ").";
		}								
	}//endof calculateHitBase
			
		
	// this method generates additional non-standard information in the form of individual system notes, in this case: - Initial phase: check setting changes made by user, convert to notes.	
	public function doIndividualNotesTransfer(): void{
	//data received in variable individualNotesTransfer. Denotes by how much player decided to reinfrocew ally shields.
	    if (is_array($this->individualNotesTransfer) && isset($this->individualNotesTransfer[0])) { // Check if it's an array and the key exists
	        $reinforceChange = $this->individualNotesTransfer[0];
	        $this->reinforceAmount = $reinforceChange;
	    }	    
	    // Clear the individualNotesTransfer array
	    $this->individualNotesTransfer = array();
	}
	
		
    public function generateIndividualNotes(TacGamedata $gameData, DBManager $dbManager): void{ //dbManager is necessary for Initial phase only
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

						$reinforcement = $this->reinforceAmount;//Extract change value for shield this turn.																
												
						$notekey = 'reinforce';
						$noteHuman = 'Amount to reinforce ally shields';
						$notevalue = $reinforcement;
						$this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$notevalue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue         
					}			
										
			break;				
		}
	} //endof function generateIndividualNotes
	

	public function onIndividualNotesLoaded(TacGamedata $gamedata): void
	{
							
	    foreach ($this->individualNotes as $currNote) {
	  		if($currNote->turn == $gamedata->turn) {  				    	
	        	$this->reinforceAmount = $currNote->notevalue;
			}
		}				
        //and immediately delete notes themselves, they're no longer needed (this will not touch the database, just memory!)
        $this->individualNotes = array();
	 		  
	}//endof onIndividualNotesLoaded	
	
			
	public function getDamage(?FireOrder $fireOrder): int{       return 0;   } //no actual damage
	public function setMinDamage(): void{     $this->minDamage = 0 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();    
        $strippedSystem->autoHit = $this->autoHit; 
        $strippedSystem->canTargetAllies = $this->canTargetAllies;
        $strippedSystem->reinforceAmount = $this->reinforceAmount;                                            
        return $strippedSystem;
	}	
	
	
}//endof ShieldReinforcement



class ShadeModulator extends Weapon{
	public ?string $name = "ShadeModulator";
	public int|string|null $displayName = "Shade Modulator";
	public ?string $iconPath = "ShadeModulator.png";

	public string $damageType = "Raking"; //To prevent called shots
	public string $weaponClass = "Support";

	public bool $uninterceptable = true; 
	public bool $doNotIntercept = true;
	public int $priority = 1;
		
    public bool $useOEW = false;	
	public bool $noLockPenalty = false;	        
		
	public int|float|null $loadingtime = 1;	
    public array $fireControl = array(0, 0, 0); //No fire control per se, but gets automatic +3 points.		
		
	public string $animation = "bolt";
	public array $animationArray = array(1 => "ball", 2=> "bolt", 3=> "ball", 4=> "bolt");		
    public array $animationColor = array(255, 255, 0);
	public array $animationColorArray = array(1=>array(0, 128, 0), 2=>array(0, 128, 0), 3=>array(255, 255, 0), 4=>array(255, 255, 0));
	public bool $noProjectile = true; //Marker for front end to make projectile invisible for weapons that shouldn't have one.
	public array $noProjectileArray = array(1 => true, 2=> false, 3=> true, 4=> false); 	 		
	public $output = 0;
	public $outputDisplay = ''; //if not empty - overrides default on-icon display text		
	public int|float $animationExplosionScale = 0.4; //single hex explosion
	public array $animationExplosionScaleArray = array(1 => 3, 2=> 0.4, 3=> 5, 4=> 0.4);	
	public int|float $repairPriority = 5;		
    public int|bool $boostable = true; //can be boosted for additional effect
	public $boostEfficiency = 15; //cost to boost by 1
    public ?int $maxBoostLevel = 3; //maximum boost allowed - just technical limitation, rules dont set any maximum; 20 seems close enough to "unlimited" :)		
 
	public array $firingModes = array(
			1 => "1-Blanket Shield",
			2 => "2-Individual Shield",
			3 => "3-Blanket Shade",
			4 => "4-Individual Shade",						
		);

    public int|float $rangePenalty = 0;
    public int|float $range = 3;
	public array $rangeArray = array(1 => 3, 2=> 5, 3=> 15, 4=> 20);	
    public bool $canOffLine = true;    
	protected bool $autoHit = true;//To show 100% hit chance in front end.
	public bool $autoFireOnly = true; //this weapon cannot manually fire by player at a target, just activated
	public array $autoFireOnlyArray = array(1 => true, 2=> false, 3=> true, 4=> false);	
	protected bool $canTargetAllies = true; //To allow front end to target allies.
	protected array $canTargetAlliesArray = array(1 => false, 2=> true, 3=> false, 4=> true); //To allow front end to target allies.

	public bool $hextarget = true;
	public array $hextargetArray = array(1 => true, 2=> false, 3=> true, 4=> false);
	public bool $canSplitShots = true;	
	protected bool $multiModeSplit = true;

	//These private variables are used to track fire orders, and firings to prevent Combat Log spam
	private	array $orderThisTurn = array(); //For Combat Logs entries
	private array $firedAlready = array(); //Prevent multiple firings at same ship for same mode.	 
	 
    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, int $output){
		if ( $maxhealth == 0 ) $maxhealth = 9;
        if ( $powerReq == 0 ) $powerReq = 0;                           
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        $this->startArc = $startArc;       	
        $this->endArc = $endArc;
        $this->output = $output;
 		$this->outputDisplay = $output;         
    }

		protected array $possibleCriticals = array(
			22=>array("OutputReduced1")
		);

		    		
    public function setSystemDataWindow(int|float|null $turn): void{
        parent::setSystemDataWindow($turn);
		$this->data["Special"] = "Four firing modes enhance the Shading Fields of Torvalus allies in the Firing Phase (capacity cost in brackets):";
		$this->data["Special"] .= "<br> - Blanket Shield: +1 EM shield to allies within 3 hexes (4).";
		$this->data["Special"] .= "<br> - Individual Shield: +1 EM shield to one ally (2).";
		$this->data["Special"] .= "<br> - Blanket Shade: -5% defence profiles for Shaded allies within 5 hexes (2).";
		$this->data["Special"] .= "<br> - Individual Shade: -5% defence profiles for one Shaded ally (1).";
		$this->data["Special"] .= "<br>Modes can be mixed in one turn, up to the system's capacity.";
	}	


	public function beforeFiringOrderResolution(TacGamedata $gamedata): void
	{
		if ($this->isDestroyed($gamedata->turn)) return;
		if ($this->isOfflineOnTurn($gamedata->turn)) return;

		$ship = $this->getUnit();
		$deployTurn = $ship->getTurnDeployed($gamedata);
		if ($deployTurn > $gamedata->turn) return; // Ship not deployed yet

		$weaponFiringOrders = $this->getFireOrders($gamedata->turn);
		if (empty($weaponFiringOrders)) return; // No fire orders

		$alreadyBShield = [];
		$alreadyBShade = [];

		foreach ($weaponFiringOrders as $fireOrder) {
			if (!isset($this->orderThisTurn[$fireOrder->targetid])) {
				$this->orderThisTurn[$fireOrder->targetid] = [];
			}
			$this->orderThisTurn[$fireOrder->targetid][] = $fireOrder->firingMode;

			switch ($fireOrder->firingMode) {

				case 1:
					$inRange = $gamedata->getShipsInDistance($ship, 3);
					foreach ($inRange as $targetID => $target) {
						if ($target->faction != "Torvalus Speculators") continue;
						if ($target->team !== $ship->team) continue;						
						if ($target instanceof FighterFlight) continue;
						if ($target->isDestroyed()) continue;
						if ($target->isTerrain()) continue;
						if ($target->getTurnDeployed($gamedata) > $gamedata->turn) continue;
						if (in_array($target->id, $alreadyBShield, true)) continue;

						$alreadyBShield[] = $target->id;

						$shadingField = $target->getSystemByName("ShadingField");
						if (!$shadingField) continue;

						$shadingField->output += 1;
					}
					break;

				case 2:
					$target = $gamedata->getShipById($fireOrder->targetid);
					if (!$target) continue 2;
					if ($target->faction != "Torvalus Speculators") continue 2;
					if ($target instanceof FighterFlight) continue 2;
					if (Mathlib::getDistanceHex($target, $ship) > 5) continue 2;

					$shadingField = $target->getSystemByName("ShadingField");
					if (!$shadingField) continue 2;

					$shadingField->output += 1;
					break;

				case 3:
					$inRange = $gamedata->getShipsInDistance($ship, 5);
					foreach ($inRange as $targetID => $target) {
						if ($target->faction != "Torvalus Speculators") continue;
						if ($target->team !== $ship->team) continue;						
						if ($target instanceof FighterFlight) continue;
						if ($target->isDestroyed()) continue;
						if ($target->isTerrain()) continue;
						if ($target->getTurnDeployed($gamedata) > $gamedata->turn) continue;
						if (in_array($target->id, $alreadyBShade, true)) continue;

						$alreadyBShade[] = $target->id;

						$shadingField = $target->getSystemByName("ShadingField");
						if (!$shadingField || !$shadingField->active) continue;

						$target->forwardDefense -= 1;
						$target->sideDefense -= 1;
					}
					break;

				case 4:
					$target = $gamedata->getShipById($fireOrder->targetid);
					if (!$target) continue 2;
					if ($target->faction != "Torvalus Speculators") continue 2;
					if (Mathlib::getDistanceHex($target, $ship) > 20) continue 2;

					$shadingField = $target->getSystemByName("ShadingField");
					if (!$shadingField || !$shadingField->active) continue 2;

					$target->forwardDefense -= 1;
					$target->sideDefense -= 1;
					break;

				default:
					continue 2; // skip to next fire order safely
			}
		}
	} // end of beforeFiringOrderResolution 

		
	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
	{
		$targetId = $fireOrder->targetid;
		if (!isset($this->orderThisTurn[$targetId])) return; //Safety

		$counts = array_count_values($this->orderThisTurn[$targetId]);
		$shieldAmount = $counts[$fireOrder->firingMode] ?? 0;
		$shadeAmount = $shieldAmount*5;

		if ($fireOrder->firingMode == 1 || $fireOrder->firingMode == 3) { 
			// Blanket orders
			$fireOrder->chosenLocation = 0; // recalc later
			$fireOrder->updated = true;

			if ($fireOrder->firingMode == 1) {
				$fireOrder->pubnotes = "<br>Shade Modulator enhances EM Shields for allied Torvalus ships within 3 hexes by {$shieldAmount}.";
			} else {
				$fireOrder->pubnotes = "<br>Shade Modulator reduces the Defence Profiles of allied Shaded units within 15 hexes by {$shadeAmount}.";
			}

		} else { 
			// Individual orders
			$targetId = $fireOrder->targetid;
			$fireOrder->needed = 100; //always true
			$fireOrder->updated = true;	

			if ($fireOrder->firingMode == 2) {
				$fireOrder->pubnotes = "<br>Shade Modulator enhances EM Shield for target ship by {$shieldAmount}.";
			} else if ($fireOrder->firingMode == 4) {
				$fireOrder->pubnotes = "<br>Shade Modulator reduces Defence Profiles of target Shaded unit by {$shadeAmount}.";
			}

		}
	}

	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void
	{
		// Safety check: make sure array exists
		if (!isset($this->firedAlready)) {
			$this->firedAlready = [];
		}

		// If already fired at this target, skip
		if (!empty($this->firedAlready[$fireOrder->firingMode])) {
			return;
		}

		if ($fireOrder->firingMode == 1 || $fireOrder->firingMode == 3) {
			// Blanket firing modes (auto-hit, no roll)
			$fireOrder->rolled = 1;
			$fireOrder->shotshit = 1;
			TacGamedata::$lastFiringResolutionNo++;
			$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;
		} else {
			// Normal firing handled by parent
			parent::fire($gamedata, $fireOrder);
		}

		// Mark this target as fired upon
		$this->firedAlready[$fireOrder->firingMode] = true;
	}
			
	public function getDamage(?FireOrder $fireOrder): int{       return 0;   } //no actual damage
	public function setMinDamage(): void{     $this->minDamage = 0 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();    
        $strippedSystem->autoHit = $this->autoHit; 
        $strippedSystem->canTargetAllies = $this->canTargetAllies;
        $strippedSystem->canTargetAlliesArray = $this->canTargetAlliesArray;
        $strippedSystem->multiModeSplit = $this->multiModeSplit;
        $strippedSystem->noProjectileArray = $this->noProjectileArray;							                                        
        return $strippedSystem;
	}	
	
	
}//endof ShadeModulator


class TransverseDrive extends Weapon implements SpecialAbility, DefensiveSystem{
    public ?string $name = "TransverseDrive";
    public int|string|null $displayName = "Transverse Drive";
	public bool $noProjectile = true;	
	public array $specialAbilities = array("PreFiring");
	public int|bool|null $specialAbilityValue = true; //so it is actually recognized as special ability!  		
	
	public string $damageType = "Standard"; //irrelevant, really
	public string $weaponClass = "Particle";
	public bool $hextarget = true;
	public bool $hidetarget = false;
	public bool $uninterceptable = true; //although I don't think a weapon exists that could intercept it...
	public bool $doNotIntercept = true; //although I don't think a weapon exists that could intercept it...
	public int $priority = 1;
	public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!
	
	public int|float $range = 3;
	public int|float|null $loadingtime = 2;
    public int|float $rangePenalty = 0;
	
	public string $animation = "blink";
	public array $animationColor = array(255, 255, 0);
	public int|float $animationExplosionScale = 0.3; //single hex explosion
	public string $animationExplosionType = "AoE";
	
	public array $firingModes = array(
		1 => "Transverse Jump"
	);
	public bool $preFires = true;
	protected bool $shootsStraight = true; //Denotes for Front End to use Line Arcs, not circles.
	protected bool $specialArcs = true;	//Denotes for Front End to redirect to weapon specific function to get arcs.			
	public int|float $repairPriority = 6;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired
	private int $baseLoadingTime = 2; //Can be altered by a IncreasedRecharge1 critical, so we need to remember it's base value.
    public bool $ignoresLoS = true;

	public function onConstructed(BaseShip $ship, int|float $turn, int|float $phase): void{
		parent::onConstructed($ship, $turn, $phase);
	}

    protected array $possibleCriticals = array(
            18=>"IncreasedRecharge1",
            21=>"DamageSystem",
            23 =>array("IncreasedRecharge1", "DamageSystem")
	);

	//Required to be overwritten in weapon for IncreasedRecharge1 crit to function. 
    public function getLoadingTime(): int
    {
		$loadingTime = $this->baseLoadingTime;
		$critPenalty = $this->hasCritical("IncreasedRecharge1");

		$combinedLoadingTime = $loadingTime + $critPenalty;
        return $combinedLoadingTime;
    }

	//Required to be overwritten in weapon for IncreasedRecharge1 crit to function. 
    public function setLoading(?WeaponLoading $loading): void{
		if (!$loading)
			return;

		$this->overloadturns = $loading->overloading;
		$this->overloadshots = $loading->extrashots;

		$critsLastTurn = 0;

		$critPenalty = $this->hasCritical("IncreasedRecharge1");
		if($critPenalty > 0){		
			foreach($this->criticals as $crit){
				if ($crit->phpclass === "IncreasedRecharge1" && $crit->turn == TacGamedata::$currentTurn-1) {
					$critsLastTurn++;	
				}
			}
		}

		if(TacGamedata::$currentPhase == -1){ //Only adjust oading during Deployment loading of new turn.

			if($loading->loadingtime == $loading->loading){ //If Transverse Drive was fully charged, keep it fully charged.
				$this->turnsloaded = $loading->loading + $critsLastTurn;
			}else{
				$this->turnsloaded = $loading->loading;	//Else, it wasn't fully charged so keep number of turns loaded the same, just loadingtime ceiling increases.
			} 
		}else{
			$this->turnsloaded = $loading->loading;			
		}	

        $this->loadingtime = $loading->loadingtime;
        $this->firingMode = $loading->firingmode;
    }

	public function getSpecialAbilityValue(?array $args): int|bool|null
    {
		return $this->specialAbilityValue;
	}

	public function getDefensiveType()	{
		return "Blink"; //Different category so it works in parallel with EM Shield effect of Shading Field
	}

	public function getDefensiveHitChangeMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int|float {
		// Only applies to ballistic weapons
		if (!$weapon->ballistic) {
			return 0;
		}

		// Retrieve fire orders for this turn
		$firingOrders = $this->getFireOrders($turn);

		// Find the first normal fire order
		$hasFireOrder = null;
		foreach ($firingOrders as $fireOrder) {
			if ($fireOrder->type === 'prefiring') {
				$hasFireOrder = $fireOrder;
				break;
			}
		}

		// No transverse jump, return 0
		if ($hasFireOrder === null) {
			return 0;
		}

		if($hasFireOrder->shotshit == 1){ //Transverse jump was successful!
			// Extract the 'dis' value from fire order notes (example: "shooter: 2,-2 target: 2,0 dis: 2")
			$notes = $hasFireOrder->notes;
			$dis = 0; // default value

			if (preg_match('/dis:\s*(\d+)/', $notes, $matches)) {
				$dis = (int)$matches[1];
			}

			// Multiply distance by 4 to get the modifier
			$mod = $dis * 4;

			return $mod;
		}else{
			return 0;
		}	
	}

	public function getDefensiveDamageMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{
		return 0;
	}

	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
	{
		//reduce by distance...
		$shooter = $gamedata->getShipById($fireOrder->shooterid);
		$firingPos = $shooter->getHexPos();
		if ($fireOrder->targetid != -1) { //for some reason ship was targeted!
			$targetship = $gamedata->getShipById($fireOrder->targetid);
			//insert correct target coordinates: target ships' position!
			$targetPos = $targetship->getHexPos();
			$fireOrder->x = $targetPos->q;
			$fireOrder->y = $targetPos->r;
			$fireOrder->targetid = -1; //correct the error
		}
		$targetPos = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
		$dis = mathlib::getDistanceHex($firingPos, $targetPos);
		$fireOrder->needed = 100;
		$fireOrder->notes .=  "shooter: " . $firingPos->q . "," . $firingPos->r . " target: " . $targetPos->q . "," . $targetPos->r . " dis: $dis ";
		$fireOrder->updated = true;
	}
	
    public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ 

        $ship = $gamedata->getShipById($fireOrder->shooterid); 
		$shipPos = $ship->getHexPos(); 		
		
        $rolled = Dice::d(20); //Roll d20 to decide what happens during jump
        //$rolled = 20; //For debugging

		$targetPos = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
        $dis = mathlib::getDistanceHex($shipPos, $targetPos); //How many hexes did player choose to jump. 

		//Then see what was rolled and create movement orders/crits accordingly.
		if($rolled <= 16){	//E.g. 1-16 successful

			//need to find and test Jump Engine too
			$jumpFailure = $this->checkJumpEngine($ship, $gamedata); //Will return false if jump successful.
			if($jumpFailure) return;  //Ship blew up, no need to do transverse jump.
        	$fireOrder->rolled = $rolled; 
			$fireOrder->shotshit++; //Mark hit.

			$this->doTransverseJump($gamedata,$targetPos, $ship, $dis);
			$fireOrder->pubnotes .= " Transverse Drive activates succesfully and moves ship to new hex.";			
		} else if($rolled >= 17 && $rolled <= 18){  //17 - Success but towards a different counterclockwise/clockwise hex facings.
			$newPos = null;

			//need to find and test Jump Engine too
			$jumpFailure = $this->checkJumpEngine($ship, $gamedata); //Will return false if jump successful.
			if($jumpFailure) return;  //Ship blew up, no need to do transverse jump.
        	$fireOrder->rolled = $rolled; 

			$originalBearing = $ship->getBearingOnPos($targetPos); //0, 60, 120. 180, 240 or 300

			if($rolled == 17){
				$shipFacing = $ship->getFacingAngle();
				$relative = Mathlib::addToDirection($originalBearing, -60);
				$absoluteBearing = Mathlib::addToDirection($shipFacing, $relative);

				// Get actual position in new direction
				$newPos = Mathlib::moveInDirection($shipPos, $absoluteBearing, $dis);

			    $fireOrder->pubnotes .= " Transverse Drive activates succesfully, but the direction travelled is changed by 60 degrees counter-clockwise.";											
			}else{
				$shipFacing = $ship->getFacingAngle();
				$relative = Mathlib::addToDirection($originalBearing, 60); //Bearing from ship heading.
				$absoluteBearing = Mathlib::addToDirection($shipFacing, $relative); //Objective Bearing on map
				// Get actual position in new direction
				$newPos = Mathlib::moveInDirection($shipPos, $absoluteBearing, $dis);

			    $fireOrder->pubnotes .= " Transverse Drive activates succesfully, but the direction travelled is changed by 60 degrees clockwise.";												
			}
		
			$this->doTransverseJump($gamedata,$newPos, $ship, $dis);
			
			//Update fireOrder details with new targetPos		
			$fireOrder->x = $newPos->q;
			$fireOrder->y = $newPos->r;
        	$fireOrder->updated = true;
			$fireOrder->shotshit++; //Mark hit.	

		} else if($rolled == 19){ //19 - Fail, test jump engine for explosion then return.
			$jumpFailure = $this->checkJumpEngine($ship, $gamedata);
			//if($jumpFailure) return;  //Ship blew up, no need to do transverse jump.
        	$fireOrder->rolled = $rolled; 

			$fireOrder->pubnotes .= " Transverse jump attempt was unsuccesful!";						
			return;

		} else if($rolled >= 20){ //20- Fail with ForcedOfflineOneTurn Crit
			$jumpFailure = $this->checkJumpEngine($ship, $gamedata);
			//if($jumpFailure) return;  //Ship blew up, no need to do transverse jump.
        	$fireOrder->rolled = $rolled; 

			if(!$jumpFailure){
				//Force cooldown as crit failue, if ship didn't blow up :)
				$crits = array(); 
				$crits = $this->testCritical($ship, $gamedata, $crits); //Need to force critical test outside normal routine
			}	
			$fireOrder->pubnotes .= " Transverse Drive failed to jump and has rolled for potential critical effect.";					
			return;
		}	

	} //endof function fire	

	private function doTransverseJump(TacGamedata $gamedata, OffsetCoordinate $targetPos, BaseShip $ship, int|float $distance): void{
	
		$lastMove = $ship->getLastMovement();
		
		//Create new movement orders to $targetPos.
        $transverseJump = new MovementOrder(null, "prefire", new OffsetCoordinate($targetPos->q, $targetPos->r), 0, 0, $lastMove->speed, $lastMove->heading, $lastMove->facing, false, $gamedata->turn, $distance, 0);

		//Add Tranverse movement order to database and in-memory movement array
		//so subsequent prefire weapons see the updated position.
		Manager::insertSingleMovement($gamedata->id, $ship->id, $transverseJump);
		$ship->setMovement($transverseJump);		

		//Check for detection in 20 hexes.
		$shadingField = $ship->getSystemByName("ShadingField");
		if($shadingField){ //Shading Field exists.
			if(!$shadingField->detected && $shadingField->isActivated()){ //Currently undetected and Shaded.
				$shadingField->checkStealthNextPhase($gamedata, 20);
			} 
		}	
		
		//Check for collision now, incase has jumping into a Terrain hex etc.
		//$rammingAttack = $ship->getSystemByName("RammingAttack");	
		$crashableShips = array();
		$shipPoS = $targetPos;

		foreach($gamedata->ships as $otherShip){
			if($otherShip->isDestroyed()) continue; //Ignore destroyed ships
			if(!$otherShip->isTerrain() && !$otherShip->Enormous) continue;	//Don't add non-Terrain or non-Enormous units
			if($otherShip->getTurnDeployed($gamedata) > $gamedata->turn) continue; //Ship not deployed yet.	Shouldn't happen for Enormous units...
			$dist = mathlib::getDistance($transverseJump->getCoPos(), $otherShip->getCoPos());									
			if($dist <= 8) $crashableShips[] = $otherShip;	//You can only jump 3 hexes, and max terrain radiius is 3, but let's add a 2 hex buffer to future proof.		
		}

		foreach($crashableShips as $crashShip){		
			$crashShipPoS = $crashShip->getHexPos();			
			$collision = $this->checkForCollisions($ship, $transverseJump,  $gamedata, $crashShipPoS, $crashShip);

			if(!empty($collision)){
				foreach($collision as $crashShipId=>$location){ //Should only be one					
					$crashShip = $gamedata->getShipById($crashShipId);
					$rammingAttack = $crashShip->getSystemByName("RammingAttack");										
					$fire = new FireOrder(-1, 'prefiring', $crashShip->id, $ship->id, $rammingAttack->id, -1, $gamedata->turn,
						1, 100, 100, 1, 0, 0, $shipPoS->q,  $shipPoS->r, 'TerrainCrash', -1
					);
					$fire->chosenLocation = $location;							
					$fire->addToDB = true;		
					$this->fireOrders[] = $fire;
					$rammingAttack->fire($gamedata, $fire);					
				}		
			}			

		}		

	}

	private function checkForCollisions(BaseShip $ship, MovementOrder $transverseJump, $gamedata, $terrainPosition, $crashShip): array{
	    $collisiontargets = array(); // Initialize array
		
		if ($crashShip->Huge > 0) { //Terrain occupies more than just 1 hex!  Need to check all of its hexes.
			// Add code that calls a new function, and replicates check below for all hexes within radius.
			$radiusHexes = mathlib::getNeighbouringHexes($terrainPosition, $crashShip->Huge);
                
			$startMove = $ship->getLastTurnMovement($gamedata->turn);
			$previousPosition = $startMove->position; //This will change as we go through movements, but need to initialise as where the ship starts this turn.
			$previousFacing = $startMove->getFacingAngle();
		
			//foreach ($ship->movement as $shipMove) {
				//if ($shipMove->turn == $gamedata->turn) {
					//if ($shipMove->type == "prefire") { //Only interested in moves that cause ship to Transverse Jump, normal ram checks catch others.
							
						// Check if shipMove position matches any position in $radiusHexes
						$match = array_filter($radiusHexes, function($hex) use ($transverseJump) {
							return $hex['q'] == $transverseJump->position->q && $hex['r'] == $transverseJump->position->r;
						});
		
						// Or if it matches the centre position directly
						if (
							!empty($match) || 
							($transverseJump->position->q == $terrainPosition->q && $transverseJump->position->r == $terrainPosition->r)
						) {
							// Prevent duplicate ship IDs
						if (!isset($collisiontargets[$crashShip->id])) {
								$relativeBearing = $this->getTempBearing($previousPosition, $terrainPosition, $ship, $previousFacing);
								$location = $this->getCollisionLocation($relativeBearing, $ship);
								$collisiontargets[$crashShip->id] = $location; // Add to array to be targeted.
							}
						}
					//}
		
					//$previousPosition = $transverseJump->position;
					//$previousFacing = $transverseJump->getFacingAngle();
				//}
			//}	
		}else{					
			// Now check other movements in the turn.
			$startMove = $ship->getLastTurnMovement($gamedata->turn);	//initialise as last move in previous turn, in case first move takes ship in asteroid.				
			$previousPosition = $startMove->position; //This will change as we go through movements, but need to initialise as where the ship starts this turn.			 
			$previousFacing = $startMove->getFacingAngle();			

			//foreach ($ship->movement as $shipMove) {
				//if ($shipMove->turn == $gamedata->turn) {
			
				//if ($shipMove->type == "prefire") { //Only interested in moves that cause ship to Transverse Jump, normal ram checks catch others.				
					// Check if the position matches the asteroids, e.g. zero distance.
					if ($terrainPosition->q == $transverseJump->position->q && $terrainPosition->r == $transverseJump->position->r) {
						$relativeBearing = $this->getTempBearing($previousPosition, $terrainPosition, $ship, $previousFacing);
						$location = $this->getCollisionLocation($relativeBearing, $ship);
						$collisiontargets[$crashShip->id] = $location; // Add to array to be targeted.
					}
				//}
			
				/*// If the movement type is "end", and ship on Asteroid coordinates, remove the ship from collision targets as auto-ram chance with Enormous units will do the work here.
				if ($shipMove->type == "end" && 
					isset($collisiontargets[$ship->id]) &&
					$terrainPosition->q == $shipMove->position->q &&
					$terrainPosition->r == $shipMove->position->r) {
					unset($collisiontargets[$ship->id]); // Remove from collision targets.
				}*/

				//$previousPosition = $transverseJump->position;
				//$previousFacing = $transverseJump->getFacingAngle();

				//}
			//}
		}

	    return $collisiontargets;		
		
	}//end of checkForCollisions()		


	private function getTempBearing(OffsetCoordinate $shipPosition, OffsetCoordinate $asteroidPosition, BaseShip $ship, $facing){
		$relativeBearing = 0;	
		$oPos = mathlib::hexCoToPixel($shipPosition);//Convert to pixel format		
		$tPos = mathlib::hexCoToPixel($asteroidPosition); //Convert to pixel format
				
		$compassHeading = mathlib::getCompassHeadingOfPoint($oPos, $tPos);//Get heading using pixel formats.
        $relativeBearing =  Mathlib::addToDirection($compassHeading, -$facing);//relative bearing, compass - current facing.
       
        if( Movement::isRolled($ship) ){ //if ship is rolled, mirror relative bearing.  Not really needed, since arcs don't actually change.  
            if( $relativeBearing !== 0 ) { //mirror of 0 is 0
                $relativeBearing = 360-$relativeBearing;
            }
        }        

		return round($relativeBearing);//Round and return!
	}


	private function getCollisionLocation($relativeBearing, BaseShip $target) {
		foreach ($target->getLocations() as $location) {
			$min = $location["min"];
			$max = $location["max"];
			
			// Normal range check
			if ($min < $max && $relativeBearing >= $min && $relativeBearing < $max) {
				return $location["loc"];
			}
			
			// Wrap-around range check (e.g., 330-30)
			if ($min > $max && ($relativeBearing >= $min || $relativeBearing < $max)) {
				return $location["loc"];
			}
		}
		
		return 0; // Should not happen but return default if so.
	} //endof getCollisionLocation()


	public function checkJumpEngine(BaseShip $ship, TacGamedata $gamedata)
	{
		$primaryStruct = $ship->getStructureSystem(0); //If ship is otherwise destroyed also don't jump.
		if($primaryStruct->isDestroyed()) return;
		$jumpEngine = $ship->getSystemByName("JumpEngine");
		if($jumpEngine){
			$currHealth = $jumpEngine->getRemainingHealth();
			$maxhealth = $jumpEngine->maxhealth;
			$healthDiff = $maxhealth - $currHealth;

			if($healthDiff == 0) return false; //Jump engine not damaged, just return.
		
			// Calculate the percentage of health missing
			$missingHealthPercentage = round(($healthDiff / $maxhealth) * 100);

			// Roll a D100
			$d100Roll = Dice::d(100);
	
			// Determine if the jump fails
			$jumpFailure = $missingHealthPercentage > 0 && $d100Roll <= $missingHealthPercentage;

			if($jumpFailure){ //Jump engine has suffered catastrophic failure!
				// Try to create the fire order for logs
				$rammingSystem = $ship->getSystemByName("RammingAttack");
				$fireOrderType = 'JumpFailure';
				$pubNotes = " Damage to the Jump Drive causes the ship to be destroyed during Transverse jump (" . $missingHealthPercentage . "% chance of failure, rolled " . $d100Roll .")";
			
				if ($rammingSystem) {
					$newFireOrder = new FireOrder(
						-1, "normal", $ship->id, $ship->id,
						$rammingSystem->id, -1, $gamedata->turn, 1,
						100, 100, 1, 1, 0,
						0, 0, $fireOrderType, 10001
					);
					$newFireOrder->pubnotes = $pubNotes;
					$newFireOrder->addToDB = true;
					$rammingSystem->fireOrders[] = $newFireOrder;
				}

				// Destroy the primary structure
				$primaryStruct = $jumpEngine->unit->getStructureSystem(0);
				if ($primaryStruct) {
					$remaining = $primaryStruct->getRemainingHealth();
					$damageEntry = new DamageEntry(
						-1, $ship->id, -1, $gamedata->turn,
						$primaryStruct->id, $remaining, 0, 0, -1, true, false,
						"", $fireOrderType
					);
					$damageEntry->updated = true;
					$primaryStruct->damage[] = $damageEntry;
			
					if ($rammingSystem) {
						// Add extra data to damage entry
						$damageEntry->shooterid = $ship->id;
						$damageEntry->weaponid = $rammingSystem->id;
					}
				}

				return true;	
			}
		}
		
		return false; //Jump was safe despite damage.		

	}


     public function setSystemDataWindow(int|float|null $turn): void{
        $this->data["Special"] = "Teleports up to 3 hexes in a straight line in Pre-Firing: select it and choose the destination hex.";
        $this->data["Special"] .= "<br>10% chance to deviate by +/- 60 degrees, and 10% that the jump fails (possibly causing a critical).";
        $this->data["Special"] .= "<br>A damaged Jump Drive can fail catastrophically, as when jumping to hyperspace.";
        $this->data["Special"] .= "<br>Ballistic weapons targeting this ship: cumulative -20% to hit per hex jumped.";
        $this->data["Special"] .= "<br>The jump's light reveals Shaded ships to enemies within 20 hexes (not the usual 15) at the start of the Firing Phase.";
		parent::setSystemDataWindow($turn);     
    }

	public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void {	

		parent::criticalPhaseEffects($ship, $gamedata); // Call parent to apply base effects.
	
		foreach($this->criticals as $critical){
			if ($critical->phpclass === "DamageSystem" && $critical->turn == $gamedata->turn) {			
				$jumpEngine = $ship->getSystemByName("JumpEngine");
				if($jumpEngine->isDestroyed()) return; //No point damaging if destroyed.

				$damage = Dice::d(3);	//Deal d3 damage.			

				if ($jumpEngine) { //Jump engine exists!
					//We can use Transverse Drive instead of Ramming Attack, as we KNOW it exists in this case.
					$newFireOrder = new FireOrder(
						-1, "normal", $ship->id, $ship->id,
						$this->id, -1, $gamedata->turn, 1,
						100, 100, 1, 1, 0,
						0, 0, 'TranverseCrit', 10001
					);
					$newFireOrder->pubnotes = " Jump Drive takes " . $damage ." from a critical hit to the Transverse Drive.";
					$newFireOrder->addToDB = true;
					$this->fireOrders[] = $newFireOrder;



					$remaining = $jumpEngine->getRemainingHealth();
					$destroyed = false;
					if($damage >= $remaining) $destroyed = true; //Will destroyed

					$damageEntry = new DamageEntry(
						-1, $ship->id, -1, $gamedata->turn,
						$jumpEngine->id, $damage, 0, 0, -1, $destroyed, false,
						"", 'Particle'
					);
					$damageEntry->updated = true;
					$jumpEngine->damage[] = $damageEntry;
			

					// Add extra data to damage entry
					$damageEntry->shooterid = $ship->id;
					$damageEntry->weaponid = $this->id; 
				}				

			}
		}

	}//endof function criticalPhaseEffects


	public function getDamage(?FireOrder $fireOrder): int{       return 0;   } //no actual damage
	public function setMinDamage(): void{     $this->minDamage = 0 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();    
        $strippedSystem->shootsStraight = $this->shootsStraight;
        $strippedSystem->specialArcs = $this->specialArcs;
        $strippedSystem->loadingtime = $this->loadingtime;	//With certain crits this can change for this weapon!													                                        
        return $strippedSystem;
	}	
}	


class GraviticAugmenter extends Weapon  implements SpecialAbility{
	public ?string $name = "GraviticAugmenter";
	public int|string|null $displayName = "Gravitic Augmenter";
	public ?string $iconPath = "GraviticAugmenter.png";

	private int|float|string|null $pairing = null;	//Which orbital is it paired with? (Mastership Augmenter orbitals)
	public ?ShipSystem $linkedOrbital = null; //set by KirishiacOrbital::addOrbitalWeapon - null on standalone mounts (Lordship/Kingship carry beams)

	//"Standard" (not "Raking") so the 0-damage Mode-3 shot still reaches onDamagedSystem to rotate
	//the target - the Raking damage branch skips doDamage()/onDamagedSystem at 0 damage. Matches the
	//proven GraviticShifter. A "called shot" is meaningless here (0 damage; the whole ship rotates
	//regardless of which system is clicked), so allowing it via Standard is harmless.
	public string $damageType = "Standard";
	public string $weaponClass = "Support";
	//Modes 1 & 2 are support buffs (Support class). Mode 3 (Gravity Shifting) is a disruptive
	//attack aimed at ENEMY ships, so it is NOT Support: the client's targetShip() blocks Support
	//weapons from targeting enemies (weaponManager "stop players supporting enemies" gate). Classing
	//Mode 3 as Gravitic exempts it from that gate (Gravitic also renders green, like Support, so the
	//animation is unchanged; it does 0 damage so armour/damage-class use of weaponClass is moot).
	public array $weaponClassArray = array(1 => "Support", 2 => "Support", 3 => "Gravitic");
	public array $specialAbilities = array("PreFiring", "alliedEW");
	public int|bool|null $specialAbilityValue = true; //so it is actually recognized as special ability!  
	public bool $uninterceptable = true; 
	public bool $doNotIntercept = true;
	public int $priority = 1;
		
    public bool $useOEW = false;
    public array $useOEWArray = array(1=> false, 2=>false, 3=>true);
	public bool $noLockPenalty = false;   				
	public array $noLockPenaltyArray = array(1=> false, 2=>false, 3=>true);        
	public int|float|null $loadingtime = 1;	
    public array $fireControl = array(0, 5, 6); // fighters, <mediums, <capitals 	
		
	public string $animation = "ball";
	public array $animationArray = array(1 => "ball", 2=> "bolt", 3=> "bolt");		
    public array $animationColor = array(99, 255, 00);	
	public bool $noProjectile = true; //Marker for front end to make projectile invisible for weapons that shouldn't have one.
	public array $noProjectileArray = array(1 => true, 2=> false, 3=> false); 	 		
	//public $output = 0;
	//public $outputDisplay = ''; //if not empty - overrides default on-icon display text		
	public int|float $animationExplosionScale = 0.4; //single hex explosion
	public array $animationExplosionScaleArray = array(1 => 3, 2=> 0.4, 3=> 0.4);	
	public int|float $repairPriority = 4;		
    //public $boostable = true; //can be boosted for additional effect
	//public $boostEfficiency = 15; //cost to boost by 1
    //public $maxBoostLevel = 3; //maximum boost allowed - just technical limitation, rules dont set any maximum; 20 seems close enough to "unlimited" :)		
 
	public array $firingModes = array(
			1 => "Matter Weapon Enhancement",
			2 => "Warrior Enhancement",
			3 => "Gravity Shifting",
		);

    public int|float $rangePenalty = 0;
    public array $rangePenaltyArray = array(1 => 0, 2=> 0, 3=> 0.5);		
    public int|float $range = 20;
    public bool $canOffLine = true;    
	protected bool $autoHit = true;//To show 100% hit chance in front end.
	protected array $autoHitArray = array(1 => true, 2=> true, 3=> false); //Mode 3 is a real roll, not auto-hit.
	public bool $autoFireOnly = true; //this weapon cannot manually fire by player at a target, just activated
	public array $autoFireOnlyArray = array(1 => true, 2=> false, 3=> false);	
	protected bool $canTargetAllies = false; //To allow front end to target allies.
	protected array $canTargetAlliesArray = array(1 => false, 2=> true, 3=> true); //To allow front end to target allies.

	public bool $hextarget = true;
	public array $hextargetArray = array(1 => true, 2=> false, 3=> false);
	public bool $preFires = true;	
	//public $canSplitShots = true;	
	//protected $multiModeSplit = true;

	//Mode 3 rotation, read from fire-order notes in beforeFiringOrderResolution, applied in onDamagedSystem.
	private int $rotationDirection = 1; //1 = clockwise, 2 = anti-clockwise
	private int $rotationAmount = 1;    //1 = 60deg (one facing), 2 = 120deg (two facings)
	//Per-LOAD dedup guards (NOT per-request). A single gamedata build re-applies the Mode-2 buff
	//and the Mode-3 shift to a target only once even when several Augmenters name it. These MUST be
	//cleared at the start of every fresh gamedata load, because one HTTP request loads gamedata more
	//than once (e.g. FireGamePhase::advance loads it AGAIN after advanceGameState already loaded it):
	//if the guard survived from the first load, doWarriorEnhancement would bail on the second load and
	//the ship that actually FIRES would miss the +OB/+thrust/3-jink buff (target shot resolves at the
	//un-jinked hit chance). getSystemDataForShips calls resetPerLoadState() before each notes sweep.
	public static $alreadyAugmented = array();  //Mode 2: a warrior flight may only be enhanced once per load.
	private static $alreadyShifted = array();    //Mode 3: a ship may only be gravity-shifted once per load.

	//Clear the per-load dedup guards. Called once per gamedata load (getSystemDataForShips) so the
	//guard scopes to a single load and never leaks across the multiple loads within one request.
	public static function resetPerLoadState(): void{
		self::$alreadyAugmented = array();
		self::$alreadyShifted = array();
	}

    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, ?string $pairing = null){
		if ( $maxhealth == 0 ) $maxhealth = 12;
        if ( $powerReq == 0 ) $powerReq = 7;
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        $this->startArc = $startArc;
        $this->endArc = $endArc;
		$this->pairing = $pairing; //orbital letter when mounted on a Mastership orbital, else null
		if ($pairing !== null) $this->displayName = 'Gravitic Augmenter ' . $pairing; //standalone mounts keep the plain name
        //$this->output = $output;
 		//$this->outputDisplay = $output;
    }

	public function getSpecialAbilityValue(?array $args): int|bool|null{
		return $this->specialAbilityValue;
	}

	/*paired-mount overkill: while the Orbital is deployed, excess damage passes into the
	Orbital's structure; if the Orbital is already gone the excess is lost. Standalone
	mounts behave normally. Mirrors AntigravityBeam::getOverkillDestination. */
	public function getOverkillDestination(BaseShip $target): bool|ShipSystem|null{
		if ($this->linkedOrbital === null) return null; //standalone mount - normal flow
		if ($this->linkedOrbital->activeEffective) return null; //docked - Augmenter cannot be hit anyway
		if ($this->linkedOrbital->isDestroyed() || ($this->linkedOrbital->getRemainingHealth() == 0)) return false; //orbital gone - overkill lost
		return $this->linkedOrbital;
	}
		    		
    public function setSystemDataWindow(int|float|null $turn): void{
        parent::setSystemDataWindow($turn);
		$this->data["Special"] = "One firing mode per turn:";
		$this->data["Special"] .= "<br> - Matter Weapon Enhancement (Initial Orders): friendly matter weapons in arc/range +15% fire control, ALL friendly ballistic weapons +30%; enemy matter/ballistic weapons degraded by the same. Cumulative.";
		$this->data["Special"] .= "<br> - Warrior Enhancement (Initial Orders): a Warrior flight gains +3 free thrust, +15 offensive bonus, -4 dropout and 3 free jink levels. Not cumulative.";
		$this->data["Special"] .= "<br> - Gravity Shifting (Pre-Firing): turns a target ship up to 120 degrees (60 against Gravitic targets). Only ONE Augmenter may shift a ship per turn. No effect on Enormous units or Mines.";
		if ($this->linkedOrbital !== null){
			$this->data["Special"] .= "<br>Mounted on " . $this->linkedOrbital->displayName . ": cannot be called shot; overkill passes to the Orbital.";
			//$this->data["Special"] .= "<br>While the Orbital is docked this Augmenter is stowed: cannot fire, but may be powered down and serviced by Self Repair.";
		}
	}

	/* Mode 3 carries the player's chosen rotation in the fire order notes as "GA|<dir>|<amt>"
	 * (dir: 1=clockwise, 2=anti-clockwise; amt: 1=60deg, 2=120deg). calculateHitBase overwrites
	 * the notes field with hit-resolution text, so we must read it here FIRST (this runs before
	 * calculateHitBase) and stash it in private vars for onDamagedSystem to apply. */
	public function beforePreFiringOrderResolution(TacGamedata $gamedata): void
	{
		if ($this->isDestroyed($gamedata->turn)) return;
		if ($this->isOfflineOnTurn($gamedata->turn)) return;
		if ($this->stowed) return; //docked with its Orbital - cannot fire (mirrors AntigravityBeam D4 ruling)

		$ship = $this->getUnit();
		$deployTurn = $ship->getTurnDeployed($gamedata);
		if ($deployTurn > $gamedata->turn) return; // Ship not deployed yet

		$weaponFiringOrders = $this->getFireOrders($gamedata->turn);
		if (empty($weaponFiringOrders)) return; // No fire orders

		foreach ($weaponFiringOrders as $fireOrder) {
			if ($fireOrder->firingMode != 3) continue; //Only Gravity Shifting carries rotation notes.

			$this->parseRotationNotes($fireOrder->notes);
			break; //one Gravity Shifting order per Augmenter per turn
		}
	} // end of beforeFiringOrderResolution

	/* Parses "GA|<dir>|<amt>" into $this->rotationDirection / $this->rotationAmount.
	 * Leaves the defaults (1 = clockwise, 1 = 60deg) if the notes aren't our format. */
	private function parseRotationNotes($notes): void{
		if (!$notes || strpos($notes, 'GA|') !== 0) return;
		$parts = explode('|', $notes); // ['GA', dir, amt]
		if (isset($parts[1])) $this->rotationDirection = (int)$parts[1];
		if (isset($parts[2])) $this->rotationAmount    = (int)$parts[2];
	}

	public function onIndividualNotesLoaded(TacGamedata $gamedata): void{
		if ($this->isDestroyed($gamedata->turn)) return;
		if ($this->isOfflineOnTurn($gamedata->turn)) return;
		if ($this->stowed) return; //docked with its Orbital - Modes 1 & 2 buffs must not apply while stowed
		$ship = $this->getUnit();
		if($ship->getTurnDeployed($gamedata) > $gamedata->turn) return;

		/*Initial Orders masking: while phase 1 is still open, a pending Mode 1/2 order is the
		owner's secret. This hook runs on EVERY gamedata build - including one prepared for an
		ENEMY viewer - and its effects all serialize to the client (Warrior stat buff + forced
		jink, matter FC mods stamped isModified on BOTH fleets' weapons), so applying them here
		let the opponent see the augmentation the moment the owner committed, before committing
		themselves. Skip application when this build is for an enemy/spectator viewer during
		phase 1. Can't use isRevealedToCurrentViewer(): notes load BEFORE TacGamedata::
		onConstructed sets the viewer-team static, so read viewer + team off $gamedata directly.
		Server-side resolution is unaffected: every load that CONSUMES the buffs (movement
		validation, pre-firing, firing) happens at phase 2/5/3/4, where this gate is inactive.*/
		if ($gamedata->phase == 1
			&& $ship->userid != $gamedata->forPlayer
			&& $ship->team != $gamedata->getPlayerTeam()) return;

		$weaponFiringOrders = $this->getFireOrders($gamedata->turn);
		if (empty($weaponFiringOrders)) return; // No fire orders

		foreach ($weaponFiringOrders as $fireOrder) {

			switch ($fireOrder->firingMode) {

				case 1: //Matter weapon enhancement
					$this->doMatterEnhancement($gamedata, $ship);
					break;

				case 2: //Warrior Enhancement
					$this->doWarriorEnhancement($gamedata, $fireOrder);
					break;

				default:
					break; // Mode 3 (Gravity Shifting) is resolved via the normal fire pipeline.
			}
		}

	}

	/* Returns whether $otherShip is a valid target for this Augmenter's Matter Enhancement:
	 * true if in arc + range and not terrain/mine/destroyed/not-yet-deployed. The per-weapon
	 * FC mod (+/-3 for matter, +/-6 for any ballistic) is applied in applyMatterModToSystems.
	 * Shared by the server effect (doMatterEnhancement). */
	private function isShipInMatterAugmentRange(TacGamedata $gamedata, $otherShip, ?BaseShip $ship): bool{
		if($otherShip->isTerrain()) return false;
		if($otherShip->mine) return false;
		if($otherShip->isDestroyed()) return false;
		if($otherShip->getTurnDeployed($gamedata) > $gamedata->turn) return false;

		//Arc + range gate from the Augmenter's hull, using this weapon's arc and max range.
		$bearing = $ship->getBearingOnUnit($otherShip);
		if(!Mathlib::isInArc($bearing, $this->startArc, $this->endArc)) return false;
		if(Mathlib::getDistanceHex($ship, $otherShip) > $this->range) return false;

		return true;
	}

	private function doMatterEnhancement(TacGamedata $gamedata, ?BaseShip $ship): void{

		//Check every ship in the Augmenter's arc and range; boost friendly matter weapons'
		//fire control and degrade enemy matter weapons' fire control.
		foreach($gamedata->ships as $otherShip){
			if(!$this->isShipInMatterAugmentRange($gamedata, $otherShip, $ship)) continue;

			//Friendly units get the bonus, enemies get the penalty (sign of $mod).
			$sign = ($otherShip->team == $ship->team) ? 1 : -1;

			if($otherShip instanceof FighterFlight){
				foreach($otherShip->systems as $fighter){
					$this->applyMatterModToSystems($fighter->systems, $sign);
				}
			}else{ //Ships
				$this->applyMatterModToSystems($otherShip->systems, $sign);
			}
		}

	} //endof doMatterEnhancement

	/* Applies the fire-control mod to every affected Weapon in the supplied systems list.
	 * ALL ballistic weapons (any class) get +/-6; Matter (non-ballistic) weapons get +/-3.
	 * Non-matter non-ballistic weapons are unaffected. fireControlArray entries are mutated
	 * BY REFERENCE so the per-mode arrays actually change (a plain foreach copy would be
	 * silently discarded). */
	private function applyMatterModToSystems($systems, $sign): void{
		foreach($systems as $system){
			if(!($system instanceof Weapon)) continue;
			//Affected if ballistic (any class) OR a Matter weapon; skip everything else.
			if(!$system->ballistic && $system->weaponClass !== "Matter") continue;

			$mod = $sign * ($system->ballistic ? 6 : 3);

			$system->fireControl[0] += $mod;
			$system->fireControl[1] += $mod;
			$system->fireControl[2] += $mod;
			$system->isModified = true; //force stripForJson to send the altered FC to the client.

			if(!empty($system->fireControlArray)){
				foreach($system->fireControlArray as &$fireControl){ //by-reference: mutate the real array
					$fireControl[0] += $mod;
					$fireControl[1] += $mod;
					$fireControl[2] += $mod;
				}
				unset($fireControl); //break the reference left dangling by foreach
			}
		}
	} //endof applyMatterModToSystems


	private function doWarriorEnhancement(TacGamedata $gamedata, $fireOrder): void{
		$warrior = $gamedata->getShipById($fireOrder->targetid);
		if(!$warrior) return;

		//Not cumulative with other Gravitic Augmenters - only the FIRST to claim this flight applies.
		if (isset(GraviticAugmenter::$alreadyAugmented[$warrior->id])) return;
		GraviticAugmenter::$alreadyAugmented[$warrior->id] = true;

		$warrior->freethrust    += 3;  //NB: property is 'freethrust' (lowercase t) on FighterFlight.
		$warrior->offensivebonus += 3;
		$warrior->addDropOutBonus(-4); //dropOutBonus is protected; use the setter on FighterFlight.
		$warrior->isModified = true;   //so stripForJson sends these buffed stats to the client.

		//3 levels of free jinking. Applied TRANSIENTLY (in-memory only, every load) - NOT
		//persisted to tac_shipmovement - exactly like the FC mod and the stat buffs above.
		//A single value=3 jink: both Movement::getJinking (server) and the client getJinking
		//sum value, and the client jink display reads that sum, so one order shows "3" and
		//counts 3 toward the jink limit. Persisting it would need a marker to dedup across
		//loads, and a numeric value is indistinguishable from a player's manual jinks - so we
		//keep it transient and re-add fresh each load (the $alreadyAugmented static guards
		//against a second Augmenter stacking it within the same request).
		//forced=true marks these as an Augmenter minimum the player MAY NOT remove during
		//their own movement phase (client canJink/doJink skip forced jinks); it also serialises
		//to the client (public MovementOrder prop). The DB has no 'forced' column so a persisted
		//jink can never carry it - this flag only ever rides the transient Augmenter jink.
		$lastMove = $warrior->getLastMovement();
		$freeJink = new MovementOrder(null, "jink", new OffsetCoordinate($lastMove->position->q, $lastMove->position->r), 0, 0, $lastMove->speed, $lastMove->heading, $lastMove->facing, false, $gamedata->turn, 3, 0);
		$freeJink->forced = true;
		$warrior->setMovement($freeJink); //in-memory only; no Manager::insertSingleMovement.

	} //endof doWarriorEnhancement


	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void{

		if ($this->stowed){ //docked with its Orbital - cannot fire (mirrors AntigravityBeam D4 ruling)
			$fireOrder->needed = 0;
			$fireOrder->shotshit = 0;
			$fireOrder->pubnotes .= " Augmenter is stowed (Orbital docked) - cannot fire.";
			$fireOrder->updated = true;
			return;
		}

		switch ($fireOrder->firingMode) {

			case 1: //Matter weapon enhancement
				$fireOrder->needed = 100; //always true
				$fireOrder->updated = true;	
			break;

			case 2: //Warrior Enhancement

				if (isset(GraviticAugmenter::$alreadyAugmented[$fireOrder->targetid])){
					$fireOrder->needed = 100;
					$fireOrder->updated = true; 
					$fireOrder->pubnotes = "<br>Warrior flight has already been affected by a Gravitic Augmenter.";                         
					return; //target already engaged by a previous Gravitic Shifter
				}
				
				GraviticAugmenter::$alreadyAugmented[$fireOrder->targetid] = true; //Mark that a shot has been attempted against ship.

				$fireOrder->needed = 100; //always true
				$fireOrder->updated = true;	
			break;

			case 3: //Gravity shifting
				if (isset(GraviticAugmenter::$alreadyShifted[$fireOrder->targetid])){
					$fireOrder->needed = 0;
					$fireOrder->updated = true;
					$fireOrder->pubnotes = "<br>Ship has already been affected by a Gravitic Augmenter.";
					return; //target already engaged by a previous Gravitic Augmenter
				}

				//Rotation direction/amount were already read from $fireOrder->notes in
				//beforeFiringOrderResolution; parent::calculateHitBase now overwrites notes
				//with hit-resolution text, which is fine.
				parent::calculateHitBase($gamedata, $fireOrder);

				GraviticAugmenter::$alreadyShifted[$fireOrder->targetid] = true; //Mark that a shot has been attempted against ship.

				$target = $gamedata->getShipById($fireOrder->targetid);

				if($target->gravitic){ 
					$fireOrder->needed -= 15; //-15% to hit gravitic and/or Ancient targets. 
				}    
			break;

			default:
				return; // skip to next fire order safely
		}		
	}

	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{

		if ($fireOrder->firingMode == 1) {
			// Matter Weapon enhancement firing modes (auto-hit, no roll)
			$fireOrder->rolled = 1;
			$fireOrder->shotshit = 1;
			TacGamedata::$lastFiringResolutionNo++;
			$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;
		} else if ($fireOrder->firingMode == 2) {
			// Warrior enhancement firing modes (auto-hit, no roll)
			$fireOrder->rolled = 1;
			$fireOrder->shotshit = 1;
			TacGamedata::$lastFiringResolutionNo++;
			$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;
		}else {
			// Normal firing handled by parent for firing Mode 3
			parent::fire($gamedata, $fireOrder);
		}

	}

	
	/* Rotate the target one or two facings on a Mode-3 hit (direction/amount parsed earlier in
	 * beforePreFiringOrderResolution). Uses onDamagedSystem exactly like the proven GraviticShifter:
	 * it does 0 damage but damageType is "Standard", so the damage pipeline's standard branch calls
	 * doDamage() (and thus onDamagedSystem) once even at 0 damage. (A "Raking" damageType would skip
	 * this - its `while ($damage > 0)` loop never runs at 0 damage.) */
 	protected function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{
        if($fireOrder->firingMode != 3) return; //Not gravitic shifting mode.
 		if ($ship->Enormous) return; //No effect on Enormous units
        if ($ship instanceof Mine){
            $fireOrder->pubnotes = "<br>Mines are not affected by Gravitic Augmenters.";
            return; //No point.
        }

		$lastMove = $ship->getLastMovement();

		//Direction + amount were parsed from the fire-order notes in beforeFiringOrderResolution.
		$rotationDirection = ($this->rotationDirection == 2) ? 2 : 1; //default clockwise
		$rotationAmount    = ($this->rotationAmount == 2) ? 2 : 1;    //default 60 degrees

		//Ships WITH gravitic drives (or Ancient) can only be turned a single 60deg facing.
		if($ship->gravitic){
			$rotationAmount = 1;
		}

        if($rotationDirection == 1){ //clockwise
            $newFacing = MathLib::addToHexFacing($lastMove->facing , $rotationAmount);
            $newHeading = MathLib::addToHexFacing($lastMove->heading , $rotationAmount);
        }else{                       //anti-clockwise
            $newFacing = MathLib::addToHexFacing($lastMove->facing , -$rotationAmount);
            $newHeading = MathLib::addToHexFacing($lastMove->heading , -$rotationAmount);
        }

		//Create new movement order for target.
        $shift = new MovementOrder(null, "prefire", new OffsetCoordinate($lastMove->position->q, $lastMove->position->r), 0, 0, $lastMove->speed, $newHeading, $newFacing, false, $gamedata->turn, $fireOrder->id, 0);

        $direction = ($rotationDirection == 1) ? "clockwise" : "anti-clockwise";
        $degrees   = ($rotationAmount == 2) ? 120 : 60;

        if($fireOrder->shotshit > 0){
            $fireOrder->pubnotes = "<br>Ship has been forced to turn " . $degrees . " degrees " . $direction . " by a Gravitic Augmenter.";
        }
		//Add shifted movement order to database and in-memory movement array
		//so subsequent prefire weapons see the updated heading/facing.
		Manager::insertSingleMovement($gamedata->id, $ship->id, $shift);
		$ship->setMovement($shift);

		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);		
    }

	public function getDamage(?FireOrder $fireOrder): int{       return 0;   } //no actual damage
	public function setMinDamage(): void{     $this->minDamage = 0 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 0 ;      }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();
        $strippedSystem->autoHit = $this->autoHit;
        $strippedSystem->canTargetAllies = $this->canTargetAllies;
        $strippedSystem->canTargetAlliesArray = $this->canTargetAlliesArray;
        //$strippedSystem->noProjectileArray = $this->noProjectileArray;
		if ($this->linkedOrbital !== null){ //mounted on a Mastership orbital - dynamic docked state the client needs on every load (mirrors AntigravityBeam)
			$strippedSystem->stowed = (bool)$this->stowed;
			$strippedSystem->powerLocked = !$this->stowed; //deployed Augmenter cannot be powered down (client Off-button gate)
			$strippedSystem->isTargetable = $this->isTargetable;
			$strippedSystem->repairPriority = $this->repairPriority; //dynamic: repairable while stowed/docked only (SelfRepair list gate)
			$strippedSystem->privateRepairOnly = $this->privateRepairOnly; //deployed Heavy Orbital weapon: excluded from the ship-wide SelfRepair list (only the orbital's on-board SR)
			if ($this->structureHomeLocation !== null) $strippedSystem->structureHomeLocation = $this->structureHomeLocation; //displayed apart from its home block
		}
        return $strippedSystem;
	}


}//endof GraviticAugmenter


// GTS_Triad
class FlareGenerator extends Weapon implements DefensiveSystem {
    public ?string $name = "FlareGenerator";
    public int|string|null $displayName = "Flare Generator";
    public ?string $iconPath = "FlareGenerator.png";

    public int $factionAge = 4;

    public string $animation = "laser";
    public array $animationArray = array(1 => "laser", 2 => "ball");
    public array $animationColor = array(255, 255, 255);
    public int|float $animationExplosionScale = 2;
    public array $animationExplosionScaleArray = array(1 => 0.4, 2 => 2);
    public string $animationExplosionType = "AoE";
    public array $explosionColor = array(255, 255, 255);
    public bool $noProjectile = false;
    public array $noProjectileArray = array(1 => false, 2 => true);

    public int|float|null $loadingtime = 2;

    //360 degree arc - set at construction
    public ?int $startArc = 0;
    public ?int $endArc = 0;

    public $firingMode = 1;
    public array $firingModes = array(
        1 => "Offensive",
        2 => "Flare",
    );

    //Mode 1: standard offensive EM weapon
    public string $damageType = "Raking";
    public array $damageTypeArray = array(1 => "Raking", 2 => "Flash");
    public string $weaponClass = "Electromagnetic";
    public int $raking = 20;
    public int|float $rangePenalty = 0.25;
    public array $fireControl = array(4, 6, 7);
    public int|float $intercept = 6;

    //Mode 1: non-ballistic EM weapon, fires in Firing phase (phase 3)
    //Mode 2: ballistic flare weapon, fires in Initial Orders (phase 1)
    //this.ballistic is set dynamically in JS initializationUpdate per phase:
    //  phase 1 defaults to Mode 2 (ballistic=true)
    //  phase 3 defaults to Mode 1 (ballistic=false)
    public bool $ballistic = false;
    public bool $preFires = false;

    public bool $autoFireOnly = false;
    public array $autoFireOnlyArray = array(1 => false, 2 => true);

    public bool $hextarget = false;
    public array $hextargetArray = array(1 => false, 2 => true);
    public bool $hidetarget = false;

    //Passive EM shield strength (always-on when powered, not in Mode 2 flare turn)
    private int $passiveShieldStrength = 4;

    //Tracks whether Mode 2 fired this turn - set from individualNotes
    private bool $mode2FiredThisTurn = false;

    //Defensive system flag
    public bool $defensiveSystem = true;

    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc) {
        if ($maxhealth == 0) $maxhealth = 12;
        if ($powerReq == 0) $powerReq = 6;
        //360 degree arc
        $this->startArc = 0;
        $this->endArc = 360;
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

    public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void {
        //Ensure $ballistic is set correctly on the PHP object before the engine
        //checks it. The engine reads $weapon->ballistic directly during firing
        //resolution - without this, Mode 2 fires as a non-ballistic weapon.
        $this->changeFiringMode($fireOrder->firingMode);
        $this->ballistic = ($fireOrder->firingMode == 2);
        parent::calculateHitBase($gamedata, $fireOrder);
    }

    public function setSystemDataWindow(int|float|null $turn): void {
        parent::setSystemDataWindow($turn);
        if (!isset($this->data["Special"])) {
            $this->data["Special"] = '';
        } else {
            $this->data["Special"] .= '<br>';
        }
        $this->data["Special"] .= "Passive: While powered, generates a 360° EM shield at strength 4.";
        $this->data["Special"] .= "<br>Mode 1 (Offensive): 6d10+50 Raking(20) EM, -0.25/hex, FC 4/6/7. Intercept 6.";
        $this->data["Special"] .= "<br>Mode 2 (Flare): Ballistic, targets own ship. Flash damage 60 / 20 / 10 at range 0 / 1 / 2. Triad:Order faction immune.";
        $this->data["Special"] .= "<br>While flaring the passive shield becomes: none at range 0, 4 at range 1, 6 at range 2, 7 at range 3+.";
        $this->data["Special"] .= "<br>Both modes share the 2-turn loading cycle.";
    }

    public function getDamage(?FireOrder $fireOrder): int|float {
        //Mode 1 only - Mode 2 damage is handled in fire()
        return Dice::d(10, 6) + 50;
    }

    public function setMinDamage(): void { $this->minDamage = 56; }
    public function setMaxDamage(): void { $this->maxDamage = 110; }

    //Mode 2: override fire() to apply AoE flash damage to nearby units.
    //Targets the generating ship's own hex. No scatter/dissipation.
    //Triad:Order faction ships (including the generating ship) are immune.	
    public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void {
        if ($fireOrder->firingMode != 2) {
            parent::fire($gamedata, $fireOrder);
            return;
        }

        //Mode 2 (Flare): AoE flash damage centred on the generating ship.
        //The fire order targets the generating ship itself (targetid = shooterid).
        $this->changeFiringMode(2);
        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        $movement = $shooter->getLastMovement();
        $sourceHex = $movement->position;

        //Always hits - no scatter or dissipation for Mode 2
        $fireOrder->rolled = 1;
        $fireOrder->needed = 100;
        $fireOrder->shotshit = 1;

        //Damage brackets: range 0 = 60, range 1 = 20, range 2 = 10
        $damageByRange = array(0 => 60, 1 => 20, 2 => 10);

        $ships0 = $gamedata->getShipsInDistance($sourceHex, 0);
        $ships1 = $gamedata->getShipsInDistance($sourceHex, 1);
        $ships2 = $gamedata->getShipsInDistance($sourceHex, 2);

        foreach ($ships2 as $targetShip) {
            //Triad:Order ships are immune - flagged via $triadOrder property on the ship class
            if (!empty($targetShip->triadOrder)) continue;
            if ($targetShip->isDestroyed()) continue;
            if ($targetShip->mine) continue;

            if (isset($ships0[$targetShip->id])) {
                $damage = $damageByRange[0];
            } else if (isset($ships1[$targetShip->id])) {
                $damage = $damageByRange[1];
            } else {
                $damage = $damageByRange[2];
            }
            $this->aoeFlashDamage($targetShip, $shooter, $fireOrder, $sourceHex, $damage, $gamedata);
        }

        $fireOrder->rolled = max(1, $fireOrder->rolled);
    }

    //Apply flash damage to a single target ship or fighter flight.
    //Damage is applied directly without EW/defensive modifiers - Mode 2 auto-hits
    //the generating ship's hex regardless of EW state.
    private function aoeFlashDamage(BaseShip $target, BaseShip $shooter, FireOrder $fireOrder, OffsetCoordinate $sourceHex, int $damage, TacGamedata $gamedata): void {
        if ($target instanceof FighterFlight) {
            foreach ($target->systems as $fighter) {
                if ($fighter == null || $fighter->isDestroyed()) continue;
                $this->doDamage($target, $shooter, $fighter, $damage, $fireOrder, $sourceHex, $gamedata, false);
            }
        } else {
            $tmpLocation = $target->getHitSectionPos(Mathlib::hexCoToPixel($sourceHex), $fireOrder->turn);
            $system = $target->getHitSystem($shooter, $fireOrder, $this, $gamedata, $tmpLocation);
            $this->doDamage($target, $shooter, $system, $damage, $fireOrder, $sourceHex, $gamedata, false, $tmpLocation);
        }
    }

    //Save Mode 2 firing state so getDefensiveHitChangeMod knows to apply range brackets
    //during firing resolution (which happens after Initial Orders phase).
    public function generateIndividualNotes(TacGamedata $gameData, DBManager $dbManager): void {
        switch ($gameData->phase) {
            case 1: //Initial Orders phase - save if Mode 2 was fired
                $ship = $this->getUnit();
                if ($this->isDestroyed() || $ship->isDestroyed()) break;
                foreach ($this->fireOrders as $order) {
                    if ($order->type == 'ballistic' && $order->firingMode == 2 && $order->turn == $gameData->turn) {
                        $this->individualNotes[] = new IndividualNote(
                            -1, TacGamedata::$currentGameID, $gameData->turn, $gameData->phase,
                            $ship->id, $this->id, 'mode2fired', 'Flare mode fired this turn', '1'
                        );
                        break;
                    }
                }
                break;
        }
    }

    public function onIndividualNotesLoaded(TacGamedata $gamedata): void {
        if (!$this->mode2FiredThisTurn) {
            foreach ($this->individualNotes as $note) {
                if ($note->turn == $gamedata->turn && $note->notekey == 'mode2fired') {
                    $this->mode2FiredThisTurn = true;
                    break;
                }
            }
        }
        $this->individualNotes = array();
    }

    //--- DefensiveSystem interface ---

    public function getDefensiveType(): string {
        return "Shield";
    }

    //Returns the EM shield hit change modifier based on current state.
    //Passive: strength 4 always (when powered and not destroyed).
    //Mode 2 turn: range-bracketed values based on shooter distance.
    public function getDefensiveHitChangeMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int {
        if ($this->isDestroyed($turn - 1) || $this->isOfflineOnTurn($turn)) return 0;

        $mode2Active = $this->mode2FiredThisTurn;
        if (!$mode2Active) {
            foreach ($this->fireOrders as $order) {
                if ($order->firingMode == 2 && $order->turn == $turn) {
                    $mode2Active = true;
                    break;
                }
            }
        }

        if ($mode2Active) {
            $distance = Mathlib::getDistanceHex($target, $shooter);
            if ($distance <= 0) return 0;
            if ($distance <= 1) return 4;
            if ($distance <= 2) return 6;
            return 7;
        }

        return $this->passiveShieldStrength;
    }

    //Damage reduction mirrors hit change mod.
    public function getDefensiveDamageMod(BaseShip $target, BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int {
        if ($this->isDestroyed($turn - 1) || $this->isOfflineOnTurn($turn)) return 0;

        $mode2Active = $this->mode2FiredThisTurn;
        if (!$mode2Active) {
            foreach ($this->fireOrders as $order) {
                if ($order->firingMode == 2 && $order->turn == $turn) {
                    $mode2Active = true;
                    break;
                }
            }
        }

        if ($mode2Active) {
            $distance = Mathlib::getDistanceHex($target, $shooter);
            if ($distance <= 0) return 0;
            if ($distance <= 1) return 4;
            if ($distance <= 2) return 6;
            return 7;
        }

        return $this->passiveShieldStrength;
    }


public function stripForJson(): stdClass {
    $strippedSystem = parent::stripForJson();
    $strippedSystem->data = $this->data;
    if ($this->mode2FiredThisTurn) {
        $strippedSystem->mode2FiredThisTurn = true;
    }
    return $strippedSystem;
}

} //endof class FlareGenerator

?>
