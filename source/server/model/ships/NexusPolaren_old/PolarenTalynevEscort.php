<?php declare(strict_types=1);
class PolarenTalynevEscort extends LCV{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 140;
        $this->faction = "Nexus Polaren Confederacy (early)";
        $this->phpclass = "PolarenTalynevEscort";
        $this->imagePath = "img/ships/Nexus/polarenTalynev.png";
			$this->canvasSize = 70; //img has 200px per side
        $this->shipClass = "Talynev Cutter (Escort)";
			$this->variantOf = "Talynev Cutter";
			$this->occurence = "uncommon";
		$this->unofficial = true;
		$this->isd = 1771;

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
		$this->addPrimarySystem(8, new Bulkhead(0, 1));
		$this->addPrimarySystem(9, new Bulkhead(0, 1));

		$this->addFrontSystem(10, new LtBlastCannon(1, 4, 1, 240, 60));
		$this->addFrontSystem(11, new NexusSandCaster(2, 4, 2, 270, 90));
		$this->addFrontSystem(12, new LtBlastCannon(1, 4, 1, 300, 120));
    
        $this->addPrimarySystem(14, new Structure(3, 24));
	    
        $this->hitChart = array(
        		0=> array( 
        				10 => "Structure",
        				12 => "1:Sand Caster",
        				15 => "1:Light Blast Cannon",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		1=> array( //redirect to PRIMARY
        				10 => "Structure",
        				12 => "1:Sand Caster",
        				15 => "1:Light Blast Cannon",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //redirect to PRIMARY
        				10 => "Structure",
        				12 => "1:Sand Caster",
        				15 => "1:Light Blast Cannon",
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
