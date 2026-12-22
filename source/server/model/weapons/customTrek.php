<?php declare(strict_types=1);
/*file for Star Trek universe weapons*/


/*output is not recharge time (like for B5 warp drives), but rather impulse rating (eg. how much thrust is derived from this system...)*/
class TrekWarpDrive extends JumpEngine{
    //public $name = "TrekWarpDrive";
    public int|string|null $displayName = "Nacelle";
    public ?string $iconPath = "WarpDrive.png";
    public bool $primary = true;
    
	public int|float $repairPriority = 7;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired
    
	
    protected array $possibleCriticals = array( //reduced output reduces available thrust
        12=>"OutputReduced1",
        24=>"OutputReduced2"
	);
	
    function __construct(int $armour, int $maxhealth, int $powerReq, int $output){
        parent::__construct($armour, $maxhealth, $powerReq, $output);
			$this->output = $output; //as JumpEngine doesn't show output really...

		/* JUMP_POINTS_PLAN.md section 9 - a warp nacelle is NOT a B5 jump engine. Trek ships go to
		   warp by themselves and leave nothing behind, so all 130-odd hulls in the Trek trees keep
		   the pre-2026 one-click method: boost in Initial Orders, gone at the end of the turn.
		   Marked on the CLASS rather than on each ship file because every instance of this class is
		   a nacelle - see JumpEngine::markLegacy for what it flips and why it is a flag.

		   ⚠️ MUST come after parent::__construct, which reads its 4th argument as a jump DELAY and
		   sets loadingtime from it. Here that argument is the IMPULSE RATING (TrekImpulseDrive sums
		   the nacelles' outputs for the ship's sublight thrust), so a nacelle rated 6 was claiming a
		   6-turn recharge it does not have.

		   ⭐⭐ false = "MY 4th ARGUMENT IS NOT A JUMP DELAY", and this is the ONLY caller in the tree
		   that passes it (user ruling 2026-08-29: Nacelles are out of scope of the recharge fix).
		   Up to that date markLegacy() reset the recharge to 1/1 for EVERY legacy drive, which was
		   right only here - the Shadow Phasing Drive, the Star Wars Hyperdrive and the BSG FTL Drive
		   all pass a real B5W jump delay and, since Stage 9, all really do spend it phasing in. See
		   JumpEngine::$hasJumpRecharge. */
		$this->markLegacy(false);
    }

     public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		/* Deliberately REPLACES the parent's text rather than appending to it - a nacelle is its own
		   thing and the generic engine wording does not describe it. The jump instruction is
		   restated here because of that replacement, not in addition to it. */
        $this->data["Special"] = "Nacelle is an FTL Drive, as well as element of sublight drive system. Provides thrust in amount equal to system rating.";
        $this->data["Special"] .= "<br>Boost in Initial Orders to go to warp at end of turn.";
        $this->data["Special"] .= "<br>WARNING - Going to warp REMOVES ship from rest of the battle.";
        $this->data["Special"] .= "<br>If the Nacelle is damaged, the ship has a % chance of being destroyed instead.";
    }
}


//ImpulseDrive - basically an engine with rating calculated from ships' WarpDrive

//remember to plug WarpDrives to the ImpulseDrive at design stage!
class TrekImpulseDrive extends Engine{
	//public $iconPath = "engineTechnical.png";
	public ?string $iconPath = "engine.png";
    public ?string $name = "engine";
    public int|string|null $displayName = "Engine";
    public bool $primary = true;
    public bool $isPrimaryTargetable = false;
    //public $boostable = false;//CAN boost!
    public ?string $outputType = "thrust";
	public int|array $baseOutput = 0;
	
	private array $warpDrives = array();
	
	
    protected array $possibleCriticals = array( //as actual output is minima, so should be crits!	     
        16=>"OutputReduced1",
        22=>"OutputReduced2",
        28=>"ForcedOfflineOneTurn"
	/*original Engine crits:    
        15=>"OutputReduced2",
        21=>"OutputReduced4",
        28=>"ForcedOfflineOneTurn"
	*/
    );
	
    
    function __construct(int $armour, int $maxhealth, int $powerReq, int $output, int $boostEfficiency){
        parent::__construct($armour, $maxhealth, $powerReq, $output, $boostEfficiency ); //($armour, $maxhealth, $powerReq, $output, $boostEfficiency
		$this->baseOutput = $output;
    }
    
	function addThruster(ShipSystem $thruster): void{
		if($thruster) $this->warpDrives[] = $thruster;
	}
	
	
	public function setSystemDataWindow(int|float|null $turn): void{
		//$this->output = $this->getOutput();	
		parent::setSystemDataWindow($turn); 	
		$this->output = $this->getOutput();	
		$this->data["Efficiency"] = $this->boostEfficiency;
		$this->data["Special"] = "Impulse Drive - basically an Engine with basic output calculated from Nacelle outputs in addition to its own.";  
	}
	
	
    public function getOutput(): int|float{ 
		$this->output = $this->baseOutput;//reset base value!
	    	/*11.11.2024 - Marcin Sawicki - use basic output only, as front end accounts for criticals again!
		$output = max(0,parent::getOutput());//criticals cannot bring base output below 0
  		*/
	    	$output = $this->output; //corrected version 11.11.2024
		//count thrust from Warp Drives
		foreach($this->warpDrives as $thruster){
			$output += max(0,$thruster->getOutput());//cannot provide negative output!
		}			
        return $output;        
    } //endof function getOutput
	
	
	public function stripForJson(): stdClass{
		//$this->output = $this->getOutput();	
        $strippedSystem = parent::stripForJson();
        $strippedSystem->output = $this->getOutput();	
		//$strippedSystem->data = $this->data;	
        return $strippedSystem;
    }
	
}//endof class TrekImpulseDrive


class TrekPhaserBase extends Raking { //common Phaser things like color
        public string $animation = "laser";
        public array $animationColor = array(225, 0, 0);	
}




class TrekDisruptorBase extends Weapon { //centralize armor interactions and color

		public array $animationColor = array(142, 252, 13);
	
		public int $reduceFacing = 0; //reduce armor of facing structure (compard with total damage done - Armor reduced if damage exceeds this variable)
		public int $reduceSystem = 0; //reduce armor of system hit, except Structure (compared with immediate damage done)
		public int $reduceStructure = 0; //reduce armor of Structure hit  (compared with immediate damage done)
		
		
}





class TrekLtPhaseCannon extends TrekPhaserBase{
		public ?string $name = "TrekLtPhaseCannon";
        public int|string|null $displayName = "Light Phase Cannon";
        public ?string $iconPath = "TrekLightPhaseCannon.png";
        //public $animationExplosionScale = 0.2;

        public int $raking = 6;
        
        public int|float $intercept = 2;
		public int $priority = 8; //light Raking		
		public int $priorityAF = 8; //light Standard
		
        public int|float|null $loadingtime = 1;
		
        public int|float $rangePenalty = 1;
        public array $fireControl = array(3, 3, 2);

        public string $damageType = "Raking";
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Raking");

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 4;
			if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
		
		/*
	public function setSystemDataWindow($turn){
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Does damage in raking mode (6)";
	}
	*/
	
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }

}//end of class Trek Light Phase Cannon




class TrekPhaseCannon extends TrekPhaserBase{
		public ?string $name = "TrekPhaseCannon";
        public int|string|null $displayName = "Phase Cannon";
        public ?string $iconPath = "TrekPhaseCannon.png";
        //public $animationExplosionScale = 0.3;

        public int $raking = 8;
        
        public int|float $intercept = 2;
		public int $priority = 7; //heavy Raking - they are light Raking technically, but among Federation weapons they're heavier ones
		public int $priorityAF = 6; //count as moderately strong vs fighters
		
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 2;
		
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(2, 2, 2);

        public string $damageType = "Raking";
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Raking");

	 	public function getInterceptRating(int|float|null $turn): int{
			return 2;
		}

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 6;
			if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
			$this->data["Special"] .= "Can fire accelerated ROF for less damage:";  
			$this->data["Special"] .= "<br> - 1 turn: 1d10+3"; 
			$this->data["Special"] .= "<br> - 2 turns: 2d10+12"; 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->turnsloaded){
            	case 1:
                	return Dice::d(10)+3;
			    	break;
            	default:
                	return Dice::d(10,2)+12;
			    	break;
        	}
		return null; }

 		public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 4 ;
                    break;
                default:
                    $this->minDamage = 14 ;  
                    break;
            }
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 13 ;
                    break;
                default:
                    $this->maxDamage = 32 ;  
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

}//end of class Trek Phase Cannon



class TrekHvyPhaseCannon extends TrekPhaserBase{
		public ?string $name = "TrekHvyPhaseCannon";
        public int|string|null $displayName = "Heavy Phase Cannon";
        public ?string $iconPath = "TrekHeavyPhaseCannon.png";
        //public $animationExplosionScale = 0.35;

        public int $raking = 10;
        
        public int|float $intercept = 1;
		public int $priority = 6; //technically light Raking, but they're heaviest Raking guns that early Federation has - and stand out in the context of Federation fleet  		
		public int $priorityAF = 5; //count as strong vs fighters
		
        public int|float|null $loadingtime = 2;
		public int|float|null $normalload = 3;
		
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(0, 2, 3);

        public string $damageType = "Raking";
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Raking");

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 8;
			if ( $powerReq == 0 ) $powerReq = 5;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
			$this->data["Special"] .= "Can fire accelerated ROF for less damage:";  
			$this->data["Special"] .= "<br> - 2 turns: 2d10+8"; 
			$this->data["Special"] .= "<br> - 3 turns: 3d10+12"; 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->turnsloaded){
            	case 1:
                	return Dice::d(10,2)+8;
			    	break;
            	default:
                	return Dice::d(10,3)+12;
			    	break;
        	}
		return null; }

 		public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 10 ;
                    break;
                default:
                    $this->minDamage = 15 ;  
                    break;
            }
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 28 ;
                    break;
                default:
                    $this->maxDamage = 42 ;  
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

}//end of class Trek Heavy Phase Cannon


//Pulse weapon based on Light Phase Cannon
class TrekPhasedPulseCannon extends Pulse{ //NOT TrekPhaserBase!
		public ?string $name = "TrekPhasedPulseCannon";
        public int|string|null $displayName = "Phased Pulse Cannon";
        public ?string $iconPath = "TrekPulsePhaseCannon.png";
        //public $animationExplosionScale = 0.2;		
        public array $animationColor = array(225, 0, 0);	
        
        public int|float $intercept = 2;
		public int $priority = 3; //very light Standard
		
        public int|float|null $loadingtime = 1;
		
        public int|float $rangePenalty = 1.5; //-3/2 hexes
        public array $fireControl = array(3, 2, 2);

        public string $damageType = "Pulse";
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Pulse");

		//Pulse data:		
        public int|float $grouping = 20; //+1 hit per 4 below target number
        public int|float $maxpulses = 6;
		protected int $useDie = 5; //die used for base number of hits
		

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 5;
			if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
			
        public function getDamage(?FireOrder $fireOrder): int{        return 7;   }
}//end of class TrekPhasedPulseCannon

//Pulse weapon based on Light Phase Cannon
class TrekPhasedPulseAccelerator extends Pulse{ //NOT TrekPhaserBase!
		public ?string $name = "TrekPhasedPulseAccelerator";
        public int|string|null $displayName = "Phased Pulse Accelerator";
        public ?string $iconPath = "TrekPulsePhaseAccel.png";
        //public $animationExplosionScale = 0.2;		
        public array $animationColor = array(225, 0, 0);	
        
        public int|float $intercept = 2;
		public int $priority = 4; //light Standard
		public array $priorityArray = array(1=>4,2=>3); //light to very light Standard
		
        public int|float|null $loadingtime = 2;
        public array $loadingtimeArray = array(1=>2,2=>1);
		
        public int|float $rangePenalty = 0.66; //-2/3 hexes at full power, -3/2 hexes accelerated
        public array $rangePenaltyArray = array(1=>0.66,2=>1.5);
        public array $fireControl = array(2, 3, 3);

        public string $damageType = "Pulse";
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Full", 2 => "Light");

		//Pulse data:		
        public int|float $grouping = 20; //+1 hit per 4 below target number
        public int|float $maxpulses = 6;
		protected int $useDie = 5; //die used for base number of hits
		

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 7;
			if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
			
		
		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
				$this->data["Special"] .= "Can fire as lighter weapon after 1 turn of charging.";
		}
	
	
        public function getDamage(?FireOrder $fireOrder): int|float|null{
			switch($this->firingMode){
				case 1:
					return 9; //full
					break;
				case 2:
					return 7; //light
					break;	
			}
		return null; }
}//end of class TrekPhasedPulseAccelerator



class TrekPhaser extends TrekPhaserBase{
		public ?string $name = "TrekPhaser";
        public int|string|null $displayName = "Phaser";
        public ?string $iconPath = "TrekPhaserM.png"; 
        //public $animationExplosionScale = 0.3;

        public int $raking = 10;
        
        public int|float $intercept = 2;
	    public int $priority = 7; //heavy Raking - they are light Raking technically, but among Federation weapons they're heavier ones
		public int $priorityAF = 6; //count as moderately strong vs fighters
		
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 2;
		
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(3, 3, 3);

        public string $damageType = "Raking";
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Raking");

	 	public function getInterceptRating(int|float|null $turn): int{
			return 2;
		}

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 7;
			if ( $powerReq == 0 ) $powerReq = 5;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
			$this->data["Special"] .= "Can fire accelerated ROF for less damage:";  
			$this->data["Special"] .= "<br> - 1 turn: 1d10+4"; 
			$this->data["Special"] .= "<br> - 2 turns: 2d10+14"; 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->turnsloaded){
            	case 0:
            	case 1:
                	return Dice::d(10)+4;
			    	break;
            	default:
                	return Dice::d(10,2)+14;
			    	break;
        	}
		return null; }

 		public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 5 ;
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
                default:
                    $this->maxDamage = 34 ;  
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

}//end of class TrekPhaser




class TrekPhaserLance extends TrekPhaserBase{
		public ?string $name = "TrekPhaserLance";
        public int|string|null $displayName = "Phaser Lance";
        public ?string $iconPath = "TrekPhaserLanceM.png"; 
        public string $animation = "laser";
        //public $animationExplosionScale = 0.4;
	//public $animationExplosionScaleArray = array(1=>0.4, 2=>0.3); 

        public int $raking = 10;
        
        public int|float $intercept = 2;
		public int $priority = 7; //technically light Raking, but borderline - and they're by far heaviest weapons that Federation has - hence 'heavy Raking' status
		public array $priorityArray = array(1=>6, 2=>7);		
		public int $priorityAF = 3; //Lances are very heavy vs fighers, Phasers high end mediums
		public array $priorityAFArray = array(1=>3, 2=>6);		
		
        public int|float|null $loadingtime = 2;
    	public array $gunsArray = array(1=>1, 2=>2); //one Lance, but two Beam shots!
		
        public array $rangePenaltyArray = array(1=>0.33, 2=>0.5);
        public array $fireControlArray = array( 1=>array(0, 4, 4), 2=>array(2, 3, 3) ); 
	

        public string $damageType = "Raking";
		public array $damageTypeArray = array(1=>'Raking', 2=>'Raking'); 
		public string $weaponClass = "Particle";
		public array $weaponClassArray = array(1=>'Particle', 2=>'Particle');
		public array $firingModes = array( 1 => "Lance", 2=> "Dual Phasers");
		public int|string|null $firingMode = 1;
		
		

	 	public function getInterceptRating(int|float|null $turn): int{
			return 2;
		}

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 10;
			if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Can fire as either:";  
			$this->data["Special"] .= "<br> - Phaser Lance: single shot, improved range, damage and antiship FC"; 
			$this->data["Special"] .= "<br> - Dual Phasers: two regular Phaser shots."; 
			$this->data["Special"] .= "<br>Cannot fire accelerated."; 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
			switch($this->firingMode){
				case 1:
					return Dice::d(10, 3)+14; //Phaser Lance
					break;
				case 2:
					return Dice::d(10, 2)+14; //Phaser
					break;	
			}
		return null; }

 		public function setMinDamage(): void{
			switch($this->firingMode){
				case 1:
					$this->minDamage = 17; //Phaser Lance
					break;
				case 2:
					$this->minDamage = 16; //Phaser
					break;	
			}
		}
             
        public function setMaxDamage(): void{
			switch($this->firingMode){
				case 1:
					$this->maxDamage = 44; //Phaser Lance
					break;
				case 2:
					$this->maxDamage = 34; //Phaser
					break;	
			}
		}
}//end of class TrekPhaserLance


class TrekLightPhaser extends TrekPhaserBase{
		public ?string $name = "TrekLightPhaser";
        public int|string|null $displayName = "Light Phaser";
        public ?string $iconPath = "TrekPhaserL.png"; 
        //public $animationExplosionScale = 0.3;

        public int $raking = 8;
        
        public int|float $intercept = 2;
		public int $priority = 8; //light Raking	
		public int $priorityAF = 8; //...light Standard vs fighters
		
        public int|float|null $loadingtime = 1;
		
        public int|float $rangePenalty = 1.0;
        public array $fireControl = array(4, 3, 2);

        public string $damageType = "Raking";
		public string $weaponClass = "Particle";
		public int|string|null $firingMode = "Raking";

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 4;
			if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16 ;      }

}//end of class TrekLightPhaser


class TrekLightPhaserLance extends TrekPhaserBase{
		public ?string $name = "TrekLightPhaserLance";
        public int|string|null $displayName = "Light Phaser Lance";
        public ?string $iconPath = "TrekPhaserLanceL.png";
        public string $animation = "laser";
        //public $animationExplosionScale = 0.4;
	//public $animationExplosionScaleArray = array(1=>0.4, 2=>0.3); 

        public int $raking = 8;
        
        public int|float $intercept = 2;
		public int $priority = 7; //light Raking... but they still stand out among Federation weapons, at least in Lance mode	
		public array $priorityArray = array(1=>7, 2=>8); 
    	public array $gunsArray = array(1=>1, 2=>2); //one Lance, but two Beam shots!
		public int $priorityAF = 7;
		public array $priorityAFArray = array(1=>7, 2=>8); 
		
        public int|float|null $loadingtime = 1;
		
        public array $rangePenaltyArray = array(1=>1.0, 2=>1.0);
        public array $fireControlArray = array( 1=>array(3, 3, 3), 2=>array(4, 3, 2) ); 

        public string $damageType = "Raking";
		public array $damageTypeArray = array(1=>'Raking', 2=>'Raking'); 
		public string $weaponClass = "Particle";
		public array $weaponClassArray = array(1=>'Particle', 2=>'Particle');
		public array $firingModes = array( 1 => "Lance", 2=> "Dual Phasers");
		public int|string|null $firingMode = 1;

	 	public function getInterceptRating(int|float|null $turn): int{
			return 2;
		}

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 6;
			if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Can fire as either:";  
			$this->data["Special"] .= "<br> - Light Phaser Lance: single shot with improved damage"; 
			$this->data["Special"] .= "<br> - Dual Phasers: two regular Light Phaser shots."; 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
			switch($this->firingMode){
				case 1:
					return Dice::d(10, 2)+6; //Light Phaser Lance
					break;
				case 2:
					return Dice::d(10, 1)+6; //Light Phaser
					break;	
			}
		return null; }

 		public function setMinDamage(): void{
			switch($this->firingMode){
				case 1:
					$this->minDamage = 8; //Light Phaser Lance
					break;
				case 2:
					$this->minDamage = 7; //Light Phaser
					break;	
			}
		}
             
        public function setMaxDamage(): void{
			switch($this->firingMode){
				case 1:
					$this->maxDamage = 26; //Light Phaser Lance
					break;
				case 2:
					$this->maxDamage = 16; //Light Phaser
					break;	
			}
		}
		
}//end of class TrekLightPhaserLance



    class TrekPlasmaBurst extends Plasma{

        public ?string $name = "TrekPlasmaBurst";
        public int|string|null $displayName = "Plasma Burst";
        public string $animation = "trail";
        //public $animationColor = array(75, 250, 90);
        //public $animationExplosionScale = 0.15;
	    
    	public int|float $rangeDamagePenalty = 1;

        public int|float $intercept = 0;
        public int|float|null $loadingtime = 1;
        public $addedDice;
        public int $priority = 6;

        public int|bool $boostable = true;
        public $boostEfficiency = 1;
        public ?int $maxBoostLevel = 1;

        public array $firingModes = array(
            1 => "Standard"
        );

        public int|float $rangePenalty = 1;
        public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals
        //private $damagebonus = 10;

        public string $damageType = "Standard"; 
        public string $weaponClass = "Plasma"; 

        public function setSystemDataWindow(int|float|null $turn): void{
            $boost = $this->getExtraDicebyBoostlevel($turn);            
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            } 
            $this->data["Special"] .= 'Double power boosts damage from 2d6 to 4d6 and forces a critical roll at a +10 penalty.';
            $this->data["Boostlevel"] = $boost;
        }

        private function getExtraDicebyBoostlevel(int|float|string|null $turn): int{
            $add = 0;
            switch($this->getBoostLevel($turn)){
                case 1:
                    $add = 2;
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

        public function getDamage(?FireOrder $fireOrder): int|float{
            $add = $this->getExtraDicebyBoostlevel($fireOrder->turn);
            $dmg = Dice::d(6, (2 + $add)) +0;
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
            $this->minDamage = 2 + ($boost * 1) + 0;
        }

        public function setMaxDamage(): void{
            $turn = TacGamedata::$currentTurn;
            $boost = $this->getBoostLevel($turn);
            $this->maxDamage = 12 + ($boost * 6) + 0;
        }

        public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
		$currBoostlevel = $this->getBoostLevel($gamedata->turn);
            parent::fire($gamedata, $fireOrder);
		
            // If fully boosted: force a critical roll (with hefty penalty)
            if($currBoostlevel === $this->maxBoostLevel){
				$this->critRollMod += 10;
            	$this->forceCriticalRoll = true;
            }
        }
		
    }  //end of class TrekPlasmaBurst



class TrekSpatialTorp extends Torpedo{
        public ?string $name = "TrekSpatialTorp";
        public int|string|null $displayName = "Spatial Torpedo";
		    public ?string $iconPath = "EWRocketLauncher.png";
			
        public string $animation = "bolt";
        public array $animationColor = array(100, 100, 100); //color of projectile
        //public $animationExplosionScale = 0.2; //indicates projectile size

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 12;
		public int $distanceRange = 18;
		
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 1, 1); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //light Standard weapon
	    
	public int|string|null $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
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
			$this->data["Special"] .= 'Benefits from offensive EW.';			
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{ 
		
			return Dice::d(6, 2)+2;   
		}

        public function setMinDamage(): void{     $this->minDamage = 4;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14;      }
		
}//endof TrekSpatialTorp



class TrekPhotonicTorp extends Torpedo{
        public ?string $name = "TrekPhotonicTorp";
        public int|string|null $displayName = "Photonic Torpedo";
		    public ?string $iconPath = "TrekPhotonicTorpedo.png";
		
        public string $animation = "torpedo";
        public array $animationColor = array(255, 188, 0); //let's make it yellowish
        //public $animationExplosionScale = 0.2;
		

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 15;
		public int $distanceRange = 25;
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 1, 1); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 4; //Standard weapon
	    
	public int|string|null $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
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
			$this->data["Special"] .= 'Benefits from offensive EW.';			
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{ 
		
			return Dice::d(6, 2)+6;   
		}

        public function setMinDamage(): void{     $this->minDamage = 8;      }
        public function setMaxDamage(): void{     $this->maxDamage = 18;      }
		
}//endof TrekPhotonicTorp




class TrekPhotonTorp extends Torpedo{
        public ?string $name = "TrekPhotonTorp";
        public int|string|null $displayName = "Photon Torpedo";
		    public ?string $iconPath = "TrekPhotonicTorpedo.png";
			
			public string $animation = "torpedo";
        public array $animationColor = array(255, 188, 0); //let's make it yellowish
        //public $animationExplosionScale = 0.35;

        public bool $useOEW = true; //torpedo
        public bool $ballistic = true; //missile
        public int|float $range = 20;
		public int $distanceRange = 30;
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
	public int $priority = 5; //Standard Medium weapon; maybe even heavy...
	    
	public int|string|null $firingMode = 'Ballistic'; //firing mode - just a name essentially
	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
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
			$this->data["Special"] .= 'Benefits from offensive EW.';			
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{ 		
		return Dice::d(6, 3)+6;   
	}

        public function setMinDamage(): void{     $this->minDamage = 9;      }
        public function setMaxDamage(): void{     $this->maxDamage = 24;      }
		
}//endof TrekPhotonTorp



class HvyPlasmaProjector extends Raking{
	public ?string $name = "HvyPlasmaProjector";
	public int|string|null $displayName = "Heavy Plasma Projector";
	public ?string $iconPath = "HeavyPlasmaProjector.png";
	public string $animation = "laser";
	public array $animationColor = array(75, 250, 90);
        //public $animationExplosionScale = 0.5; 
	
	public int $priority = 7; //heavy Raking weapon

	public int|float $rangeDamagePenalty = 0.25;
	public int|float|null $loadingtime = 4;
	public int $raking = 8;
	public int|float $rangePenalty = 0.33;
	public array $fireControl = array(null, 2, 4);

	public string $damageType = "Raking";
	public string $weaponClass = "Plasma";	
	public array $firingModes = array(1 => "Raking");

	function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 11;
			if ( $powerReq == 0 ) $powerReq = 8;
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Damage reduced by 1 point per 4 hexes.";
			//$this->data["Special"] .= "<br>Does damage in raking(8) mode ";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,5)+10;   }
	public function setMinDamage(): void{     $this->minDamage = 15;      }
	public function setMaxDamage(): void{     $this->maxDamage = 60;      }

}// End of class HvyPlasmaProjector


class LtPlasmaProjector extends Raking{
	public ?string $name = "LtPlasmaProjector";
	public int|string|null $displayName = "Light Plasma Projector";
	public ?string $iconPath = "LightPlasmaProjector.png";
	public string $animation = "laser";
	public array $animationColor = array(75, 250, 90);
        //public $animationExplosionScale = 0.3;
	
	public int $priority = 5;

	public int|float $rangeDamagePenalty = 0.5;
	public int|float|null $loadingtime = 2;
	public int $raking = 8;
	public int|float $rangePenalty = 1;
	public array $fireControl = array(1, 2, 2);

	public string $damageType = "Raking";
	public string $weaponClass = "Plasma";	
	public array $firingModes = array(1 => "Raking");

	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 6;
			if ( $powerReq == 0 ) $powerReq = 3;
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Damage reduced by 1 points per 2 hexes.";
			//$this->data["Special"] .= "<br>Does damage in raking(8) mode";
			$this->data["Special"] .= "<br>Ignores half of armor.";
	}
			
    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10,2)+5;   }
	public function setMinDamage(): void{     $this->minDamage = 7;      }
	public function setMaxDamage(): void{     $this->maxDamage = 25;      }
}// End of class LtPlasmaProjector



/* Star Trek shield projection
 note this is NOT a shield as far as FV recognizes it!
*/
//class TrekShieldProjection extends ShipSystem{
class TrekShieldProjection extends Shield implements DefensiveSystem { //defensive values of zero, but still formally there to display arcs!
    public ?string $name = "TrekShieldProjection";
    public int|string|null $displayName = "Shield Projection";
    public bool $primary = true;
	public bool $isPrimaryTargetable = false; //shouldn't be targetable at all, in fact!
	public bool $isTargetable = false; //cannot be targeted ever!
    public ?string $iconPath = "TrekShieldProjectionF.png"; //overridden anyway - to indicate proper direction
	public bool $isCloaked = false;
	protected bool $doCountForCombatValue = false; //don't count when estimating remaining combat value - shields are overloaded and regenerating all the time, do not represent permanent loss of combat ability
    
	protected array $possibleCriticals = array(); //no criticals possible

public bool $canOffLine = true;
	
	//Shield Projections cannot be repaired at all!
	public int|float $repairPriority = 0;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired

	private array $projectorList = array();
	
    
    function __construct(int $armor, int $maxhealth, int $rating, int $startArc, int $endArc, string $side = 'F'){ //parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$this->iconPath = 'TrekShieldProjection' . $side . '.png';
		parent::__construct($armor, $maxhealth, 0, $rating, $startArc, $endArc);
		$this->output=$rating;//output is displayed anyway, make it show something useful... in this case - number of points absorbed per hit
			}
	
    public function setCritical(?Critical $critical, int|float|null $turn = 0): void{ //do nothing, shield projection should not receive any criticals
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
		/*		
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		*/
		/*
		$this->data["Special"] = "Defensive system absorbing damage from hits before projectile touches actual hull.";
		$this->data["Special"] .= "<br>Can absorb up to " .$this->output ." damage points per hit, ";
		$this->data["Special"] .= "including " . $this->armour . " without reducing capacity for further absorption.";
		$this->data["Special"] .= "<br>Protects from every separate impact (eg. every rake!) separately.";
		$this->data["Special"] .= "<br>System's health represents damage capacity. If it is reduced to zero system will cease to function.";
		$this->data["Special"] .= "<br>Will not fall on its own unless its structure block is destroyed.";
		$this->data["Special"] .= "<br>This is NOT a shield as far as any shield-related interactions go.";
		*/
		$absorb = $this->output - $this->armour;
		$this->data["Special"] = "Absorbs damage from incoming shots before they reach the hull.";
		$this->data["Special"] .= "<br>Absorbs up to " . $absorb . " damage per hit after projection armour, against each impact (e.g. every rake) separately.";
		$this->data["Special"] .= "<br>Projection armour cannot absorb more than half of any impact.";
		$this->data["Special"] .= "<br>Its structure is its damage capacity: at zero it stops working. Cannot be destroyed unless its structure block is.";
		$this->data["Special"] .= "<br>NOT a shield for any shield-related interactions.";
		
		$this->outputDisplay = $this->armour . '/' . $absorb . '/' . $this->getRemainingCapacity();//override on-icon display default
	}	
	
	public function getRemainingCapacity(): int|float{
		return $this->getRemainingHealth();
	}
	
	public function getUsedCapacity(): int|float{
		return $this->getTotalDamage();
	}
	
	public function absorbDamage(?BaseShip $ship,?TacGamedata $gamedata,int|float|null $value, ?int $fireOrderid = -1, ?int $shooterid = null, ?int $weaponid = null): void{ //or dissipate, with negative value
		//$fireOrderid ties what the projection soaked to the shot that caused it. The combat log finds
		//a shot's damage by matching entries on fireorderid (weaponManager.getDamagesCausedBy), so
		//without it a fully absorbed shot read as "damaged for 0" and looked like nothing happened.
		//Regeneration from the projectors passes no id and stays unlinked (-1), so it is never
		//reported as damage from a shot.
		//$shooterid/$weaponid: an order the SERVER creates mid-resolution (terrain collisions, proximity
		//mines, auto-rams) has no id yet (-1). DBManager::submitDamages back-fills those from the row's
		//shooter + weapon, exactly as it does for the hit's own row, so the absorbed amount lands on the
		//same order as the damage it reduced.
		$damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $value, 0, 0, $fireOrderid, false, false, "Absorb/Regenerate!", "TrekShieldProjection", $shooterid, $weaponid);
		$damageEntry->updated = true;
		$this->damage[] = $damageEntry;
	}



	//decision whether this system can protect from damage - value used only for choosing strongest shield to balance load.
	public function doesProtectFromDamage(int|float|null $expectedDmg, ?ShipSystem $systemProtected = null, int|bool|null $damageWasDealt = false, int|float|null $inflictingShots = 1, bool $isUnderShield = false, ?BaseShip $shooter = null): int|float {
		$ship = $this->getUnit(); //GTS
		if($damageWasDealt || $isUnderShield) return 0; //does not protect from overkill damage, just first impact. Also does not protect from internal damage.
		if($ship->isCloaked) return 0; //shield is not active when cloaked    GTS

		$remainingCapacity = $this->getCapacityAgainstShooter($this->getRemainingCapacity(), $shooter); //Walkers of Sigma-957: a fleet that has scanned this race cannot be stopped by this pool's last N points
		$protectionValue = 0;
		if($remainingCapacity>0){
			$protectionValue = ($remainingCapacity / $inflictingShots) + $this->armour; //distribute capacity over shots
		}
		return $protectionValue;
	}
	//actual protection
	public function doProtect(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon, ?ShipSystem $systemProtected, int|float|null $effectiveDamage,int|float $effectiveArmor): int|array{ //hook for actual effect of protection - return modified values of damage and armor that should be used in further calculations

		$ship = $this->getUnit(); //GTS
		$returnValues=array('dmg'=>$effectiveDamage, 'armor'=>$effectiveArmor);
		if($ship->isCloaked) return $returnValues; //shield is not active when cloaked    GTS - damage and armour as they came (was 0: the caller reads ['dmg'] / ['armor'])
		$damageToAbsorb=$effectiveDamage; //shield works BEFORE armor
		$damageAbsorbed=0;

		if($damageToAbsorb<=0) return $returnValues; //nothing to absorb

		$remainingCapacity = $this->getCapacityAgainstShooter($this->getRemainingCapacity(), $shooter); //Walkers of Sigma-957: a fleet that has scanned this race cannot be stopped by this pool's last N points
		$absorbedDamage = 0;

		if($remainingCapacity>0) { //else projection does not protect
			$absorbedFreely = 0;
			//first, armor takes part
			$absorbedFreely = min($this->armour, (floor($damageToAbsorb/2)));
			$damageToAbsorb += -$absorbedFreely;
			//next, actual absorbtion
			$absorbedDamage = min($this->output - $this->armour, $remainingCapacity, $damageToAbsorb ); //no more than output (modified by already accounted for armor); no more than remaining capacity; no more than damage incoming
			$damageToAbsorb += -$absorbedDamage;
			if($absorbedDamage>0){ //mark!
				$this->absorbDamage($target,$gamedata,$absorbedDamage, $fireOrder->id, ($shooter ? $shooter->id : null), ($weapon ? $weapon->id : null));//link to the shot so the combat log can report it
			}
			$returnValues['dmg'] = $damageToAbsorb;
			$returnValues['armor'] = min($damageToAbsorb, $returnValues['armor']);
		}
		
		return $returnValues;
	} //endof function doProtect
	    
	function addProjector(ShipSystem $projector): void{
		if($projector) $this->projectorList[] = $projector;
	}
	
	//effects that happen in Critical phase (after criticals are rolled) - replenishment from active projectors 
	public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
		
		parent::criticalPhaseEffects($ship, $gamedata);//Call parent to apply effects like Limpet Bore.
					
		if($this->isDestroyed()) return; //destroyed system does not work... but other critical phase effects may work even if destroyed!
		
		$activeProjectors = 0;
		$projectorOutput = 0;
		$toReplenish = 0;
		
		foreach($this->projectorList as $projector){
			if ( ($projector->isDestroyed($gamedata->turn))
			     || ($projector->isOfflineOnTurn($gamedata->turn))
			) continue;
			$activeProjectors++;
			$projectorOutput += $projector->getOutputOnTurn($gamedata->turn);
		}
		/*after all - shield will NOT fall!
		if($activeProjectors <= 0){ //no active projectors - shield is falling!
			$toReplenish = -$this->getRemainingCapacity();	
			*/
		if($activeProjectors > 0){ //active projectors present - reinforce shield!
			$toReplenish = min($projectorOutput,$this->getUsedCapacity());		
		}
		
		if($toReplenish != 0){ //something changes!
			$this->absorbDamage($ship,$gamedata,-$toReplenish);
		}
	} //endof function criticalPhaseEffects
	
	public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();

		$strippedSystem->outputDisplay = $this->outputDisplay;
		
        return $strippedSystem;
	}
}//endof class TrekShieldProjection


/* Star Trek shield projector
 reinforces shield projection (and prevents it from falling)
 actual reinforcing (and falling) is done from Projection's own end, Projector just is (needs to be plugged into appropriate projection at design stage
*/
//class TrekShieldProjector extends ShipSystem{
class TrekShieldProjector  extends Shield implements DefensiveSystem { //defensive values of zero, but still formally there to display arcs!
    public ?string $name = "TrekShieldProjector";
    public int|string|null $displayName = "Shield Projector";
	public bool $isPrimaryTargetable = true; //projector can be targeted even on PRIMARY, like a weapon!
    public ?string $iconPath = "TrekShieldProjectorF.png"; //overridden anyway - to indicate proper direction
    public int|bool $boostable = true; //$this->boostEfficiency and $this->maxBoostLevel in __construct()  
	public $boostEfficiency = 1; //flat boost cost of 1 Power per 1 additional point of shielding regained
    public int|array $baseOutput = 0; //base output, before boost
    
	
    protected array $possibleCriticals = array(
            16=>"OutputReduced1",
            25=>"OutputReduced2" );
	
	public int|float $repairPriority = 7;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired

    
    function __construct(int $armor, int $maxhealth, int $power, int $rating, int $startArc, int $endArc, string $side = 'F'){ //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$this->iconPath = 'TrekShieldProjector' . $side . '.png';
		parent::__construct($armor, $maxhealth, $power, $rating, $startArc, $endArc);
		$this->baseOutput = $rating;
		$this->maxBoostLevel = $rating; //maximum double effect		
	}
	
	
    public function getDefensiveHitChangeMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{ //no defensive hit chance change
            return 0;
    }
	public function getDefensiveDamageMod(BaseShip $target, ?BaseShip $shooter, array|OffsetCoordinate|null $pos, int|float|null $turn, ShipSystem $weapon): int{ //no shield-like damage reduction
		return 0;
	}
    private function checkIsFighterUnderShield(BaseShip $target, ?BaseShip $shooter): bool{ //no flying under shield
        return false;
    }

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn); 
		$this->data["Special"] = "Shield projector - replenishes structure of appropriate Shield Projection by Projector's rating at end of turn.";
		$this->data["Special"] .= "<br>Can be boosted.";
	}	
	
    public function getOutputOnTurn(int|float|null $turn): int|float{
        $output = $this->getOutput() + $this->getBoostLevel($turn);
        return $output;
    }
	
	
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
		
} //endof class TrekShieldProjector



//fighter systems don't get damaged - so fighter tendrils need to store damage by way of notes
class TrekShieldFtr extends ShipSystem{
    public ?string $name = "TrekShieldFtr";
    public int|string|null $displayName = "Shield Projection";
	public ?string $iconPath = "TrekShieldProjectionF.png";
	
	private int $recharge = 0; //recharge rate
	private int|float $usedCapacityTotal=0;
	private array $thisTurnEntries=array();
    
	//Diffuser Tendrils cannot be repaired at all!
	public int|float $repairPriority = 0;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired



    function __construct(int $armor,int $maxhealth, int $rating, int $recharge){ 
		parent::__construct($armor, $maxhealth, 0, 360);
		$this->recharge = $recharge;
		$this->output=$rating;//output is displayed anyway, make it show something useful...
		
	}

    
	public function setSystemDataWindow(int|float|null $turn): void{
		//add information about damage stored - ships do have visual reminder about it, but fighters do not!
		parent::setSystemDataWindow($turn); 
		
		$this->data["Capacity available/max"] = $this->getRemainingCapacity() . '/' . $this->maxhealth;
		$this->data["Armor"] = $this->armour;
		$this->data["Recharge"] = $this->recharge;
		
		/*
		$this->data["Special"] = "Defensive system absorbing damage from hits before projectile touches actual hull.";
		$this->data["Special"] .= "<br>Can absorb up to " .$this->output ." damage points per hit, ";
		$this->data["Special"] .= "including " . $this->armour . " without reducing capacity for further absorption.";
		$this->data["Special"] .= "<br>Regenerates at end of turn, after firing. Regeneration rate is doubled if fighter doesn't use its direct fire weapons.";
		*/
		
		$absorb = $this->output - $this->armour;
		$this->data["Special"] = "Absorbs damage from incoming shots before they reach the hull.";
		$this->data["Special"] .= "<br>Absorbs up to " . $absorb . " damage per hit after projection armour.";
		$this->data["Special"] .= "<br>Projection armour cannot absorb more than half of any impact.";
		$this->data["Special"] .= "<br>Stops working when its capacity reaches zero.";
		$this->data["Special"] .= "<br>Recharges at end of turn, after firing - at double rate if the fighter does not use its direct-fire weapons.";
		$this->data["Special"] .= "<br>NOT a shield for any shield-related interactions.";
		
		$this->outputDisplay = $this->armour . '/' . $absorb . '/' . $this->getRemainingCapacity();//override on-icon display default
	}	
	
	/*always redefine $this->data due to current capacity info*/
	public function stripForJson(): stdClass{
        $strippedSystem = parent::stripForJson();
        $strippedSystem->data = $this->data;		
        return $strippedSystem;
    }
	
	
	public function getRemainingCapacity(): int|float{
		return $this->maxhealth - $this->usedCapacityTotal;
	}
	
	public function getUsedCapacity(): int|float{
		return $this->usedCapacityTotal;
	}
	
	public function absorbDamage(?BaseShip $ship,?TacGamedata $gamedata,int|float $value, ?int $fireOrderid = -1, ?int $shooterid = null, ?int $weaponid = null): void{ //or dissipate, with negative value
		$this->usedCapacityTotal += $value; //running count
		$this->thisTurnEntries[] = $value; //mark for database

		//Capacity lives in the notes above, so on its own a fighter projection left the combat log
		//nothing to find: the log matches a shot's rows by fireorderid (weaponManager.getDamagesCausedBy),
		//and a fully absorbed shot against a flight read as if nothing happened. Leave a LOG-ONLY row
		//linked to the shot: damage 0 (so health, getTotalDamage and every damage sum are untouched) with
		//the absorbed amount in the otherwise unused `shields` column, which combatLog.js reads for this
		//damageclass. A server-made order (collision, mine) has no id yet; its shooter + weapon let
		//DBManager::submitDamages link the row as it does the hit's own. Recharge passes none, so it never
		//produces one.
		if ($value > 0 && ($fireOrderid > 0 || $shooterid !== null)) {
			$logEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, 0, 0, $value, $fireOrderid, false, false, "Absorb!", "TrekShieldFtr", $shooterid, $weaponid);
			$logEntry->updated = true;
			$this->damage[] = $logEntry;
		}
	}



	//decision whether this system can protect from damage - value used only for choosing strongest shield to balance load.
	public function doesProtectFromDamage(int|float|null $expectedDmg, ?ShipSystem $systemProtected = null, int|bool|null $damageWasDealt = false, int|float|null $inflictingShots = 1, bool $isUnderShield = false, ?BaseShip $shooter = null): int|float {
		if($damageWasDealt || $isUnderShield) return 0; //does not protect from overkill damage, just first impact. Also does not protect from internal damage.
		
		$remainingCapacity = $this->getRemainingCapacity();
		$protectionValue = 0;
		if($remainingCapacity>0){
			$absorbable = min($remainingCapacity, ($this->output - $this->armour) * $inflictingShots);
			$protectionValue = ($absorbable / $inflictingShots) + $this->armour; //Average absorbable + constant armour
			$protectionValue += $remainingCapacity/100;//tie breaker matching original logic
		}
		return $protectionValue;
	}
	//actual protection
	public function doProtect(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon, ?ShipSystem $systemProtected, int|float|null $effectiveDamage,int|float $effectiveArmor): array{ //hook for actual effect of protection - return modified values of damage and armor that should be used in further calculations
		$returnValues=array('dmg'=>$effectiveDamage, 'armor'=>$effectiveArmor);
		$damageToAbsorb=$effectiveDamage; //shield works BEFORE armor
		$damageAbsorbed=0;
		
		if($damageToAbsorb<=0) return $returnValues; //nothing to absorb
		
		$remainingCapacity = $this->getRemainingCapacity();
		$absorbedDamage = 0;
		
		if($remainingCapacity>0) { //else projection does not protect
			$absorbedFreely = 0;
			//first, armor takes part
			$absorbedFreely = min($this->armour, (floor($damageToAbsorb/2)));
			$damageToAbsorb += -$absorbedFreely;
			//next, actual absorbtion
			$absorbedDamage = min($this->output - $this->armour, $remainingCapacity, $damageToAbsorb ); //no more than output (modified by already accounted for armor); no more than remaining capacity; no more than damage incoming
			$damageToAbsorb += -$absorbedDamage;
			if($absorbedDamage>0){ //mark!
				$this->absorbDamage($target,$gamedata,$absorbedDamage, $fireOrder->id, ($shooter ? $shooter->id : null), ($weapon ? $weapon->id : null));
			}
			$returnValues['dmg'] = $damageToAbsorb;
			$returnValues['armor'] = min($damageToAbsorb, $returnValues['armor']);
		}
		
		return $returnValues;
	} //endof function doProtect



	//effects that happen in Critical phase (after criticals are rolled) - shield recharge
	public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
		
		parent::criticalPhaseEffects($ship, $gamedata);//Call parent to apply effects like Limpet Bore.		
		
		if($this->isDestroyed()) return; //destroyed system does not work... but other critical phase effects may work even if destroyed!
		
		$flight = $this->getUnit(); 
		$fighter = $flight->getFighterBySystem($this->id);
		
		//recharge
		$needed = $this->getUsedCapacity();
		if($needed <=0) return; //no need to recharge anything
		$rechargeRate = $this->recharge;
		if($rechargeRate <=0) return;//some fighters might have shield that doesn't regenerate in combat 
		//if fighter didn't fire direct fire weapons this turn - double recharge rate!
		$fireOrders = $flight->getFighterFireOrders($fighter, $gamedata->turn);
		$didFire = false;
		foreach($fireOrders as $fireOrder) if ($fireOrder->type != 'ballistic'){ 
			$didFire = true;
		}
		if(!$didFire) $rechargeRate += $rechargeRate;
		$rechargeActual = min($needed, $rechargeRate);
		$this->absorbDamage($ship,$gamedata,-$rechargeActual);		
	} //endof function criticalPhaseEffects

	
	/* this method generates additional non-standard informaction in the form of individual system notes
	in this case: 
	 - Firing phase: add information on stored/dissipated energy (every entry separately)
	*/
    public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void{ //dbManager is necessary for Initial phase only
		$ship = $this->getUnit();
		switch($gameData->phase){
				case 5: //pre-firing phase - rams and collisions resolve here, and what they cost the projection must persist too (each phase reloads, so unsaved entries are lost)
				case 4: //firing phase
					foreach($this->thisTurnEntries as $tte){
						$notekey = 'absorb';
						$noteHuman = 'Trek Shield absorbed or dissipated';
						$noteValue = $tte;
						$this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$noteValue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue
					}
					break;
		}
	} //endof function generateIndividualNotes
	
	/*act on notes just loaded - to be redefined by systems as necessary
	here:
	 - fill $usedCapacityTotal value
	*/
	public function onIndividualNotesLoaded(TacGamedata $gamedata): void{
		$this->usedCapacityTotal = 0;
		foreach ($this->individualNotes as $currNote){ //assume ASCENDING sorting 
			$explodedKey = explode ( ';' , $currNote->notekey ) ;//split into array: [area;value] where area denotes action, value - damage type (typically) 
			switch($currNote->notekey){
				case 'absorb': //absorbtion or dissipation of energy
					$this->usedCapacityTotal += $currNote->notevalue;
					break;		
			}
		}
		//and immediately delete notes themselves, they're no longer needed (this will not touch the database, just memory!)
		$this->individualNotes = array();
	} //endof function onIndividualNotesLoaded

}//endof class TrekShieldFtr



    class TrekFtrPhaser extends LinkedWeapon{
        public ?string $name = "TrekFtrPhaser";
        public int|string|null $displayName = "Phaser"; 
        public string $animation = "bolt";
        public array $animationColor = array(225, 0, 0);
        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
		public int $priority = 3; //correct for d6+2 and lighter

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";         

        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots, string $nameBase = 'Phaser'){ //just so it can be easily renamed to eg. Phase Cannon
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;		
			$this->displayName = $nameBase;

			if($damagebonus<=2){
				$this->displayName = 'Ultralight ' . $nameBase;
			}
            if ($damagebonus >= 3) {
				$this->priority++; //heavier varieties fire later in the queue	
				$this->displayName = 'Light ' . $nameBase;//...and go no further up - full-bore "Phaser" (or "Phase Cannon") is shipborne weapon, or superheavy fighter weapon)		
			}
            if ($damagebonus >= 5) {
				$this->priority++;
			}
            if ($damagebonus >= 7) $this->priority++;

            if($nrOfShots == 1){
                $this->iconPath = "TrekFtrPhaser1.png";
            }else if ($nrOfShots == 2){
                $this->iconPath = "TrekFtrPhaser2.png";
			}else{ //more than 2
                $this->iconPath = "TrekFtrPhaser3.png";
            }

            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }
    } //endof TrekFtrPhaser



/*super-heavy fighter weapon*/
 class TrekFtrPhaseCannon extends Raking{
        public ?string $name = "TrekFtrPhaseCannon";
        public int|string|null $displayName = "Phaser"; 
        public string $animation = "laser";
        public array $animationColor = array(225, 0, 0);
        public ?string $iconPath = "TrekLightPhaseCannon.png";

        public int|float|null $loadingtime = 2;
        public int $raking = 6;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
		public int $priority = 8; //Raking weapon
        public int|float $intercept = 2;

        public int|float $rangePenalty = 1.5; //-3 per 2 hexes
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";         

        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots, int $raking, string $nameBase = 'Phaser'){ //just so it can be easily renamed to eg. Phase Cannon
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;		
            $this->raking = $raking;	
			$this->displayName = 'Fighter Heavy ' . $nameBase;


            if($nrOfShots == 1){
                $this->iconPath = "TrekLightPhaseCannon1.png";
			}else{ //more than 1
                $this->iconPath = "TrekLightPhaseCannon2.png";
            }

            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6,2)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 2+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12+$this->damagebonus ;      }
    } 
/*old version
    class TrekFtrPhaseCannon extends TrekPhaserBase{
        public $name = "TrekFtrPhaseCannon";
        public $displayName = "Phase Cannon";
        public $iconPath = "TrekLightPhaseCannon.png";
        //public $animationExplosionScale = 0.2;

        public $loadingtime = 2;
        public $raking = 6;
//        public $exclusive = true;
        public $intercept = 2;
        public $priority = 8; //Raking weapon
        
        //public $rangePenalty = 1;
		public $rangePenalty = 1.5; // -3 per 2 hexes
        public $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals 
 
		public $damageType = 'Raking'; 
		public $weaponClass = "Particle";  
		public $firingModes = array( 1 => "Raking");
	    
        function __construct($startArc, $endArc, $damagebonus){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

	    
        public function getDamage($fireOrder){
			return Dice::d(6, 2)+4;
		}
        public function setMinDamage(){   return  $this->minDamage = 6 ;      }
        public function setMaxDamage(){   return  $this->maxDamage = 16 ;      }
		
    }  
*/	
//end of class Trek Fighter Light Phase Cannon




class TrekFtrPhotonTorpedo extends FighterMissileRack
{
    public ?string $name = "TrekFtrPhotonTorpedo";
    public int|string|null $displayName = "Light Photon Torpedo";
    public int|float|null $loadingtime = 1;
    public ?string $iconPath = "TrekPhotonicTorpedo.png";
    public int|float $rangeMod = 0;
    public int|string|null $firingMode = 1;
    public int|float|array $maxAmount = 0;
    protected int $distanceRangeMod = 0;
    public int $priority = 5; //priority: strong fighter weapon (similar damage output to basic fighter missiles)


    public string $animation = "torpedo";

    public array $fireControl = array(0, 1, 2); // fighters, <mediums, <capitals 
    
    public array $firingModes = array(
        1 => "PhotonTorpedo"
    );
    
    function __construct(int $maxAmount, int $startArc, int $endArc){
        parent::__construct($maxAmount, $startArc, $endArc);
        
        $ammo = new TrekFtrPhotonTorpedoAmmo($startArc, $endArc, $this->fireControl);
        
        $this->missileArray = array(
            1 => $ammo
        );
        
        $this->maxAmount = $maxAmount;
		$this->fireControl = array(0, 1, 2);
    }    
}
class TrekFtrPhotonTorpedoAmmo extends MissileFB
{
    public ?string $name = "TrekFtrPhotonTorpedoAmmo";
    public string $missileClass = "PhotonTorpedo";
    public int|string|null $displayName = "Light Photon Torpedo";
    public int|float $cost = 6;//definitely worse than basic fighter missile - but packing about the same puch (less reliable though, with much less distance range (fighters will often be able to evade, possibly agile MCVs as well - and with less FC)
    //public $warheadDamage = 10;
    public $amount = 0;
    public int|float $range = 10;
    public int $distanceRange = 18;
    public int|float $hitChanceMod = 0;
    public int $priority = 5;
    public ?string $iconPath = "TrekPhotonicTorpedo.png";
	
	 //data below is overridden for some reason :(
	public array $fireControl = array(0, 1, 2);	
    public string $animation = "torpedo";
        public array $animationColor = array(255, 188, 0); //same as Photon Torpedo line
    
    function __construct(int|float $startArc, int|float $endArc, ?array $fireControl = null){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage(?FireOrder $fireOrder): int|float{ 
			return Dice::d(6, 2)+3;
	}
    public function setMinDamage(): void{     $this->minDamage = 5;      }
    public function setMaxDamage(): void{     $this->maxDamage = 15;      }        
}



/*base class for StarTrek SWIon weapons*/
/*based upon StarWars Ion weapons, but with a few differences:*/
/* - no salvo mode*/
/* - relatively high damage, BUT whatever penetrates armor is halved*/
/* - any damage penetration results in temporary power shortages*/
/* - permanent power shortages like SWIon weapons*/
class TrekIon extends Weapon{
    public ?string $name = "trekion";
    public int $priority = 10; //Ions usually fire last, to take advantage of induced criticals
 
    public string $weaponClass = "SWIon"; //weapon class
    public string $damageType = "Standard"; //and this should remain!
	public bool $noOverkill = true;
	
    public array $animationColor =  array( 80, 150, 250); //scale is derived from damage
	
	
    public function setSystemDataWindow(int|float|null $turn): void{
      parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
      $this->data["Special"] .= "Damage after armor is halved.";   
      $this->data["Special"] .= "<br>No overkill.";
      $this->data["Special"] .= "<br>Damage dealt is doubled for critical roll."; 
      $this->data["Special"] .= "<br>High damage may cause permanent power shortages."; 
    }
	
	
    protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ //make vulnerable to next critical
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);	
		if ($system->advancedArmor) return;
		
      $dmg = $damage - $armour;
      if($dmg<=0) return; //no damage was actually done
      SWIonHandler::addDamage($ship, $system, $dmg);//possibly cause permanent power shortage
      if($system->isDestroyed()) return; //destroyed system - vulnerability to critical is irrelevant
      if($system instanceof Structure) return; //structure does not suffer critical hits anyway

      while($dmg>0){
	      $dmg--;
	      $system->critRollMod++;
      }
  
    }	
	
	
	//halve damage after armor!
    protected function beforeDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float|null $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): int|float|null
    {
		$damageAfterArmor = $damage-$armour;
		if($damageAfterArmor<=1) return $damage; //up to 1 damage dealt - leave as is!
		//...otherwise: halve (rounding up) damage after Armor
		$damageAfterArmor = ceil($damageAfterArmor/2);
		return ($armour+$damageAfterArmor);
    }	
	
	
	//cause immediate but temporary power shortage
	protected function causeTemporaryShortage(?BaseShip $ship,int|float|null $currTurn, int|float $turns, int|float $count): void{ //target ship, current turn, how long critical should last, how many criticals should be applied
		if ($ship->advancedArmor) return;
//		if ($system->hardAdvancedArmor) return;  // Hardened Advanced Armor - GTS
		
		$reactor = $ship->getSystemByName("Reactor");
		if (!$reactor) return; //a fighter flight: no reactor, no power to drain
		$crit = new OutputReduced1(-1, $ship->id, $reactor->id, "OutputReduced1", $currTurn, $currTurn+$turns);
		$crit->updated = true;
		$reactor->setCritical($crit); //$reactor->criticals[] =  $crit;
		
		if ($count>1) $this->causeTemporaryShortage($ship,$currTurn,$turns, $count-1); 
	}

} //end of class TrekIon


class TrekFighterDisablerBase extends TrekIon{
    /*StarTrek fighter Ion weapon*/
    public ?string $name = "TrekFighterDisablerBase";
	 
    public bool $exclusive = false; //can be always overridden in particular fighter!
    public bool $isLinked = true; //indicates that this is linked weapon
    public int $priority = 10;	//always at the end of the queue, due to extra dropout effect
    protected int|float $damagebonus = 0;
	
	
	function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots){
		$this->damagebonus = $damagebonus;
		$this->intercept = 0;
		
		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsIonFtr".$nr.".png";
		
		//appropriate number of linked weapons:		
		$this->defaultShots = $nrOfShots;
		$this->shots = $nrOfShots;
			
		parent::__construct(0, 1, 0, $startArc, $endArc, $nrOfShots);
	}    	  
    
    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   } //d6+$damagebonus damage, like regular fighter weapons
    public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
    public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }
		
} //end of class TrekFighterDisablerBase



class TrekEarlyFighterDisabler extends TrekFighterDisablerBase{
    /*StarTrek fighter Ion weapon*/
    public ?string $name = "TrekEarlyFighterDisabler";
    public int|string|null $displayName = "Early Compact Disabler";	  
	  
    public int|float|null $loadingtime = 2; //1/2 turns
    public int|float $rangePenalty = 3; //-3/hex - very short range
    public array $fireControl = array(-1, 0, 0); // fighters, <mediums, <capitals
	
    public function setSystemDataWindow(int|float|null $turn): void{
      parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}    
		$this->data["Special"] .= "Causes temporary power shortages: 1 Power for d2 turns."; 
		$this->data["Special"] .= "<br>If no damage was dealt: 50% chance of 1 Power for 1 turn."; 
    }
	
	
    protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ //call parent, cause temporary shortages
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
		$length = 1;
		$amount = 1;
		if($damage>$armour){//if damage was actually dealt!
			$length = Dice::d(2);
		}else{ //armor was not pierced - 50% chance for single turn of drain
			$amount = Dice::d(2)-1;
		}
		if ($amount > 0) $this->causeTemporaryShortage($ship,$gamedata->turn,$length, $amount); //called method will check for Advanced Armor
    }

	
} //end of class TrekEarlyFighterDisabler

class TrekFighterDisabler extends TrekFighterDisablerBase{
    /*StarTrek fighter Ion weapon*/
    public ?string $name = "TrekFighterDisabler";
    public int|string|null $displayName = "Compact Disabler";	  
	  
    public int|float|null $loadingtime = 2; //1/2 turns
    public int|float $rangePenalty = 2; //-2/hex 
    public array $fireControl = array(0, 1, 1); // fighters, <mediums, <capitals
	
    public function setSystemDataWindow(int|float|null $turn): void{
      parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}    
		$this->data["Special"] .= "Causes temporary power shortages: 1 Power for d2 turns."; 
		$this->data["Special"] .= "<br>If no damage was dealt: 50% chance of 1 Power for 1 turn."; 
    }
	
	
    protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ //call parent, cause temporary shortages
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
		$length = 1;
		$amount = 1;
		if($damage>$armour){//if damage was actually dealt!
			$length = Dice::d(2);
		}else{ //armor was not pierced - 50% chance for single turn of drain
			$amount = Dice::d(2)-1;
		}
		if ($amount > 0) $this->causeTemporaryShortage($ship,$gamedata->turn,$length, $amount); //called method will check for Advanced Armor
    }
	
} //end of class TrekFighterDisabler


class TrekShipDisablerBase extends TrekIon{
    /*StarTrek shipborne Ion weapon*/
    public ?string $name = "TrekShipDisablerBase";
	 
    public int $priority = 10;	//always at the end of the queue, due to extra dropout/critical effect and reduced actual damage	
} //end of class TrekShipDisablerBase


class TrekLightDisabler extends TrekShipDisablerBase{
    //StarTrek lightest shipborne ion cannon 
    public ?string $name = "TrekLightDisabler";
    public int|string|null $displayName = "Light Disabler";
	
    public int|float|null $loadingtime = 1; //1/turn
    public int|float $rangePenalty = 2; //-2/hex
    public array $fireControl = array(0, 2, 2); // fighters, <mediums, <capitals
   	
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsIonLight".$nr.".png";
		
		$guns = $nrOfShots;
		
		$powerReq = 2;
		$maxhealth = 5;
		//more for multiple mount		
		$maxhealth += $maxhealth*0.25*($nrOfShots-1);
		$powerReq += $powerReq*0.65*($nrOfShots-1);
		$maxhealth = ceil($maxhealth);
		$powerReq = ceil($powerReq);
		
		$this->guns = $nrOfShots;
		
		parent::__construct($armor, $maxhealth, $powerReq, $startArc, $endArc); 
	}    
		
    public function setSystemDataWindow(int|float|null $turn): void{
      parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}    
		$this->data["Special"] .= "Causes temporary power shortages: 1 Power for d2 turns."; 
		$this->data["Special"] .= "If actual damage was done: +1 turn."; 
    }	
	
    protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ //call parent, cause temporary shortages
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
		$length = Dice::d(2);
		$amount = 1;
		if($damage>$armour){//if damage was actually dealt!
			$length += 1;
		}
		if ($amount > 0) $this->causeTemporaryShortage($ship,$gamedata->turn,$length, $amount); //called method will check for Advanced Armor
    }
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(10)+2;   }
	public function setMinDamage(): void{     $this->minDamage = 3 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }

} //end of class TrekLightDisabler


class TrekMediumDisabler extends TrekShipDisablerBase{
    //StarTrek shipborne ion cannon 
    public ?string $name = "TrekMediumDisabler";
    public int|string|null $displayName = "Disabler";
	
    public int|float|null $loadingtime = 2; //1/2 turns
    public int|float $rangePenalty = 1; //-1/hex
    public array $fireControl = array(1, 3, 3); // fighters, <mediums, <capitals
   	
	function __construct(int $armor, int $startArc, int $endArc, int $nrOfShots){ //armor, arc and number of weapon in common housing: structure and power data are calculated!
		//appropriate icon (number of barrels)...
		$nr = min(4, $nrOfShots); //images are not unlimited
		$this->iconPath = "starwars/mjsIonMedium".$nr.".png";
		
		$guns = $nrOfShots;
		
		$powerReq = 3;
		$maxhealth = 7;
		//more for multiple mount		
		$maxhealth += $maxhealth*0.25*($nrOfShots-1);
		$powerReq += $powerReq*0.65*($nrOfShots-1);
		$maxhealth = ceil($maxhealth);
		$powerReq = ceil($powerReq);
		
		$this->guns = $nrOfShots;
		
		parent::__construct($armor, $maxhealth, $powerReq, $startArc, $endArc); 
	}    
		
    public function setSystemDataWindow(int|float|null $turn): void{
      parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}    
		$this->data["Special"] .= "Causes temporary power shortages: d2 Power for d3 turns."; 
		$this->data["Special"] .= "If actual damage was done: +1 turn."; 
    }	
	
    protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ //call parent, cause temporary shortages
		parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
		$length = Dice::d(2);
		$amount = Dice::d(3);
		if($damage>$armour){//if damage was actually dealt!
			$length += 1;
		}
		if ($amount > 0) $this->causeTemporaryShortage($ship,$gamedata->turn,$length, $amount); //called method will check for Advanced Armor
    }
	
	public function getDamage(?FireOrder $fireOrder): int|float{ return  Dice::d(10)+4;   }
	public function setMinDamage(): void{     $this->minDamage = 5 ;      }
	public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }

} //end of class TrekMediumDisabler


//Trek Cloaking Device
class CloakingDevice extends ShipSystem implements SpecialAbility{    
	public ?string $name = "CloakingDevice";
	public int|string|null $displayName = "Cloaking Device";
	public ?string $iconPath = "CloakingDevice.png";
	public array $specialAbilities = array("Cloaking");
	public bool $primary = true;
	public bool|array $detected = true;
	public array $detectedNew = array(); // New multi-team array logic
	protected bool $active = false; //To track in Front End whether system was ever activate this turn during Deployment/PreOrders.		
//	public $isCloaked = false;
		
	function __construct(int $armour, int $maxhealth, int $powerReq, int $output){
		parent::__construct($armour, $maxhealth, $powerReq, $output);
	}	

	public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
		parent::onConstructed($ship, $turn, $phase);
	}

	protected array $possibleCriticals = array(
		16=>array("ForcedOfflineOneTurn")
	);

/*
	public function setSystemDataWindow($turn){							
		$this->data["Special"] = "Detection is tested at the start of the turn and before the Firing Phase.";
		$this->data["Special"] .= "<br>No weapons work while the cloak is engaged.";
		$this->data["Special"] .= "<br>Detection: bases and ELINT units use 1.5x their EW rating, others their sensor rating. Fighters get half their offensive bonus.";
		parent::setSystemDataWindow($turn);     
	}	
*/

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		$this->data["Special"] = "Detection is tested at the start of the turn and before the firing phase.";
		$this->data["Special"] .= "<br>No weapons are functional while the cloak is engaged.";
		$this->data["Special"] .= "<br>No shields are functional while the cloak is engaged.";
		$this->data["Special"] .= "<br>Bases and ELINT units detect cloaked units at 1.5 their EW rating.";
		$this->data["Special"] .= "<br>All other units use their sensor rating. Fighters get half their offensive bonus.";
	}
			
	public function getSpecialAbilityValue(?array $args): int|bool|null{
		return $this->specialAbilityValue;
	}

	public function doIndividualNotesTransfer(): void{
		//data received in variable individualNotesTransfer, further functions will look for it in currchangedAA
		if(is_array($this->individualNotesTransfer)){			
			foreach($this->individualNotesTransfer as $cloakingChange){			
				if($cloakingChange == 1){
					$this->active = true;
				}else{
					$this->active = false; //May start Deployment phase as true via notes
				}									
			}
		} 
		$this->individualNotesTransfer = array(); //empty, just in case
	}			

    public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void{ //dbManager is necessary for Initial phase only
		$this->doIndividualNotesTransfer();
		$ship = $this->getUnit();	
		
		switch($gameData->phase){
			
			case -1:
				if ($this->active) {
					$notekey = 'Cloaked';
					$noteHuman = 'Cloaked this turn';
					$noteValue = 1;
					$this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$noteValue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue
				}else{
					$notekey = 'Decloaked';
					$noteHuman = 'Not cloaked this turn';
					$noteValue = 1;
					$this->individualNotes[] = new IndividualNote(-1,TacGamedata::$currentGameID,$gameData->turn,$gameData->phase,$ship->id,$this->id,$notekey,$noteHuman,$noteValue);//$id,$gameid,$turn,$phase,$shipid,$systemid,$notekey,$notekey_human,$notevalue
				}
			break;

			/* Opening a jump point BREAKS the cloak and reveals the ship (JUMP_POINTS_PLAN.md
			   section 2.1, user ruling 2026-08-21). The mirror of the ShadingField case; see
			   JumpEngine::vortexRevealNotes for why BOTH notes are needed rather than just the
			   reveal. */
			case 1:
				$this->individualNotes = array_merge(
					$this->individualNotes,
					JumpEngine::vortexRevealNotes($ship, $this->id, $gameData, 'Decloaked')
				);
			break;
		}
	}

		public function onIndividualNotesLoaded(TacGamedata $gamedata): void{
			//Sort notes by turn, and then phase so latest detection note is always last.
			$ship = $this->getUnit();  //GTS
			$this->sortNotes();
			if (!is_array($this->detectedNew)) $this->detectedNew = array();

			foreach ($this->individualNotes as $currNote){ //Search all notes, they should be process in order so the latest event applies.
				switch($currNote->notekey){
					case 'detected': 
						$this->detected = true;
						if (strpos($currNote->notevalue, 'Team:') === 0) {
							$teamId = (int) substr($currNote->notevalue, 5);
							if (!in_array($teamId, $this->detectedNew)) {
								$this->detectedNew[] = $teamId;
							}
						}
					break;
					case 'undetected': 
						$this->detected = false;						
						if (strpos($currNote->notevalue, 'Team:') === 0) {
							$teamId = (int) substr($currNote->notevalue, 5);
							$this->detectedNew = array_values(array_diff($this->detectedNew, [$teamId]));
						}
					break;
					case 'Cloaked': 
						if($currNote->turn == $gamedata->turn || $gamedata->phase == -1 && $currNote->turn == $gamedata->turn-1){					
							$this->active = true;
						}	
						$ship->isCloaked = true;  //GTS
					break;	
					case 'Decloaked': 
						if($currNote->turn == $gamedata->turn || $gamedata->phase == -1 && $currNote->turn == $gamedata->turn-1){					
							$this->active = false;
						}		
						$ship->isCloaked = false;  //GTS
					break;																				
				}
			}

			//and immediately delete notes themselves, they're no longer needed (this will not touch the database, just memory!)
			$this->individualNotes = array();		
		} //endof function onIndividualNotesLoaded


		private function sortNotes(): void {
			usort($this->individualNotes, function($a, $b) {
				// Compare by turn first
				if ($a->turn == $b->turn) {
					// If turns are equal, compare by phase
					return ($a->phase < $b->phase) ? -1 : 1;
				}
				return ($a->turn < $b->turn) ? -1 : 1;
			});
		}


		public function checkStealthNextPhase($gamedata): void{
			$ship = $this->getUnit();
			if($gamedata->phase == 1){ 
				$noteHuman1 = 'D-detectedActive';
				$noteHuman2 = 'D-undetectedActive';						
				$noteHuman3 = 'D-NotActive';						
			}else{
				$noteHuman1 = '2-detectedActive';
				$noteHuman2 = '2-undetectedActive';						
				$noteHuman3 = '2-NotActive';						
			}

			// Get all enemy teams in the game
			$enemyTeams = array();
			foreach ($gamedata->slots as $slot) {
				$teamId = (int)$slot->team;
				if ($teamId != $ship->team && !in_array($teamId, $enemyTeams)) {
					$enemyTeams[] = $teamId;
				}
			}

			// If we're checking during DeploymentGamePhase->Advance (actually Phase 1 at this point).					
			if ($this->active) {
				$detectingTeams = $this->isDetected($ship, $gamedata);

				foreach ($enemyTeams as $teamId) {
					if (in_array($teamId, $detectingTeams)) {
						$notekey   = 'detected';
						$noteHuman = $noteHuman1;
						$noteValue = "Team:" . $teamId;							
					} else {
						$notekey   = 'undetected';
						$noteHuman = $noteHuman2;
						$noteValue = "Team:" . $teamId;							
					}

					$note = new IndividualNote(
							-1,
							$gamedata->id,
							$gamedata->turn,
							$gamedata->phase,
							$ship->id,
							$this->id,
							$notekey,
							$noteHuman,
							$noteValue
					);
					Manager::insertIndividualNote($note);	
				}
			} else {
				foreach ($enemyTeams as $teamId) {
					$notekey   = 'detected';
					$noteHuman = $noteHuman3; //Not cloaked or was cloaked and then turned off.
					$noteValue = "Team:" . $teamId;						

					$note = new IndividualNote(
							-1,
							$gamedata->id,
							$gamedata->turn,
							$gamedata->phase,
							$ship->id,
							$this->id,
							$notekey,
							$noteHuman,
							$noteValue
					);
					Manager::insertIndividualNote($note);	
				}
			}
		}


		private function isDetected(?BaseShip $ship, $gameData): array {

			// Check all enemy ships to see if any can detect this ship at end of turn
			//$blockedHexes = $gameData->getBlockedHexes(); //Just do this once outside loop
			$blockedHexes = $gameData->blockedHexes; //Just do this once outside loop			
			$pos = $ship->getHexPos(); //Just do this once outside loop		

			$detectedTeams = array();

			foreach ($gameData->ships as $otherShip) {
				// Skip friendly ships
				$teamId = (int)$otherShip->team;
				if($teamId == $ship->team) continue;
				if($otherShip->isTerrain()) continue; //Ignore Terrain
				if($otherShip->isDestroyed()) continue; //Ignore destroyed enemy ships.
				if(in_array($teamId, $detectedTeams)) continue;
		
				$totalDetection = 0;
		
				if (!$otherShip instanceof FighterFlight) {
					if($otherShip->isDisabled()) continue;
					// Not a fighter — use scanner systems
					foreach($otherShip->systems as $system){
						if($system instanceof Scanner){
							if(!$system->isDestroyed() && !$system->isOfflineOnTurn()) $totalDetection += $system->output;
						}
					}	
					// Apply detection multiplier based on ship type
					if ($otherShip->base) {
						$totalDetection = floor($totalDetection * 1.5);
					} elseif ($otherShip->hasSpecialAbility("ELINT") && ElintModules::elintReaches($otherShip, $ship)) { //Kirishiac ELINT modules: in arc only (refits plan R10)
						//$totalDetection *= 1;
						$totalDetection = floor($totalDetection * 1.5);
//						$bonusDSEW = $otherShip->getEWByType("Detect Stealth", $gameData->turn);	
//						$totalDetection += $bonusDSEW;
		
					} else {
//						$totalDetection = floor($totalDetection/2); //Half sensor rating
						$totalDetection = floor($totalDetection); //Sensor rating
					}
				} else {
					// Fighter unit — use offensive bonus
					$totalDetection = ceil($otherShip->offensivebonus/2);// Half of OB.
				}
		
				// Get distance to the stealth ship and check line of sight
				$distance = mathlib::getDistanceHex($ship, $otherShip);
				$otherPos = $otherShip->getHexPos();          
				$noLoS = !empty($blockedHexes) && Mathlib::isLoSBlocked($pos, $otherPos, $blockedHexes);

				// If within detection range, and LoS not blocked the ship is detected
				if ($totalDetection >= $distance && !$noLoS) {  
					$detectedTeams[] = $teamId;
				}
			}

			return $detectedTeams; //Return all teams that can detect the ship.		
		}	


		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->detected = $this->detected;
			if (isset($this->detectedNew) && !empty($this->detectedNew)) {
				$strippedSystem->detectedNew = $this->detectedNew;
			}  					
			//$strippedSystem->detectedNew = is_array($this->detectedNew) ? $this->detectedNew : array();
			$strippedSystem->active = $this->active;				        
			return $strippedSystem;
		}

	} //endof CloakingDevice



class TrekEarlyDisruptor extends Pulse{
        public ?string $name = "TrekEarlyDisruptor";
        public int|string|null $displayName = "Early Disruptor";
	    public ?string $iconPath = 'TrekEarlyDisruptor.png';

        public string $animation = "bolt";
        public array $animationColor = array(142, 252, 13);

		public int $rof = 2;
        public int|float $grouping = 20;
        public int|float $maxpulses = 3;
 		protected int $useDie = 2; //die used for base number of hits
       
        public int|float|null $loadingtime = 2;
        public int|float $intercept = 2;
        public bool $ballisticIntercept = true;
        public int $priority = 5;

    	public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Molecular"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set! 
        
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(2, 3, 3); // fighters, <mediums, <capitals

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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1) + 6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 13 ;      }
		
    }  //end of class TrekEarlyDisruptor



class TrekLightDisruptorArray extends Weapon{
		public ?string $name = "TrekLightDisruptorArray";
        public int|string|null $displayName = "Light Disruptor Array";
        public ?string $iconPath = "TrekDisruptorArray.png"; 
        public string $animation = "laser";
        public array $animationColor = array(142, 252, 13);

        public int $raking = 8;
        
        public int|float $intercept = 2;
		public int $priority = 6; //technically light Raking, but borderline - and they're by far heaviest weapons that Federation has - hence 'heavy Raking' status
		public array $priorityArray = array(1=>6, 2=>6);		
		public int $priorityAF = 4; //both Lance and full Phaser are treated as heavy vs fighters
		
        public int|float|null $loadingtime = 1;
    	public array $gunsArray = array(1=>3, 2=>1); //three individual shots, can combine into one
		
        public array $rangePenaltyArray = array(1=>1.33, 2=>1.33);
        public array $fireControlArray = array( 1=>array(3, 2, 2), 2=>array(3, 2, 2) ); 

        public string $damageType = "Raking";
		public array $damageTypeArray = array(1=>'Raking', 2=>'Raking'); 
		public string $weaponClass = "Molecular";
		public array $weaponClassArray = array(1=>'Molecular', 2=>'Molecular');
		public array $firingModes = array( 1 => "Multiple", 2=> "Combined");
		public int|string|null $firingMode = 1;

	 	public function getInterceptRating(int|float|null $turn): int{
			return 2;
		}

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 6;
			if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Can fire as either:";  
			$this->data["Special"] .= "<br> - Multiple: 3 shots, 1d10+3 damage"; 
			$this->data["Special"] .= "<br> - Combined: 1 shot, 3d10+6 damage"; 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
			switch($this->firingMode){
				case 1:
					return Dice::d(10, 1)+3; //Multiple
					break;
				case 2:
					return Dice::d(10, 3)+6; //Combined
					break;	
			}
		return null; }

 		public function setMinDamage(): void{
			switch($this->firingMode){
				case 1:
					$this->minDamage = 4; //Multiple
					break;
				case 2:
					$this->minDamage = 9; //Combined
					break;	
			}
		}
             
        public function setMaxDamage(): void{
			switch($this->firingMode){
				case 1:
					$this->maxDamage = 13; //Multiple
					break;
				case 2:
					$this->maxDamage = 36; //Combined
					break;	
			}
		}
		
}//end of class TrekLightDisruptorArray


class TrekLightDisruptor extends Pulse{
        public ?string $name = "TrekLightDisruptor";
        public int|string|null $displayName = "Light Disruptor";
	    public ?string $iconPath = 'TrekLtDisruptor.png';

        public string $animation = "bolt";
        public array $animationColor = array(142, 252, 13);

		public int $rof = 3;
        public int|float $grouping = 20;
        public int|float $maxpulses = 5;
 		protected int $useDie = 3; //die used for base number of hits
       
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
		public int $priority = 4; //light Raking	
		public int $priorityAF = 5; //...Standard vs fighters

    	public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Molecular"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set! 
        
        public int|float $rangePenalty = 1.32;
        public array $fireControl = array(4, 3, 3); // fighters, <mediums, <capitals

		protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{
			parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
			if (!$system->advancedArmor){//advanced armor prevents effect
				if (!$ship instanceof FighterFlight) {
					if ($system instanceof Structure) return;        // don't apply to structure
					if (($damage-$armour) > 0) {
						$crit = new ArmorReduced(-1, $ship->id, $system->id, "ArmorReduced", $gamedata->turn);
						$crit->updated = true;
						$crit->inEffect = true; //in effect immediately, affecting further damage in the same turn!
						$system->setCritical($crit); //$system->criticals[] =  $crit;
					}
				}
			}
		}

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            } 
			$this->data["Special"] .= "-1 armor to every system hit as long as at least 1 damage scored on the system.";
            $this->data["Special"] .= '<br>Structure armor unaffected.';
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 2) + 2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
		
    }  //end of class TrekLightDisruptor

class TrekEarlyLightDisruptor extends Pulse{
        public ?string $name = "TrekEarlyLightDisruptor";
        public int|string|null $displayName = "Early Light Disruptor";
	    public ?string $iconPath = 'TrekLtDisruptor.png';

        public string $animation = "bolt";
        public array $animationColor = array(142, 252, 13);

		public int $rof = 3;
        public int|float $grouping = 20;
        public int|float $maxpulses = 5;
 		protected int $useDie = 3; //die used for base number of hits
       
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
		public int $priority = 4; //light 	
		public int $priorityAF = 5; //...Standard vs fighters

    	public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Molecular"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set! 
        
        public int|float $rangePenalty = 1.32;
        public array $fireControl = array(3, 2, 2); // fighters, <mediums, <capitals

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            } 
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
		
    }  //end of class TrekEarlyLightDisruptor


class TrekMedDisruptor extends Pulse{
        public ?string $name = "TrekMedDisruptor";
        public int|string|null $displayName = "Medium Disruptor";
	    public ?string $iconPath = 'TrekMedDisruptor.png';

        public string $animation = "bolt";
        public array $animationColor = array(142, 252, 13);

		public int|float $postArmorTotal = 0;

		public int $rof = 3;
        public int|float $grouping = 20;
        public int|float $maxpulses = 4;
 		protected int $useDie = 3; //die used for base number of hits
       
        public int|float|null $loadingtime = 2;

		public int $reduceFacing = 12; //reduce armor of facing structure (compard with total damage done - Armor reduced if damage exceeds this variable)
		private bool $alreadyReduced = false;  //we only want the disruptor to reduce the structure armor once per shot

        public bool $ballisticIntercept = true;
        public int|float $intercept = 2;
		public int $priority = 5; //light Raking	
		public int $priorityAF = 5; //...Standard vs fighters

    	public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Molecular"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set! 
        
        public int|float $rangePenalty = 0.66;
        public array $fireControl = array(2, 3, 3); // fighters, <mediums, <capitals

		protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{
			parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
			if ($system instanceof Structure) {  //Only checking for structure damage
				$this->postArmorTotal += max(0, $damage - $armour); //clamp this so that you do not remove damage scored if armor exceeds damage
//				$fireOrder->pubnotes .= "<br>Total Damage is: $this->postArmorTotal";
//				$fireOrder->pubnotes .= "<br>reduceFacing is: $this->reduceFacing";
			}
			if (!$system->advancedArmor){//advanced armor prevents effect
				if ($ship instanceof FighterFlight) return;  //does not affect fighters
				if ($system instanceof Structure) {
					//no need to do anything here
				}else{
					if (($damage-$armour) > 0) {
						$crit = new ArmorReduced(-1, $ship->id, $system->id, "ArmorReduced", $gamedata->turn);
						$crit->updated = true;
						$crit->inEffect = true; //in effect immediately, affecting further damage in the same turn!
						$system->setCritical($crit); //$system->criticals[] =  $crit;	
					}
				}
				if(!$this->alreadyReduced){ //if enough damage gets through shields and armor, structure armor is reduced
					if ($this->postArmorTotal >= $this->reduceFacing) {
						$target = $ship;
						$shooter = $this->getUnit();
						$sectionFacing = $target->getHitSection($shooter, $fireOrder->turn);
						$struct = $target->getStructureSystem($sectionFacing);
						if(!$struct->isDestroyed($fireOrder->turn-1)){ //last turn Structure was still there...
							$this->alreadyReduced = true; //do this only for first part of shot that actually connects
							$crit = new ArmorReduced(-1, $target->id, $struct->id, "ArmorReduced", $gamedata->turn);
							$crit->updated = true;
							$crit->inEffect = false;
							$struct->criticals[] = $crit;
						}					
					}
				}
			}
		}

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            } 
			$this->data["Special"] .= "-1 armor to every system hit as long as at least one damage scored on the system.";
            $this->data["Special"] .= '<br>If 12 or more damage strike the facing structure, the facing structure armor loses 1 point.';
        }

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			//maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ){
				$maxhealth = 8;
			}
			if ( $powerReq == 0 ){
				$powerReq = 6;
			}		
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 2) + 4;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 18 ;      }
		
    }  //end of class TrekMedDisruptor


class TrekEarlyMedDisruptor extends Pulse{
        public ?string $name = "TrekEarlyMedDisruptor";
        public int|string|null $displayName = "Early Medium Disruptor";
	    public ?string $iconPath = 'TrekMedDisruptor.png';

        public string $animation = "bolt";
        public array $animationColor = array(142, 252, 13);

		public int|float $postArmorTotal = 0;

		public int $rof = 3;
        public int|float $grouping = 20;
        public int|float $maxpulses = 4;
 		protected int $useDie = 3; //die used for base number of hits
       
        public int|float|null $loadingtime = 2;

		public int $reduceFacing = 12; //reduce armor of facing structure (compard with total damage done - Armor reduced if damage exceeds this variable)
		private bool $alreadyReduced = false;  //we only want the disruptor to reduce the structure armor once per shot

        public bool $ballisticIntercept = true;
        public int|float $intercept = 2;
		public int $priority = 5; //light Raking	
		public int $priorityAF = 5; //...Standard vs fighters

    	public string $damageType = "Pulse"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Molecular"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set! 
        
        public int|float $rangePenalty = 0.66;
        public array $fireControl = array(1, 2, 3); // fighters, <mediums, <capitals

		protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{
			parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
			if (!$system->advancedArmor){//advanced armor prevents effect
				if (!$ship instanceof FighterFlight) {
					if ($system instanceof Structure) return;        // don't apply to structure
					if (($damage-$armour) > 0) {
						$crit = new ArmorReduced(-1, $ship->id, $system->id, "ArmorReduced", $gamedata->turn);
						$crit->updated = true;
						$crit->inEffect = true; //in effect immediately, affecting further damage in the same turn!
						$system->setCritical($crit); //$system->criticals[] =  $crit;
					}
				}
			}
		}

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            } 
			$this->data["Special"] .= "-1 armor to every system hit as long as at least 1 damage scored on the system.";
            $this->data["Special"] .= '<br>Structure armor unaffected.';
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
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 2) + 2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
		
    }  //end of class TrekEarlyMedDisruptor
	
class TrekDisruptorCannon extends TrekDisruptorBase {
		public ?string $name = "TrekDisruptorCannon";
        public int|string|null $displayName = "Disruptor Cannon";
        public ?string $iconPath = "TrekDisruptorCannon.png";
        public string $animation = "laser";
        public array $animationColor = array(142, 252, 13);

        public int $raking = 10;

		public int|float $postArmorTotal = 0;
        
		public int $priority = 7; //light Raking		
		public int $priorityAF = 3; //Standard
		
        public int|float|null $loadingtime = 2;

		public int $reduceFacing = 12; //reduce armor of facing structure (compard with total damage done - Armor reduced if damage exceeds this variable)
		private bool $alreadyReduced = false;  //we only want the disruptor to reduce the structure armor once per shot
		
        public int|float $rangePenalty = 0.66;
        public array $fireControl = array(1, 2, 3);

        public string $damageType = "Raking";
		public string $weaponClass = "Molecular";
		public array $firingModes = array( 1 => "Raking");

       public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            if (!isset($this->data["Special"])) {
                $this->data["Special"] = '';
            }else{
                $this->data["Special"] .= '<br>';
            } 
			$this->data["Special"] .= "If 12 or more damage breach shields and armor, the facing structure block loses 1 point of armor.";
        }

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 8;
			if ( $powerReq == 0 ) $powerReq = 6;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{
			parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
			$this->postArmorTotal += max(0, $damage - $armour); //clamp this so that you do not remove damage scored if armor exceeds damage

//			$fireOrder->pubnotes .= "<br>Total Damage is: " . $this->postArmorTotal;
//			$fireOrder->pubnotes .= "<br>reduceFacing is: " . $this->reduceFacing;
//			$fireOrder->pubnotes .= "<br>already reduced outside is: " . $this->alreadyReduced;

			if($system->advancedArmor) return; //advanced armor prevents this
			if ($ship instanceof FighterFlight) return;  //does not affect fighters
			if(!$this->alreadyReduced){
				if ($this->postArmorTotal >= $this->reduceFacing) {

					$target = $ship;
					$shooter = $this->getUnit();
					$sectionFacing = $target->getHitSection($shooter, $fireOrder->turn);
					$struct = $target->getStructureSystem($sectionFacing);
					if(!$struct->isDestroyed($fireOrder->turn-1)){ //last turn Structure was still there...
						$this->alreadyReduced = true; //do this only for first part of shot that actually connects
						$crit = new ArmorReduced(-1, $target->id, $struct->id, "ArmorReduced", $gamedata->turn);
						$crit->updated = true;
						$crit->inEffect = false;
						$struct->criticals[] = $crit;
					}					
				}
			}
		}

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3) + 10;   }
        public function setMinDamage(): void{     $this->minDamage = 13 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40 ;      }

}//end of class TrekDisruptorCannon

    class TrekKlingonLauncher extends Torpedo{
        public ?string $name = "TrekKlingonLauncher";
        public int|string|null $displayName = "Klingon Launcher";
        public ?string $iconPath = "TrekKlingonLauncher.png";
        public int|float $range = 25;  
		public int $distanceRange = 40;
        public int|float|null $loadingtime = 2;
		public bool $specialRangeCalculation = true; //to inform front end that it should use weapon-specific range penalty calculation - such a method should be present in .js!
        
        public string $weaponClass = "Molecular"; 
        public string $damageType = "Standard"; 
        
        public array $fireControl = array(0, 2, 3); // fighters, <mediums, <capitals 
		public int|float $rangePenalty = 0.5; //-1/2 hexes - BUT ONLY AFTER 10 HEXES
        
        public string $animation = "torpedo";
        public array $animationColor = array(142, 252, 13);

        public int $priority = 5; //heavy Standard

		public int|float $postArmorTotal = 0;

		public int $reduceFacing = 12; //reduce armor of facing structure (compard with total damage done - Armor reduced if damage exceeds this variable)

		private bool $alreadyReduced = false;  //we only want the disruptor to reduce the structure armor once per shot

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 10;
            }
            if ( $powerReq == 0 ){
                $powerReq = 5;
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
		$this->data["Special"] .= "This weapon suffers range penalty (like direct fire weapons do), but only after first 10 hexes of distance.";
		$this->data["Special"] .= "<br>If 12 or more damage breach shields and armor, the facing structure block loses 1 point of armor.";
	}
        
		public function calculateRangePenalty(int|float $distance): int|float{
			$rangePenalty = 0;//base penalty
			$rangePenalty += $this->rangePenalty * max(0,$distance-10); //everything above 10 hexes receives range penalty
			return $rangePenalty;
		}

		protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{
			parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
			$this->postArmorTotal += max(0, $damage - $armour); //clamp this so that you do not remove damage scored if armor exceeds damage

//			$fireOrder->pubnotes .= "<br>Total Damage is: " . $this->postArmorTotal;
//			$fireOrder->pubnotes .= "<br>reduceFacing is: " . $this->reduceFacing;
//			$fireOrder->pubnotes .= "<br>already reduced outside is: " . $this->alreadyReduced;

			if($system->advancedArmor) return; //advanced armor prevents this
			if ($ship instanceof FighterFlight) return;  //does not affect fighters
			if(!$this->alreadyReduced){
				if ($this->postArmorTotal >= $this->reduceFacing) {

					$target = $ship;
					$shooter = $this->getUnit();
					$sectionFacing = $target->getHitSection($shooter, $fireOrder->turn);
					$struct = $target->getStructureSystem($sectionFacing);
					if(!$struct->isDestroyed($fireOrder->turn-1)){ //last turn Structure was still there...
						$this->alreadyReduced = true; //do this only for first part of shot that actually connects
						$crit = new ArmorReduced(-1, $target->id, $struct->id, "ArmorReduced", $gamedata->turn);
						$crit->updated = true;
						$crit->inEffect = false;
						$struct->criticals[] = $crit;
					}					
				}
			}
		}


        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+10;    }
        public function setMinDamage(): void{     $this->minDamage = 12;      }
        public function setMaxDamage(): void{     $this->maxDamage = 30;      }
    
    }//endof class TrekKlingonLauncher






class CombatTransporter extends Weapon{
	public ?string $name = "CombatTransporter";
	public int|string|null $displayName = "Combat Transporter";
	public ?string $iconPath = "TrekCombatTransporter.png";
	public string $animation = "trail";
	public array $animationColor = array(50, 50, 50);

//	public $useOEW = false; 
        public int|float $rangePenalty = 0.66;
        public array $fireControl = array(null, 2, 2); // fighters, <mediums, <capitals
//	public $range = 10;
  
	public bool $noPrimaryHits = true; //cannot hit PRIMARY from outer table, should never happen.

	public int $calledShotMod = 0; //instead of usual -8

	public $countShields = 0;
	public $countShooterShields = 0;
	
	public int|float|null $loadingtime = 1;

	public bool $noOverkill = true;
	public int $priority = 9;
	
	public bool $uninterceptable = true; 
	public bool $doNotIntercept = true;			

	public string $damageType = "Special";
	public array $damageTypeArray = array(1=> "Special", 2=> "Standard", 3=> "Special");	
	public string $weaponClass = "Matter";
	public array $firingModes = array(
		1 => "Capture Ship",
		2 => "Sabotage",
		3 => "Rescue"
	);		

	public $eliteMarines = false;
//	public $isBoardingAction = true;//For front end to recalculate hit chance.	
		
	public int $ammunition = 5; //limited number of Marine contingents.

		function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc, int|float|string|null $ammunition, $elite) 
		{
            if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
			parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc, $ammunition, $elite); //Parent routines take care of the rest
			$this->ammunition = $ammunition;			
			$this->eliteMarines = $elite;
        }
        
	
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);      
		$this->data["Special"] = "Transports Marines up to 10 hexes with a lock-on, or 5 without.";
		$this->data["Special"] .= "<br>Fails if the origin or target unit has an active shield along the line of fire.";
		$this->data["Special"] .= "<br>Missions (select by Firing Mode):";
		$this->data["Special"] .= "<br> - Capture Ship: overcome the defenders and disable the ship.";
		$this->data["Special"] .= "<br> - Sabotage: a chosen system (called shot), or general.";
		$this->data["Special"] .= "<br> - Rescue: scenarios only - board and rescue a target.";
		$this->data["Special"] .= "<br>Cannot be used against targets with Advanced Armor.";
		$this->data["Special"] .= "<br>Boarding Actions: see 'Common Systems & Enhancements'.";
		if($this->eliteMarines){
			$this->data["Elite"] = "Yes";
		}else{
			$this->data["Elite"] = "No";			
		}
	    $this->data["Ammunition"] = $this->ammunition;					
	}

       public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }




	protected function beforeDamage(?BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, ?OffsetCoordinate $pos, TacGamedata $gamedata): void{ //if shooter or target has active shield along line of fire, transport fails
		if($target instanceof FighterFlight){ //for fighters - regular allocation
			parent::beforeDamage($target, $shooter, $fireOrder, $pos, $gamedata);
			return;
		}
		
		//first - find bearing from target to firing ship (needed to determine whether shield interacts with incoming shot)
		$relativeBearing = $target->getBearingOnUnit($shooter);
		$shooterBearing = $shooter->getBearingOnUnit($target);
		//are there any active shields on the target?
		$affectingShields = array();
		foreach($target->systems as $shield){
			if( ( ($shield instanceOf EMShield) 
				|| ($shield instanceOf GraviticShield) 
				|| ($shield instanceOf TrekShieldProjection) 
				|| ($shield instanceOf SWRayShield) 
				|| ($shield instanceOf AbsorbtionShield) //this is an actual shield!
				)
				&& (!$shield->isDestroyed()) //not destroyed
				&& (!$shield->isOfflineOnTurn($gamedata->turn)) //powered up
			   	&& (mathlib::isInArc($relativeBearing, $shield->startArc, $shield->endArc)) //actually in arc to affect
			) {
				$affectingShields[] = $shield;
			}
		}

		//are there any active shields on the shooter?
		$shooterShields = array();
		foreach($shooter->systems as $shield){
			if( ($shield instanceOf TrekShieldProjection) 
				&& (!$shield->isDestroyed()) //not destroyed
				&& (!$shield->isOfflineOnTurn($gamedata->turn)) //powered up
			   	&& (mathlib::isInArc($shooterBearing, $shield->startArc, $shield->endArc)) //actually in arc to affect
			) {
				$shooterShields[] = $shield;
			}
		}

		//count target shields
		$countShields = count($affectingShields);
		//count shooter shields
		$countShooterShields = count($shooterShields);
		if($countShields > 0){ //Transport fails due to active shield
			$fireOrder->pubnotes .= "<br> Cannot transport through target's active shields.";
			$fireOrder->needed = 0;
			$fireOrder->updated = true;
		} elseif ($countShooterShields > 0) {  //Transport fails due to own active shield
			$fireOrder->pubnotes .= "<br> Cannot transport through own active shields.";
			$fireOrder->needed = 0;
			$fireOrder->updated = true;
		} else {//otherwise hit normally (parent beforeDamage)
			parent::beforeDamage($target, $shooter, $fireOrder, $pos, $gamedata);
			return;
		}

	}//endof function beforeDamage





public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void
{
    //Needs its own custom routine only for the Ancients check and chosenLocation tracking;
    //the actual hit chance now comes from the standard engine calculation.
    $shooter = $gamedata->getShipById($fireOrder->shooterid);	
    $target = $gamedata->getShipById($fireOrder->targetid);			

    if($target->factionAge > 2) {//Cannot attach to Ancients.  Might be impossible if Front End chance is also made 0%
        $fireOrder->pubnotes .= "<br> Cannot transport to Ancient ships.";
        $fireOrder->needed = 0;
        $fireOrder->updated = true;						
        return; 
    }

    parent::calculateHitBase($gamedata, $fireOrder); //Standard EW/lock-on hit calculation, range penalty and fire control already apply via normal Weapon properties.

    $hitLoc = $target->getHitSection($shooter, $fireOrder->turn);
    $fireOrder->chosenLocation = $hitLoc;//Need to mark this for successful shots to check if hitting Primary.									
}//endof calculateHitBase



/*
	public function calculateHitBase($gamedata, $fireOrder)
	{
		//Needs it's own custom routine for hit chance.
		$shooter = $gamedata->getShipById($fireOrder->shooterid);	
		$target = $gamedata->getShipById($fireOrder->targetid);			

		if($target->factionAge > 2) {//Cannot attach to Ancients.  Might be impossible if Front End chance is also made 0%
			$fireOrder->pubnotes .= "<br> Cannot transport to Ancient ships.";
			$fireOrder->needed = 0;
			$fireOrder->updated = true;						
			return; 
		}

        $hitLoc = null;
        $hitLoc = $target->getHitSection($shooter, $fireOrder->turn);
		
			$baseHitChance = 100;//Start with automatic hit.
			$finalHitChance = $baseHitChance;
			$fireOrder->needed = $finalHitChance;//Update fireOrder.		
			$fireOrder->updated = true;	
			$fireOrder->chosenLocation = $hitLoc;//Need to mark this for successful shots to check if hitting Primary.									
		
	}//endof calculateHitBase
*/

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
            parent::fire($gamedata, $fireOrder);

			if($fireOrder->rolled <= $fireOrder->needed){//Only reduce ammo if Marines successfully boarded enemy ship.

				$this->ammunition--;//Deduct Marine unit just used.			

				//Need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()
				$ship = $gamedata->getShipById($fireOrder->shooterid);
	
				foreach ($ship->enhancementOptions as $enhancement) {
					$enhID = $enhancement[0];
					$enhCount = $enhancement[2];		        
					if($enhCount > 0) {		            
						if ($enhID == 'EXT_MAR') $this->ammunition -= $enhCount;       	
					}
				}	
				Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
			}

        }

	public static function recordBoarding($targetId): void {
	    Marines::$boardedThisTurn[] = $targetId;
	}	

	private function getDeliveryRollMod(?BaseShip $shooter, ?BaseShip $target, ?TacGamedata $gamedata, FireOrder $fireOrder){
		$rollMod = 0;
		if($this->eliteMarines) $rollMod -= 1; //Elite Marines board more easily.

		if($target->faction == "Narn Regime" || $target->faction == "Gaim Intelligence" || $target->faction == "Escalation Wars Sshel'ath Alliance")	$rollMod += 1; //Certain factions defend harder! 

		if($shooter->faction == "Llort")  $rollMod -= 1; //Llort should get bonus to Rescue and Capture, but making them elite feels incorrect.  Have instead made it easier for their marines to board. 	
		if($shooter->faction == "Escalation Wars Sshel'ath Alliance")  $rollMod -= 1; //Sshel'ath physiology makes it easier for their marines to board. 	
		if($shooter->faction == "Yolu Confederation")  $rollMod -= 2; //Yolu have -2 to deliver marines.	

		$location = $fireOrder->chosenLocation ;
		if($location == 0 && (!$target instanceof OSAT)) $rollMod -= 1; //Easier to deliver marines to destroyed sections i.e direct to Primary section.	       

		foreach ($target->enhancementOptions as $enhancement) {//Defender quality can influence roll too.
		    $enhID = $enhancement[0];
			$enhCount = $enhancement[2];		        
			if($enhCount > 0) {		            
		        if ($enhID == 'ELITE_CREW') $rollMod += $enhCount;	//Elite Crews are better at defending.
		        if ($enhID == 'POOR_CREW') $rollMod -= $enhCount; //Poor Crews are worse.
		        if ($enhID == 'MARK_FERV') $rollMod += $enhCount; //Markab Fervor causes defenders to fight harder.		        	
			}
		}
		$rollMod += Officers::boardingShift($target); //An Expert Security Officer moves every boarding roll 2 in the defender's favour.

        return $rollMod;
        		
	}//endof getDeliveryRollMod
	
	protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void{ //really no matter what exactly was hit!

		$shooter = $gamedata->getShipById($fireOrder->shooterid);
		$target = $gamedata->getShipById($fireOrder->targetid);
			
		if ($system->advancedArmor) {//no effect on Advanced Armor for Younger Races equipped with this e.g. Shadow Omega.	
			$fireOrder->pubnotes .= "<br> Marines cannot attack systems with advanced armor.";				
			return; 	
		}

		//Can proceed with boarding actions, roll to see if Marines are delivered.		
		$rollMod = $this->getDeliveryRollMod($shooter, $target, $gamedata, $fireOrder);		
		$deliveryRoll = max(0, Dice::d(10) + $rollMod);		

		$cnc = $ship->getSystemByName("CnC");//$this should be CnC, but just in case.		
		if($cnc) foreach($cnc->criticals as $critDisabled){ //some satellites have no C&C
			if($critDisabled->phpclass == "ShipDisabled"  && $critDisabled->turn <= $gamedata->turn) $deliveryRoll = 1;//Ship captured, auto success.		
		}		
		
		if($deliveryRoll <= 5){ //successful delivery, continue with applying critical effects.						
				
			switch($this->firingMode){
								
				case 1://Capture

					$fireOrder->pubnotes .= "<br>Roll(Mod): $deliveryRoll($rollMod) - A marine unit will attempt to capture enemy ship next turn.";			
						if($cnc){
								if($this->eliteMarines){//Are Marines Elite?
									$crit = new CaptureShipElite(-1, $ship->id, $cnc->id, 'CaptureShipElite', $gamedata->turn+1); //Takes effect next turn.
									$crit->updated = true;
									$cnc->criticals[] =  $crit;
									Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note pod attached this turn.	
								}else{//Not Elite Marines					
									$crit = new CaptureShip(-1, $ship->id, $cnc->id, 'CaptureShip', $gamedata->turn+1);  //Takes effect next turn.
									$crit->updated = true;
									$cnc->criticals[] =  $crit;
									Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note pod attached this turn.	
								}							    		
			            }				
				
					break;

				case 2://Sabotage

					if($fireOrder->calledid != -1 && !($system instanceof Structure) && $system->location != 0){//Is a called shot and not structure, place crit on system.
							$fireOrder->pubnotes .= "<br>Roll(Mod): $deliveryRoll($rollMod) - A marine unit will attempt to sabotage " . $system->displayName ." system next turn.";
						if($this->eliteMarines){//Are Marines Elite?
							$crit = new SabotageElite(-1, $ship->id, $system->id, 'SabotageElite', $gamedata->turn+1); //Takes effect next turn.
							$crit->updated = true;
							$system->criticals[] =  $crit;
							Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note pod attached this turn.	
						}else{//Not Elite Marines			
							$crit = new Sabotage(-1, $ship->id, $system->id, 'Sabotage', $gamedata->turn+1); //Takes effect next turn.
							$crit->updated = true;
							$system->criticals[] =  $crit;
							Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note pod attached this turn.	
						}	
					}else{ //Has targeted ship generally, not a specific system.  Apply crit to CnC.
						$fireOrder->pubnotes .= "<br>Roll(Mod): $deliveryRoll($rollMod) - A marine unit will attempt sabotage operations on enemy ship next turn.";								
							if($cnc){
									if($this->eliteMarines){//Are Marines Elite?
										$crit = new SabotageElite(-1, $ship->id, $cnc->id, 'SabotageElite', $gamedata->turn+1); //Takes effect next turn.
										$crit->updated = true;
										$cnc->criticals[] =  $crit;
										Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note pod attached this turn.							
									}else{//Not Elite Marines					
										$crit = new Sabotage(-1, $ship->id, $cnc->id, 'Sabotage', $gamedata->turn+1);  //Takes effect next turn.
										$crit->updated = true;
										$cnc->criticals[] =  $crit;
										Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note pod attached this turn.	
									}							    		
				            }				
					}	
					
					break;				
				
				case 3://Rescue

					$fireOrder->pubnotes .= "<br>Roll(Mod): $deliveryRoll($rollMod) - A marine unit will attempt their rescue mission next turn.";			
						if($cnc){
								if($this->eliteMarines){//Are Marines Elite?
									$crit = new RescueMissionElite(-1, $ship->id, $cnc->id, 'RescueMissionElite', $gamedata->turn+1); //Takes effect next turn.
									$crit->updated = true;
									$cnc->criticals[] =  $crit;
									Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note marines have boarded this turn
								}else{//Not Elite Marines					
									$crit = new RescueMission(-1, $ship->id, $cnc->id, 'RescueMission', $gamedata->turn+1);  //Takes effect next turn.
									$crit->updated = true;
									$cnc->criticals[] =  $crit;
									Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note pod attached this turn.	
								}							    		
			            }	
				
					break;			
				
			}
		}elseif($deliveryRoll >= 6 && $deliveryRoll <=8){//Unsuccessful delivery
			$this->ammunition++;//Marines weren't eliminated, they just weren't delivered.  Give ammunition back to weapon.
			Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);
			$fireOrder->pubnotes .= "<br>Roll(Mod): $deliveryRoll($rollMod) - A marine unit was beaten back by defenders but managed to transport back to safety.";
			Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note pod attached this turn.							
			return;	
		}else{//Roll result is 9 or over
			$fireOrder->pubnotes .= "<br>Roll(Mod): $deliveryRoll($rollMod) - A marine unit was eliminated by defenders whilst trying to board the enemy ship.";
			Marines::recordBoarding($fireOrder->targetid);//Add id entry to static variable to note pod attached this turn.								
			return;
		}			
	}//endof onDamagedSystem() 		
	
	public function getDamage(?FireOrder $fireOrder): int{ //Damage is handled in criticalPhaseEffects()
		return 0;
	}

	public function setMinDamage(): void{     $this->minDamage = 0;      }
	public function setMaxDamage(): void{     $this->maxDamage = 0;      }

	public function stripForJson(): stdClass {
			$strippedSystem = parent::stripForJson();    
			$strippedSystem->ammunition = $this->ammunition;			
//			$strippedSystem->isBoardingAction = $this->isBoardingAction;                          
			return $strippedSystem;
	}	
	
} //endof class CombatTransporter


//class MicroJumpSystem extends Weapon implements SpecialAbility, DefensiveSystem{
class MicroJumpSystem extends Weapon implements SpecialAbility{	
    public ?string $name = "MicroJumpSystem";
    public int|string|null $displayName = "Warp Drive";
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
	
	public int|float $range = 0;
	public int|float|null $loadingtime = 4;
    public int|float $rangePenalty = 0;
	
	public string $animation = "blink";
	public array $animationColor = array(255, 255, 0);
	public int|float $animationExplosionScale = 0.3; //single hex explosion
	
	public array $firingModes = array(
		1 => "Warp Jump"
	);
	public bool $preFires = true;
	protected bool $shootsStraight = true; //Denotes for Front End to use Line Arcs, not circles.
	protected bool $specialArcs = true;	//Denotes for Front End to redirect to weapon specific function to get arcs.			
	public int|float $repairPriority = 6;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired
	private int $baseLoadingTime = 4; //Can be altered by a IncreasedRecharge1 critical, so we need to remember it's base value.
    public bool $ignoresLoS = false; //I assume we're not warping thru Terrain.

    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, int $range, int $loading){
		if ( $maxhealth == 0 ) $maxhealth = 9; //Set these as you like.
        if ( $powerReq == 0 ) $powerReq = 0;                           
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        $this->startArc = $startArc;       	
        $this->endArc = $endArc;
        $this->range = $range; //Set range value passed from SCS
 		$this->outputDisplay = $this->range;
		$this->loadingtime = $loading; //Set loading values in SCS too so we can alter for more modern Trek ships		  
		$this->baseLoadingTime = $loading;       
    }

	public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
		parent::onConstructed($ship, $turn, $phase);

		foreach($ship->systems as $system){
			if($system->displayName == "Nacelle"){
				if ( $system->maxhealth <= $system->getRemainingHealth() ) continue; //skip undamaged systems...
            	$currentDamage = $system->maxhealth - $system->getRemainingHealth();				
				if($currentDamage >= (ceil($system->maxhealth/2))){
					$this->range = max(0, $this->range - 2); //Reduce by 1 for each Nacelle that has taken more than 50% damage.
					$this->outputDisplay = max(0, $this->outputDisplay - 2);		
				} 
			}
		}			

	}

    protected array $possibleCriticals = array(
            20 =>array("IncreasedRecharge1")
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
	/*
	public function getDefensiveType()	{
		return "Blink"; //Different category so it works in parallel with EM Shield effect of Shading Field
	}

	//I kept the ballistic hit change mod after a jump, seem appropriate but can be removed if Wolfgang doesn't want it
	public function getDefensiveHitChangeMod($target, $shooter, $pos, $turn, $weapon) {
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

			// Multiply distance by 2 to get the modifier, adjust as needed.
			$mod = $dis * 2;

			return $mod;
		}else{
			return 0;
		}	
	}

	public function getDefensiveDamageMod($target, $shooter, $pos, $turn, $weapon){
		return 0;
	}
	*/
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
        //$rolled = 1; //For debugging

		$targetPos = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
        $dis = mathlib::getDistanceHex($shipPos, $targetPos); //How many hexes did player choose to jump. 

		//Then see what was rolled and create movement orders/crits accordingly.
		if($rolled <= 16){	//E.g. 1-16 successful

        	$fireOrder->rolled = $rolled; 
			$fireOrder->shotshit++; //Mark hit.

			$this->doWarpJump($gamedata,$targetPos, $ship, $dis);
			$fireOrder->pubnotes .= " Warp Drive activates succesfully and moves ship to new hex.";

		//I've removed the deviation logic for Mirco Jump atm, not sure if this is required.  This means there's just a 20% chance of failure. 			
		/*} else if($rolled >= 17 && $rolled <= 18){  //17 - Success but towards a different counterclockwise/clockwise hex facings.
			$newPos = null;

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
		
			$this->doWarpJump($gamedata,$newPos, $ship, $dis);
			
			//Update fireOrder details with new targetPos		
			$fireOrder->x = $newPos->q;
			$fireOrder->y = $newPos->r;
        	$fireOrder->updated = true;
			$fireOrder->shotshit++; //Mark hit.	

		*/} else if($rolled == 19){ //19 - Fail, test jump engine for explosion then return.
        	$fireOrder->rolled = $rolled; 

			$fireOrder->pubnotes .= " Warp jump attempt was unsuccesful!";						
			return;

		} else if($rolled >= 20){ //20- Fail with ForcedOfflineOneTurn Crit
        	$fireOrder->rolled = $rolled; 

			//Force cooldown as crit failue, if ship didn't blow up :)
			$crits = array(); 
			$crits = $this->testCritical($ship, $gamedata, $crits); //Need to force critical test outside normal routine

			$fireOrder->pubnotes .= " Warp Drive failed to jump and has rolled for potential critical effect.";					
			return;
		}	

	} //endof function fire	

	private function doWarpJump(TacGamedata $gamedata, OffsetCoordinate $targetPos, BaseShip $ship, int|float $distance): void{
	
		$lastMove = $ship->getLastMovement();
		
		//Create new movement orders to $targetPos.
        $transverseJump = new MovementOrder(null, "prefire", new OffsetCoordinate($targetPos->q, $targetPos->r), 0, 0, $lastMove->speed, $lastMove->heading, $lastMove->facing, false, $gamedata->turn, $distance, 0);

		//Add Tranverse movement order to database and in-memory movement array
		//so subsequent prefire weapons see the updated position.
		Manager::insertSingleMovement($gamedata->id, $ship->id, $transverseJump);
		$ship->setMovement($transverseJump);		

		/*
		//No need to check for collision now, as there's no deviation and Warp Jump obeys Line of Sight at Targeting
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
			//$collision = $this->checkForCollisions($ship, $transverseJump,  $gamedata, $crashShipPoS, $crashShip);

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
		*/		
	}

	/* //Not needed, no check for collision necessary
	private function checkForCollisions($ship, $transverseJump, $gamedata, $terrainPosition, $crashShip){
	    $collisiontargets = array(); // Initialize array
		
		if ($crashShip->Huge > 0) { //Terrain occupies more than just 1 hex!  Need to check all of its hexes.
			// Add code that calls a new function, and replicates check below for all hexes within radius.
			$radiusHexes = mathlib::getNeighbouringHexes($terrainPosition, $crashShip->Huge);
                
			$startMove = $ship->getLastTurnMovement($gamedata->turn);
			$previousPosition = $startMove->position; //This will change as we go through movements, but need to initialise as where the ship starts this turn.
			$previousFacing = $startMove->getFacingAngle();
							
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
		}else{					
			// Now check other movements in the turn.
			$startMove = $ship->getLastTurnMovement($gamedata->turn);	//initialise as last move in previous turn, in case first move takes ship in asteroid.				
			$previousPosition = $startMove->position; //This will change as we go through movements, but need to initialise as where the ship starts this turn.			 
			$previousFacing = $startMove->getFacingAngle();			
				
					// Check if the position matches the asteroids, e.g. zero distance.
					if ($terrainPosition->q == $transverseJump->position->q && $terrainPosition->r == $transverseJump->position->r) {
						$relativeBearing = $this->getTempBearing($previousPosition, $terrainPosition, $ship, $previousFacing);
						$location = $this->getCollisionLocation($relativeBearing, $ship);
						$collisiontargets[$crashShip->id] = $location; // Add to array to be targeted.
					}
		}

	    return $collisiontargets;		
		
	}//end of checkForCollisions()		


	private function getTempBearing($shipPosition, $asteroidPosition, $ship, $facing){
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


	private function getCollisionLocation($relativeBearing, $target) {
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
	*/

/*
	public function setSystemDataWindow($turn){							
		$this->data["Special"] = "Warp jump: activated before the Firing Phase, jumps the ship forward in a straight line.";
		$this->data["Special"] .= "<br>Cannot jump through enormous units. 20% chance of failure.";
		$this->data["Special"] .= "<br>3 turn cooldown between jumps.";
		parent::setSystemDataWindow($turn);     

	}	
*/

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		$this->data["Special"] = "The warp jump is activated before the firing phase to jump the ship forward in a straight line.";
		$this->data["Special"] .= "<br>Cannot jump through enormous units. 20% chance of failure.";
		$this->data["Special"] .= "<br>There is a 3 turn cooldown before another jump can be initiated.";
	}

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


class TrekShieldProjectionKelly extends TrekShieldProjection{
public ?string $name = "TrekShieldProjection";
    public int|string|null $displayName = "Shield Projection";
    public bool $primary = true;
	public bool $isPrimaryTargetable = false; //shouldn't be targetable at all, in fact!
	public bool $isTargetable = false; //cannot be targeted ever!
    public ?string $iconPath = "TrekShieldProjectionF.png"; //overridden anyway - to indicate proper direction
	public bool $isCloaked = false;
	protected bool $doCountForCombatValue = false; //don't count when estimating remaining combat value - shields are overloaded and regenerating all the time, do not represent permanent loss of combat ability
    
	protected array $possibleCriticals = array(); //no criticals possible
	
	//Shield Projections cannot be repaired at all!
	public int|float $repairPriority = 0;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired

	private array $projectorList = array();
	
	
    public function setCritical(?Critical $critical, int|float|null $turn = 0): void{ //do nothing, shield projection should not receive any criticals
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

		$absorb = $this->output - $this->armour;
		$this->data["Special"] = "Absorbs damage from incoming shots before they reach the hull.";
		$this->data["Special"] .= "<br>Absorbs up to " . $absorb . " damage per hit after projection armour, against each impact (e.g. every rake) separately.";
		//$this->data["Special"] .= "<br>Projection armour cannot absorb more than half of any impact.";
		$this->data["Special"] .= "<br>Its structure is its damage capacity: at zero it stops working. Cannot be destroyed unless its structure block is.";
		$this->data["Special"] .= "<br>NOT a shield for any shield-related interactions.";
		
		$this->outputDisplay = $this->armour . '/' . $absorb . '/' . $this->getRemainingCapacity();//override on-icon display default
	}	
	
	public function getRemainingCapacity(): int|float{
		return $this->getRemainingHealth();
	}
	
	public function getUsedCapacity(): int|float{
		return $this->getTotalDamage();
	}
	
	public function absorbDamage(?BaseShip $ship,?TacGamedata $gamedata,int|float|null $value, ?int $fireOrderid = -1, ?int $shooterid = null, ?int $weaponid = null): void{ //or dissipate, with negative value
		//$fireOrderid ties what the projection soaked to the shot that caused it, and $shooterid/$weaponid
		//let submitDamages link it when that order has no id yet - see the identical note on
		//TrekShieldProjection::absorbDamage. Regeneration passes none of them and stays unlinked (-1).
		$damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $value, 0, 0, $fireOrderid, false, false, "Absorb/Regenerate!", "TrekShieldProjection", $shooterid, $weaponid);
		$damageEntry->updated = true;
		$this->damage[] = $damageEntry;
	}
	
	
	
	//decision whether this system can protect from damage - value used only for choosing strongest shield to balance load.
	public function doesProtectFromDamage(int|float|null $expectedDmg, ?ShipSystem $systemProtected = null, int|bool|null $damageWasDealt = false, int|float|null $inflictingShots = 1, bool $isUnderShield = false, ?BaseShip $shooter = null): int|float {
		$ship = $this->getUnit(); //GTS
		if($damageWasDealt || $isUnderShield) return 0; //does not protect from overkill damage, just first impact. Also does not protect from internal damage.
		if($ship->isCloaked) return 0; //shield is not active when cloaked    GTS
		
		$remainingCapacity = $this->getCapacityAgainstShooter($this->getRemainingCapacity(), $shooter); //Walkers of Sigma-957: a fleet that has scanned this race cannot be stopped by this pool's last N points
		$protectionValue = 0;
		if($remainingCapacity>0){
			$protectionValue = ($remainingCapacity / $inflictingShots) + $this->armour; //distribute capacity over shots
		}
		return $protectionValue;
	}
	//actual protection
	public function doProtect(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon, ?ShipSystem $systemProtected, int|float|null $effectiveDamage,int|float $effectiveArmor): int|array{ //hook for actual effect of protection - return modified values of damage and armor that should be used in further calculations

		$ship = $this->getUnit(); //GTS
		$returnValues=array('dmg'=>$effectiveDamage, 'armor'=>$effectiveArmor);
		if($ship->isCloaked) return $returnValues; //shield is not active when cloaked    GTS - damage and armour as they came (was 0: the caller reads ['dmg'] / ['armor'])
		$damageToAbsorb=$effectiveDamage; //shield works BEFORE armor
		$damageAbsorbed=0;
		
		if($damageToAbsorb<=0) return $returnValues; //nothing to absorb
		
		$remainingCapacity = $this->getCapacityAgainstShooter($this->getRemainingCapacity(), $shooter); //Walkers of Sigma-957: a fleet that has scanned this race cannot be stopped by this pool's last N points
		$absorbedDamage = 0;
		
		if($remainingCapacity>0) { //else projection does not protect
			$absorbedFreely = 0;
			//first, armor takes part
			//$absorbedFreely = min($this->armour, (floor($damageToAbsorb/2)));
			$absorbedFreely = $this->armour; //This version CAN absorb more than half of any imapct, so just deduct armour.
			$damageToAbsorb += -$absorbedFreely;
			//next, actual absorbtion
			$absorbedDamage = min($this->output - $this->armour, $remainingCapacity, $damageToAbsorb ); //no more than output (modified by already accounted for armor); no more than remaining capacity; no more than damage incoming
			$damageToAbsorb += -$absorbedDamage;
			if($absorbedDamage>0){ //mark!
				$this->absorbDamage($target,$gamedata,$absorbedDamage, $fireOrder->id, ($shooter ? $shooter->id : null), ($weapon ? $weapon->id : null));//link to the shot so the combat log can report it
			}
			$returnValues['dmg'] = $damageToAbsorb;
			$returnValues['armor'] = min($damageToAbsorb, $returnValues['armor']);
		}

		return $returnValues;
	} //endof function doProtect

	function addProjector(ShipSystem $projector): void{
		if($projector) $this->projectorList[] = $projector;
	}
	
	//effects that happen in Critical phase (after criticals are rolled) - replenishment from active projectors 
	public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
		
		parent::criticalPhaseEffects($ship, $gamedata);//Call parent to apply effects like Limpet Bore.
					
		if($this->isDestroyed()) return; //destroyed system does not work... but other critical phase effects may work even if destroyed!
		
		$activeProjectors = 0;
		$projectorOutput = 0;
		$toReplenish = 0;
		
		foreach($this->projectorList as $projector){
			if ( ($projector->isDestroyed($gamedata->turn))
			     || ($projector->isOfflineOnTurn($gamedata->turn))
			) continue;
			$activeProjectors++;
			$projectorOutput += $projector->getOutputOnTurn($gamedata->turn);
		}
		/*after all - shield will NOT fall!
		if($activeProjectors <= 0){ //no active projectors - shield is falling!
			$toReplenish = -$this->getRemainingCapacity();	
			*/
		if($activeProjectors > 0){ //active projectors present - reinforce shield!
			$toReplenish = min($projectorOutput,$this->getUsedCapacity());		
		}
		
		if($toReplenish != 0){ //something changes!
			$this->absorbDamage($ship,$gamedata,-$toReplenish);
		}
	} //endof function criticalPhaseEffects
	
	public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();

		$strippedSystem->outputDisplay = $this->outputDisplay;
		
        return $strippedSystem;
	}
}//endof class TrekShieldProjectionKelly


//New version of Phaser so it can be adjusteted in KellyTrek without affecting existing Trek units
class TrekPhaserKelly extends TrekPhaserBase{
		public ?string $name = "TrekPhaserKelly";
        public int|string|null $displayName = "Type 6 Phaser";
        public ?string $iconPath = "TrekPhaserM.png"; 
        public int $raking = 10;
        
        public int|float $intercept = 2;
	    public int $priority = 6; //heavy Raking - they are light Raking technically, but among Federation weapons they're heavier ones
		public int $priorityAF = 6; //count as moderately strong vs fighters
		
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 2;
		public int|float $guns = 0;		
		public array $gunsArray = array( 1 => 0, 2=> 0);		
        public int|float $rangePenalty = 0.3; //1.5 per hex.
        public array $rangePenaltyArray = array(1=> 0.3, 2=> 1);		
        public array $fireControl = array(3, 3, 3);
        public array $fireControlArray = array(1=> array(3, 3, 3), 2=> array(6, 2, 0));		

        public string $damageType = "Raking";
		public array $damageTypeArray = array( 1 => "Raking", 2=> "Standard");		
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Raking", 2=> "AntiFighter");
		public bool $uninterceptable = true;
		private int|float|null $damageRolled = null;

        public int|bool $boostable = true;
        public $boostEfficiency = 0;
        public ?int $maxBoostLevel = 3;		

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, int $guns = 2){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 7;
			if ( $powerReq == 0 ) $powerReq = 5;
			$this->guns = $guns;
			$this->boostEfficiency = $guns;			
			$gunsAF = $guns * 2;
			$this->gunsArray = array(1=>$guns, 2=>$gunsAF);			
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

	 	public function getInterceptRating(int|float|null $turn): int{
			return 2;
		}

        public function setSystemDataWindow(int|float|null $turn): void{
            $boost = $this->getExtraDicebyBoostlevel($turn); 			
            parent::setSystemDataWindow($turn);			
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
				$this->data["Special"] .= "<br>Cannot be intercepted.";
				$this->data["Special"] .= '<br>Can be boosted for increased dmg output (+1d6 each hit per 2 power added, up to ' . $this->boostEfficiency . ' times).';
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
                case 5:
                    $add = 5;
                    break;
                case 6:
                    $add = 6;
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

		public function getDamage(?FireOrder $fireOrder): int|float|null{
            $add = $this->getExtraDicebyBoostlevel($fireOrder->turn);
		
			if($fireOrder->firingMode == 1){
				switch($this->turnsloaded){
					case 0:
					case 1:
						return Dice::d(6, 3 + $add);
					default:
						return Dice::d(6, 6 + $add);
				}
			}else if($fireOrder->firingMode == 2){

				if($this->damageRolled == null){ // Roll damage for this firing round

					switch($this->turnsloaded){
						case 0:
						case 1:
							$this->damageRolled = Dice::d(6, 6 + $add);;
							break;

						default:
							$this->damageRolled = Dice::d(6, 12 + $add);
							break;
					}
				}

				return round($this->damageRolled / 4);

			}else{
				return 0; // Safety check.
			}
		return null; }

        public function getAvgDamage(): int|float{
            $this->setMinDamage();
            $this->setMaxDamage();

            $min = $this->minDamage;
            $max = $this->maxDamage;
            $avg = round(($min+$max)/2);
            return $avg;
        }		

 		public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 3 ;
                    break;
                default:
                    $this->minDamage = 6 ;  
                    break;
            }
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 18 ;
                    break;
                default:
                    $this->maxDamage = 36 ;  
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

}//end of class TrekPhaserKelly


class TrekPhaserKellyType7 extends TrekPhaserBase{
		public ?string $name = "TrekPhaserKellyType7";
        public int|string|null $displayName = "Type 7 Phaser";
        public ?string $iconPath = "TrekPhaserH.png"; 
        public int $raking = 10;
        
        public int|float $intercept = 2;
	    public int $priority = 6; //heavy Raking - they are light Raking technically, but among Federation weapons they're heavier ones
		public int $priorityAF = 6; //count as moderately strong vs fighters
		
        public int|float|null $loadingtime = 2;
		public int|float|null $normalload = 0;
		public int|float $guns = 1; //One gun, two shots.		
		public array $gunsArray = array( 1 => 1, 2=> 1);	
		public int|float|null $shots = 0;	
        public int|float $defaultShots = 0;		
        public int|float $rangePenalty = 0.3; //1.5 per hex.
        public array $rangePenaltyArray = array(1=> 0.3, 2=> 0.3);		
        public array $fireControl = array(3, 3, 3);
        public array $fireControlArray = array(1=> array(3, 3, 3), 2=> array(3, 3, 3));		

        public string $damageType = "Raking";
		public array $damageTypeArray = array( 1 => "Raking", 2=> "Raking");		
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Sustained", 2=> "Normal");
		public bool $uninterceptable = true;
        public bool $overloadable = false; //Not actually required and messes with stop overload button.
        public bool $alwaysoverloading = true;
        public int $extraoverloadshots = 2;
        public array $extraoverloadshotsArray = array(1=>2, 2=>0);       
        public ?int $overloadturns = 2;
        public ?int $overloadshots = 2;
        private array $sustainedTarget = array(); //To track for next turn which ship was fired at in Sustained Mode and whether it was hit.
        private array $sustainedSystemsHit = array(); //For tracking systems that were hit and how much armour they should be reduced by following turn if hit again.

        public int|bool $boostable = true;
        public $boostEfficiency = 0;
        public ?int $maxBoostLevel = 3;			

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, int $shots = 2){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 7;
			if ( $powerReq == 0 ) $powerReq = 5;
			$this->shots = $shots;
			$this->defaultShots = $shots;
			$this->boostEfficiency = $shots;			
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function isOverloadingOnTurn(int|float|null $turn = null): bool{
            return true;
        }

        public function calculateHitBase(TacGamedata $gamedata, FireOrder $fireOrder): void {
            if (
                $this->isOverloadingOnTurn($gamedata->turn) &&
                isset($this->sustainedTarget[$fireOrder->targetid]) &&
                $this->sustainedTarget[$fireOrder->targetid] >= 1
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
		
		//No forcedOfflineCrit after firing Sustained.
		public function hasSustainedCooldown(): bool
		{
			return false;    
		}       		

        public function setSystemDataWindow(int|float|null $turn): void{
            $boost = $this->getExtraDicebyBoostlevel($turn); 			
            parent::setSystemDataWindow($turn);			
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
				$this->data["Special"] .= "<br>Cannot be intercepted.";
				$this->data["Special"] .= "<br>Default firing mode is sustained, can be fired as a normal shot using Firing Mode 2.";				
				$this->data["Special"] .= '<br>Can be boosted for increased dmg output (+1d6 each hit per 2 power added, up to ' . $this->boostEfficiency . ' times).';
				$this->data["Boostlevel"] = $boost;				
			}
	
        private function getExtraDicebyBoostlevel(int|float|null $turn): int{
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
                case 5:
                    $add = 5;
                    break;
                case 6:
                    $add = 6;
                    break;	
               case 7:
                    $add = 7;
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


		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->data = $this->data;
			$strippedSystem->minDamage = $this->minDamage;
			$strippedSystem->minDamageArray = $this->minDamageArray;
			$strippedSystem->maxDamage = $this->maxDamage;
			$strippedSystem->maxDamageArray = $this->maxDamageArray;	
            if (isset($this->sustainedTarget) && !empty($this->sustainedTarget)) {
                $strippedSystem->sustainedTarget = $this->sustainedTarget;
            }  						
			return $strippedSystem;
		}

		public function getDamage(?FireOrder $fireOrder): int|float{
			return Dice::d(10,2)+14;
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
            $this->minDamage = 7 ;  
		}
             
        public function setMaxDamage(): void{
        	$this->maxDamage = 42 ;  
		}

}


class TrekPhaserKellyType4 extends LinkedWeapon{		
		public ?string $name = "TrekPhaserKellyType4";
		public int|string|null $displayName = "Type 4 Phaser";
		public ?string $iconPath = "TrekFtrPhaser2.png";
		public string $animation = "trail";
		public array $trailColor = array(255, 163, 26);	
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 2;
		
        public array $loadingtimeArray = array(1=>1, 2=>2);
		public int|float|null $shots = 2;
		public int|float $defaultShots = 2;
		public int|float $intercept = 2;
		public int|string|null $firingMode = 1;
		public array $firingModes = array(1 =>'Standard');
		
		public array $priorityArray = array(1=>4, 2=>4); //standard shot is very light, but charged almost equals Gatling Pulse Cannon (and LPA is twin-linked...)
	    public int|float $rangePenalty = 1;
        public array $fireControl = array(0, 0, 0);
		
		public string $damageType = "Raking";
		public string $weaponClass = "Particle";  

		function __construct(int $startArc, int $endArc, int $nrOfShots = 2){
			$this->defaultShots = $nrOfShots;
			$this->shots = $nrOfShots;
			$this->intercept = $nrOfShots;
			parent::__construct(0, 1, 0, $startArc, $endArc);
		}	

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
			$this->data["Special"] = "Can fire accelerated after 1 turn of recharge";  
			$this->data["Special"] .= "<br>REMINDER: as an accelerator weapon, it will not be used for interception unless specifically ordered to do so!"; 
		}
		
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
				switch($this->turnsloaded){
				case 0:
            	case 1:
                	return Dice::d(6, 2);
			    			break;
            	case 2:
            	   	return Dice::d(6, 4);
			    			break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->turnsloaded){
						case 0:
						case 1:
								$this->minDamage = 2;
								break;
						case 2:
								$this->minDamage = 4;
								break;
				}
		}							
		
		public function setMaxDamage(): void{
				switch($this->turnsloaded){
						case 0:
						case 1:
								$this->maxDamage = 12;
								break;
						case 2:
								$this->maxDamage = 24;
								break;
				}
		}
		
		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->data = $this->data;
			$strippedSystem->minDamage = $this->minDamage;
			$strippedSystem->maxDamage = $this->maxDamage;				
			return $strippedSystem;
		}			
}//end of class TrekPhaserKellytype4



//New version of Photon Torp so it can be adjusteted in KellyTrek without affecting existing Trek units
class TrekPhotonTorpKelly extends TrekPhotonTorp{
        public ?string $name = "TrekPhotonTorpKelly";
        public int|string|null $displayName = "Photon Torpedo";
		public ?string $iconPath = "TrekPhotonicTorpedo.png";
        public int|float $range = 40;
		public int $distanceRange = 60;
        
        public int|float|null $loadingtime = 2; // 1 turn
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 1, 2); // fighters, <mediums, <capitals; INCLUDES BOTH LAUNCHER AND MISSILE DATA!
	    
		public int $priority = 5; //Standard Medium weapon; maybe even heavy...
	    
		public int|string|null $firingMode = 'Ballistic'; //firing mode - just a name essentially
		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Ballistic"; //should be Ballistic and Matter, but FV does not allow that. Instead decrease advanced armor encountered by 2 points (if any) (usually system does that, but it will account for Ballistic and not Matter)
	 
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= 'Benefits from offensive EW.';			
        }
        
    public function getDamage(?FireOrder $fireOrder): int{ 		
		//return Dice::d(6, 3)+6; 
		return 20;  
	}

        public function setMinDamage(): void{     $this->minDamage = 20;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20;      }
		
}//endof TrekPhotonTorpKelly

class TrekPhotonTorpMultiKelly extends Torpedo{
    
        public ?string $name = "TrekPhotonTorpMultiKelly";
        public int|string|null $displayName = "Photon Launcher";
		public ?string $iconPath = "TrekPhotonicTorpedo.png";
        public int|float $range = 20;
		public int $distanceRange = 40;
        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 3;
        public int|float $defaultShots = 1;
        public int|float|null $normalload = 3;
        public int|float $rangePenalty = 0;
        public array $fireControl = array(1, 1, 2); // fighters, <mediums, <capitals;
	    
		public int $priority = 5; //Standard Medium weapon; maybe even heavy...
	    
		public int|string|null $firingMode = 'Torpedo'; //firing mode - just a name essentially        
        public array $animationColor = array(51, 204, 255);       
        //public $trailColor = array(255, 188, 0);
        public string $animation = "torpedo";

		//Saturation Mode (ships only): torpedoes fired at the same ship are merged into ONE fire order
		//by beforeFiringOrderResolution, then resolved as a single Pulse-type volley - one to-hit roll,
		//one interception, and every $grouping points the shot beats its needed number lands another
		//torpedo (base 1 + floor(margin/3)), capped by the number fired at that target. Fighter targets
		//are NOT saturated: they keep one torpedo per fighter (see fire() below).
        public string $damageType = 'Pulse';
        public int|float $grouping = 20; //+1 per 20%
        public int|float $maxpulses = 3; //upper bound (matches max held torpedoes); real per-order cap set in fire()
        public array $maxpulsesArray = array();

		public bool $canSplitShots = true;
    	public int $calledShotMod = 0; //Cannot make called shots against ships anyway, but shouldn't get modifier when we specificy specific fighters


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		        //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }


		/*Saturation Mode resolution. Ships: a merged fire order carries $fireOrder->shots torpedoes at
		one target; cap the Pulse volley at that count and let Weapon::fire() do one roll + one
		interception for the whole volley. Fighters: torpedoes are aimed one-per-fighter (own calledid),
		so resolve those in plain Standard mode - each torpedo is its own hit on its own fighter, no
		saturation bonus.*/
		public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
			$target = $gamedata->getShipById($fireOrder->targetid);
			if ($target instanceof FighterFlight){ //individual targeting - one torpedo, one fighter
				$savedType = $this->damageType;
				$this->damageType = 'Standard'; //bypass the Pulse volley path in Weapon::fire()
				parent::fire($gamedata, $fireOrder);
				$this->damageType = $savedType;
				return;
			}
			$this->maxpulses = max(1, (int)$fireOrder->shots); //this order's torpedo count is the cap
			parent::fire($gamedata, $fireOrder);
		}

		//base number of torpedoes that land on a hit: the shot hit at all, so at least one
		protected function getPulses(int|float|null $turn): int{
			return 1;
		}

		//every $grouping (=3) points the shot beats its needed number lands an extra torpedo
		protected function getExtraPulses(int|float|null $needed, int|float $rolled): int|float{
			return floor(($needed - $rolled) / $this->grouping);
		}

		public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
			$pulses = $this->getPulses($turn);
			$pulses += $this->getExtraPulses($needed, $rolled);
			$pulses = min($pulses, $this->maxpulses); //no more than torpedoes fired at this target
			$pulses = max($pulses, 1); //we only get here on a hit, so at least one lands
			return $pulses;
		}

      
        public function firedOnTurn(int|float|null $turn): int|float{  
        	$totalShots = 0; //Counter for shots this turns          
            foreach ($this->fireOrders as $fire){
                if ($fire->weaponid == $this->id && $fire->turn == $turn){
                    $totalShots += $fire->shots;
                }
            }
            return $totalShots;
        }
        
        public function calculateLoading(TacGamedata $gamedata): WeaponLoading
        {
            $loading = new WeaponLoading($this->turnsloaded, 0, 0, 0, $this->getLoadingTime(), $this->firingMode);
            $shotsfired = $this->firedOnTurn(TacGamedata::$currentTurn);
            if (TacGamedata::$currentPhase == 2)
            {
                if  
                ( $this->isOfflineOnTurn(TacGamedata::$currentTurn) )
                {
                    $loading = new WeaponLoading(0, 0, 0, 0, $this->getLoadingTime(), $this->firingMode);
                }
                else if ($shotsfired)
                {
                    $newloading = $this->turnsloaded-$shotsfired;
                    if ($newloading < 0)
                        $newloading = 0;

                $loading = new WeaponLoading($newloading, 0, 0, 0, $this->getLoadingTime(), $this->firingMode);
                }
            }
            else if (TacGamedata::$currentPhase == 1)
            {
                $newloading = $this->turnsloaded+1;
                if ($newloading > $this->getNormalLoad())
                    $newloading = $this->getNormalLoad();

                $loading = new WeaponLoading($newloading, 0, 0, 0, $this->getLoadingTime(), $this->firingMode);
            }

            return $loading;
        }//endof calculateLoading()


		public function beforeFiringOrderResolution(TacGamedata $gamedata): void {
		    $turn = $gamedata->turn; // Assume $turn is accessible from $gamedata
		    $shipOrders = [];
		    $fighterOrders = [];

		    // Group fire orders by targetid and type of target
		    foreach ($this->fireOrders as $fire) {
		        if ($fire->weaponid == $this->id && $fire->turn == $turn) {
		            $targetId = $fire->targetid;
		            $targetShip = $gamedata->getShipById($targetId);
		            
		            if ($targetShip instanceof FighterFlight) {                    
		                if (!isset($fighterOrders[$targetId])) {
		                    $fighterOrders[$targetId] = [$fire]; // Initialize as an array for multiple orders
		                } else {
		                    $fighterOrders[$targetId][] = $fire; // Add to the list of orders for this target
		                }
		            } else {            
		                if (!isset($shipOrders[$targetId])) {
		                    $shipOrders[$targetId] = $fire;
		                } else {
		                    $shipOrders[$targetId]->shots += $fire->shots;
		                }
		            }
		        }
		    }

		    // Process fighterOrders to ensure unique calledid for each fire order
		    foreach ($fighterOrders as $targetId => $fires) {
		        $fighterFlight = $gamedata->getShipById($targetId);

		        // Get a list of undestroyed fighters in the flight
		        $fighterList = [];
		        foreach ($fighterFlight->systems as $fighter) {
		            if (!$fighter->isDestroyed()) {
		                $fighterList[] = $fighter; // Add to the list of valid fighters
		            }
		            array_unshift($fighterList, $fighter); // array_unshift adds element at the beginning of array rather than at the end		    
		        }

		        // Assign unique calledid to fire orders
		        $fighterIndex = 0; // Keep track of the current fighter being targeted
		        foreach ($fires as $fire) {
		            if (!isset($fighterList[$fighterIndex])) {
		                break; // If there are no more fighters to assign, stop
		            }
		            $fire->calledid = $fighterList[$fighterIndex]->id; // Assign a unique fighter
		            $fighterIndex++; // Move to the next fighter
		        }
		    }

		    // Combine shipOrders and fighterOrders into this->fireOrders
		    $combinedOrders = [];

		    // Merge shipOrders
		    if (!empty($shipOrders)) {
		        $combinedOrders = array_merge($combinedOrders, array_values($shipOrders));
		    }

		    // Merge fighterOrders
		    if (!empty($fighterOrders)) {
		        foreach ($fighterOrders as $orders) {
		            $combinedOrders = array_merge($combinedOrders, $orders); // Flatten nested arrays
		        }
		    }

		    $this->fireOrders = $combinedOrders;
		    
		}//endof beforeFiringOrderResolution()
		

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}

			$this->data["Special"] .= "Can fire at multiple targets if it has enough shots.";
			$this->data["Special"] .= "<br>Saturation Mode: torpedoes from one launcher at the same ship form ONE volley with ONE to-hit roll. It lands one torpedo, plus one per 3 points it beats the needed number by (up to the number fired). Interception is rolled once per volley.";
			$this->data["Special"] .= "<br>Against fighter flights each torpedo attacks a different fighter; excess torpedoes are lost.";
		}
	
	        
        public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
            parent::onConstructed($ship, $turn, $phase);
            $this->shots = $this->turnsloaded;
        }        
        
        public function getDamage(?FireOrder $fireOrder): int{        return 15;   }
        public function setMinDamage(): void{     $this->minDamage = 15;   }
        public function setMaxDamage(): void{     $this->maxDamage = 15;     }
    
		public function stripForJson(): stdClass
		{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->maxVariableShots = $this->turnsloaded;
			return $strippedSystem;
		}     
    
    
    }


	class TrekImpulseDriveKelly extends Engine{
	//public $iconPath = "engineTechnical.png";
	public ?string $iconPath = "engine.png";
    public ?string $name = "engine";
    public int|string|null $displayName = "Impulse Drive";
    public bool $primary = true;
    public bool $isPrimaryTargetable = false;
    //public $boostable = false;//CAN boost!
    public ?string $outputType = "thrust";
	//public $baseOutput = 0;
	
	//private $warpDrives = array();
	
	
    protected array $possibleCriticals = array( //as actual output is minima, so should be crits!	       
        15=>"OutputReduced2",
        21=>"OutputReduced4",
        28=>"ForcedOfflineOneTurn"
    );
	
    
    function __construct(int $armour, int $maxhealth, int $powerReq, int $output, int $boostEfficiency){
        parent::__construct($armour, $maxhealth, $powerReq, $output, $boostEfficiency ); //($armour, $maxhealth, $powerReq, $output, $boostEfficiency
		//$this->baseOutput = $output;
    }
    /*
	function addThruster($thruster){
		if($thruster) $this->warpDrives[] = $thruster;
	}
	*/
	
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn); 	
		//$this->output = $this->getOutput();	
		$this->data["Efficiency"] = $this->boostEfficiency;
		$this->data["Special"] = "Provides sub-light thrust for vessel.";  
	}
	
	/*
    public function getOutput(){ 
		$this->output = $this->baseOutput;//reset base value!
	    	$output = $this->output; //corrected version 11.11.2024
		//count thrust from Warp Drives
		foreach($this->warpDrives as $thruster){
			$output += max(0,$thruster->getOutput());//cannot provide negative output!
		}			
        return $output;        
    } //endof function getOutput
	*/
	
	/*
	public function stripForJson(){
		//$this->output = $this->getOutput();	
        $strippedSystem = parent::stripForJson();
        //$strippedSystem->output = $this->getOutput();	
		//$strippedSystem->data = $this->data;	
        return $strippedSystem;
    }
	*/

}//endof class TrekImpulseDrive


//class MicroJumpSystem extends Weapon implements SpecialAbility, DefensiveSystem{
class MicroJumpSystemKelly extends Weapon implements SpecialAbility{	
    public ?string $name = "MicroJumpSystemKelly";
    public int|string|null $displayName = "Warp Drive";
	public bool $noProjectile = true;	
	public array $specialAbilities = array("PreFiring");
	public int|bool|null $specialAbilityValue = true; //so it is actually recognized as special ability!  		
    public ?string $iconPath = "MicroJumpSystem.png";	
	public string $damageType = "Standard"; //irrelevant, really
	public string $weaponClass = "Particle";
	public bool $hextarget = true;
	public bool $hidetarget = false;
	public bool $uninterceptable = true; //although I don't think a weapon exists that could intercept it...
	public bool $doNotIntercept = true; //although I don't think a weapon exists that could intercept it...
	public int $priority = 1;
	
	public int|float $range = 0;
	public int|float|null $loadingtime = 4;
    public int|float $rangePenalty = 0;
	
	public string $animation = "blink";
	public array $animationColor = array(255, 255, 0);
	public int|float $animationExplosionScale = 0.3; //single hex explosion
	
	public array $firingModes = array(
		1 => "Warp Jump"
	);
	public bool $preFires = true;
	protected bool $shootsStraight = true; //Denotes for Front End to use Line Arcs, not circles.
	protected bool $specialArcs = true;	//Denotes for Front End to redirect to weapon specific function to get arcs.			
	public int|float $repairPriority = 6;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired
	private int $baseLoadingTime = 4; //Can be altered by a IncreasedRecharge1 critical, so we need to remember it's base value.
    public bool $ignoresLoS = false; //I assume we're not warping thru Terrain.

    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, int $range, int $loading){
		if ( $maxhealth == 0 ) $maxhealth = 9; //Set these as you like.
        if ( $powerReq == 0 ) $powerReq = 0;                           
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        $this->startArc = $startArc;       	
        $this->endArc = $endArc;
        $this->range = $range; //Set range value passed from SCS
 		$this->outputDisplay = $this->range;
		$this->loadingtime = $loading; //Set loading values in SCS too so we can alter for more modern Trek ships		  
		$this->baseLoadingTime = $loading;       
    }

	public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
		parent::onConstructed($ship, $turn, $phase);

		foreach($ship->systems as $system){
			if($system->displayName == "Nacelle"){
				if ( $system->maxhealth <= $system->getRemainingHealth() ) continue; //skip undamaged systems...
            	$currentDamage = $system->maxhealth - $system->getRemainingHealth();				
				if($currentDamage >= (ceil($system->maxhealth/2))){
					$this->range = max(0, $this->range - 2); //Reduce by 1 for each Nacelle that has taken more than 50% damage.
					$this->outputDisplay = max(0, $this->outputDisplay - 2);		
				} 
			}
		}			

	}

    protected array $possibleCriticals = array(
            20 =>array("IncreasedRecharge1")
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
	/*
	public function getDefensiveType()	{
		return "Blink"; //Different category so it works in parallel with EM Shield effect of Shading Field
	}

	//I kept the ballistic hit change mod after a jump, seem appropriate but can be removed if Wolfgang doesn't want it
	public function getDefensiveHitChangeMod($target, $shooter, $pos, $turn, $weapon) {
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

			// Multiply distance by 2 to get the modifier, adjust as needed.
			$mod = $dis * 2;

			return $mod;
		}else{
			return 0;
		}	
	}

	public function getDefensiveDamageMod($target, $shooter, $pos, $turn, $weapon){
		return 0;
	}
	*/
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
        //$rolled = 1; //For debugging

		$targetPos = new OffsetCoordinate($fireOrder->x, $fireOrder->y);
        $dis = mathlib::getDistanceHex($shipPos, $targetPos); //How many hexes did player choose to jump. 

		//Then see what was rolled and create movement orders/crits accordingly.
		if($rolled <= 16){	//E.g. 1-16 successful

        	$fireOrder->rolled = $rolled; 
			$fireOrder->shotshit++; //Mark hit.

			$this->doWarpJump($gamedata,$targetPos, $ship, $dis);
			$fireOrder->pubnotes .= " Warp Drive activates succesfully and moves ship to new hex.";

		//I've removed the deviation logic for Mirco Jump atm, not sure if this is required.  This means there's just a 20% chance of failure. 			
		/*} else if($rolled >= 17 && $rolled <= 18){  //17 - Success but towards a different counterclockwise/clockwise hex facings.
			$newPos = null;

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
		
			$this->doWarpJump($gamedata,$newPos, $ship, $dis);
			
			//Update fireOrder details with new targetPos		
			$fireOrder->x = $newPos->q;
			$fireOrder->y = $newPos->r;
        	$fireOrder->updated = true;
			$fireOrder->shotshit++; //Mark hit.	

		*/} else if($rolled == 19){ //19 - Fail, test jump engine for explosion then return.
        	$fireOrder->rolled = $rolled; 

			$fireOrder->pubnotes .= " Warp jump attempt was unsuccesful!";						
			return;

		} else if($rolled >= 20){ //20- Fail with ForcedOfflineOneTurn Crit
        	$fireOrder->rolled = $rolled; 

			//Force cooldown as crit failue, if ship didn't blow up :)
			$crits = array(); 
			$crits = $this->testCritical($ship, $gamedata, $crits); //Need to force critical test outside normal routine

			$fireOrder->pubnotes .= " Warp Drive failed to jump and has rolled for potential critical effect.";					
			return;
		}	

	} //endof function fire	

	private function doWarpJump(TacGamedata $gamedata, OffsetCoordinate $targetPos, BaseShip $ship, int|float $distance): void{
	
		$lastMove = $ship->getLastMovement();
		
		//Create new movement orders to $targetPos.
        $transverseJump = new MovementOrder(null, "prefire", new OffsetCoordinate($targetPos->q, $targetPos->r), 0, 0, $lastMove->speed, $lastMove->heading, $lastMove->facing, false, $gamedata->turn, $distance, 0);

		//Add Tranverse movement order to database and in-memory movement array
		//so subsequent prefire weapons see the updated position.
		Manager::insertSingleMovement($gamedata->id, $ship->id, $transverseJump);
		$ship->setMovement($transverseJump);		

		/*
		//No need to check for collision now, as there's no deviation and Warp Jump obeys Line of Sight at Targeting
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
			//$collision = $this->checkForCollisions($ship, $transverseJump,  $gamedata, $crashShipPoS, $crashShip);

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
		*/		
	}

	/* //Not needed, no check for collision necessary
	private function checkForCollisions($ship, $transverseJump, $gamedata, $terrainPosition, $crashShip){
	    $collisiontargets = array(); // Initialize array
		
		if ($crashShip->Huge > 0) { //Terrain occupies more than just 1 hex!  Need to check all of its hexes.
			// Add code that calls a new function, and replicates check below for all hexes within radius.
			$radiusHexes = mathlib::getNeighbouringHexes($terrainPosition, $crashShip->Huge);
                
			$startMove = $ship->getLastTurnMovement($gamedata->turn);
			$previousPosition = $startMove->position; //This will change as we go through movements, but need to initialise as where the ship starts this turn.
			$previousFacing = $startMove->getFacingAngle();
							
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
		}else{					
			// Now check other movements in the turn.
			$startMove = $ship->getLastTurnMovement($gamedata->turn);	//initialise as last move in previous turn, in case first move takes ship in asteroid.				
			$previousPosition = $startMove->position; //This will change as we go through movements, but need to initialise as where the ship starts this turn.			 
			$previousFacing = $startMove->getFacingAngle();			
				
					// Check if the position matches the asteroids, e.g. zero distance.
					if ($terrainPosition->q == $transverseJump->position->q && $terrainPosition->r == $transverseJump->position->r) {
						$relativeBearing = $this->getTempBearing($previousPosition, $terrainPosition, $ship, $previousFacing);
						$location = $this->getCollisionLocation($relativeBearing, $ship);
						$collisiontargets[$crashShip->id] = $location; // Add to array to be targeted.
					}
		}

	    return $collisiontargets;		
		
	}//end of checkForCollisions()		


	private function getTempBearing($shipPosition, $asteroidPosition, $ship, $facing){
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


	private function getCollisionLocation($relativeBearing, $target) {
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
	*/

/*
	public function setSystemDataWindow($turn){							
		$this->data["Special"] = "Warp jump: activated before the Firing Phase, jumps the ship forward in a straight line.";
		$this->data["Special"] .= "<br>Cannot jump through enormous units. 20% chance of failure.";
		$this->data["Special"] .= "<br>3 turn cooldown between jumps.";
		parent::setSystemDataWindow($turn);     

	}	
*/

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		$this->data["Special"] = "The warp jump is activated before the firing phase to jump the ship forward in a straight line.";
		$this->data["Special"] .= "<br>Cannot jump through enormous units. 20% chance of failure.";
		$this->data["Special"] .= "<br>There is a 3 turn cooldown before another jump can be initiated.";
	}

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


}	//endof MicroJumpSystemKelly

class NacelleKelly extends JumpEngine{
    //public $name = "TrekWarpDrive";
    public int|string|null $displayName = "Nacelle";
    public ?string $iconPath = "WarpDrive.png";
    public bool $primary = true;
	public int|float $repairPriority = 7;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired
	
    protected array $possibleCriticals = array( //reduced output reduces available thrust
        12=>"OutputReduced1",
        24=>"OutputReduced2"
	);
	
    function __construct(int $armour, int $maxhealth, int $powerReq, int $output){
        parent::__construct($armour, $maxhealth, $powerReq, $output);
			$this->output = $output; //as JumpEngine doesn't show output really...

		/* JUMP_POINTS_PLAN.md section 9 - a warp nacelle is NOT a B5 jump engine. Trek ships go to
		   warp by themselves and leave nothing behind, so all 130-odd hulls in the Trek trees keep
		   the pre-2026 one-click method: boost in Initial Orders, gone at the end of the turn.
		   Marked on the CLASS rather than on each ship file because every instance of this class is
		   a nacelle - see JumpEngine::markLegacy for what it flips and why it is a flag.

		   ⚠️ MUST come after parent::__construct, which reads its 4th argument as a jump DELAY and
		   sets loadingtime from it. Here that argument is the IMPULSE RATING (TrekImpulseDrive sums
		   the nacelles' outputs for the ship's sublight thrust), so a nacelle rated 6 was claiming a
		   6-turn recharge it does not have.

		   ⭐⭐ false = "MY 4th ARGUMENT IS NOT A JUMP DELAY", and this is the ONLY caller in the tree
		   that passes it (user ruling 2026-08-29: Nacelles are out of scope of the recharge fix).
		   Up to that date markLegacy() reset the recharge to 1/1 for EVERY legacy drive, which was
		   right only here - the Shadow Phasing Drive, the Star Wars Hyperdrive and the BSG FTL Drive
		   all pass a real B5W jump delay and, since Stage 9, all really do spend it phasing in. See
		   JumpEngine::$hasJumpRecharge. */
		$this->markLegacy(false);
    }

     public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		/* Deliberately REPLACES the parent's text rather than appending to it - a nacelle is its own
		   thing and the generic engine wording does not describe it. The jump instruction is
		   restated here because of that replacement, not in addition to it. */
        $this->data["Special"] = "Nacelle is an FTL Drive, boost it in Initial Orders to warp out of game at end of turn.";
        $this->data["Special"] .= "<br>WARNING - Going to warp REMOVES ship from rest of the battle.";
        $this->data["Special"] .= "<br>If the Nacelle is damaged, the ship has a % chance of being destroyed instead.";
    }
}

?>
