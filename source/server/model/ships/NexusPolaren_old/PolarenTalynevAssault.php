<?php declare(strict_types=1);
class PolarenTalynevAssault extends LCV{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 110;
        $this->faction = "Nexus Polaren Confederacy (early)";
        $this->phpclass = "PolarenTalynevAssault";
        $this->imagePath = "img/ships/Nexus/polarenTalynev.png";
			$this->canvasSize = 70; //img has 200px per side
        $this->shipClass = "Talynev Cutter (Assault)";
			$this->variantOf = "Talynev Cutter";
			$this->occurence = "common";
		$this->unofficial = true;
		$this->isd = 1716;

        $this->hangarRequired = ''; //Nexus LCVs are more independent than their B5 counterparts
	    $this->notes = 'May deploy independently.';
        
        $this->forwardDefense = 10;
        $this->sideDefense = 11;
        
		$this->agile = true;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14*5;

   		$this->enhancementOptionsEnabled[] = 'ELT_MRN'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MRN'; //To enable extra Marines enhancement
 
		$this->addFrontSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
  
		$this->addPrimarySystem(4, new Reactor(2, 7, 0, 0));
		$this->addPrimarySystem(5, new CnC(99, 1, 0, 0)); //C&C should be unhittable anyway
//        $this->addPrimarySystem(new AntiquatedScanner(4, 12, 4, 4));
    	$sensors = new Scanner(2, 7, 3, 4);
			$sensors->markLCV();
			$this->addPrimarySystem(6, $sensors);
		$this->addPrimarySystem(7, new Engine(2, 8, 0, 6, 3));

		$this->addFrontSystem(8, new StunBeam(2, 6, 5, 300, 60));
		$this->addFrontSystem(9, new GrapplingClaw(5, 0, 0, 300, 60, 4, false));
    
        $this->addPrimarySystem(11, new Structure(3, 24));
	    
        $this->hitChart = array(
        		0=> array( 
        				10 => "Structure",
        				12 => "1:Stun Beam",
        				15 => "1:Grappling Claw",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		1=> array( //redirect to PRIMARY
        				10 => "Structure",
        				12 => "1:Stun Beam",
        				15 => "1:Grappling Claw",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //redirect to PRIMARY
        				10 => "Structure",
        				12 => "1:Stun Beam",
        				15 => "1:Grappling Claw",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),        		
        ); //end of hit chart
    }

        public function getInitiativebonus(?TacGamedata $gamedata): int|float{
	    $iniBonus = parent::getInitiativebonus($gamedata);
            //may be boosted by LCV Controller...
	    $iniBonus += NexusPolarenLCVController::getIniBonus($this, $gamedata);
            return $iniBonus;
        }
	
}
?>
