<?php declare(strict_types=1);
class CraytanHelisRefit extends LCV{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 165;
        $this->faction = "Nexus Craytan Union (early)";
        $this->phpclass = "CraytanHelisRefit";
        $this->imagePath = "img/ships/Nexus/craytan_helis.png";
			$this->canvasSize = 65; //img has 200px per side
        $this->shipClass = "Helis Interdictor (2097)";
			$this->variantOf = "Helis Interdictor";
			$this->occurence = "common";
		$this->unofficial = true;
		$this->isd = 2097;

        $this->hangarRequired = ''; //Nexus LCVs are more independent than their B5 counterparts
	    $this->notes = 'May deploy independently.';
        
        $this->forwardDefense = 9;
        $this->sideDefense = 11;
        
		$this->agile = true;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14*5;
    
		$this->addAftSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
  
		$this->addPrimarySystem(4, new Reactor(3, 7, 0, 0));
		$this->addPrimarySystem(5, new CnC(99, 1, 0, 0)); //C&C should be unhittable anyway
//        $this->addPrimarySystem(new AntiquatedScanner(3, 12, 2, 4));
    	$sensors = new Scanner(3, 12, 2, 4);
			$sensors->markLCV();
			$this->addPrimarySystem(6, $sensors);
		$this->addPrimarySystem(7, new Engine(3, 12, 0, 6, 2));

		$this->addFrontSystem(8, new NexusCIDS(2, 4, 2, 240, 60));
		$this->addFrontSystem(9, new MediumPlasma(2, 5, 3, 270, 90));
		$this->addFrontSystem(10, new NexusCIDS(2, 4, 2, 300, 120));
	    
        $this->addPrimarySystem(12, new Structure(3, 32));
	    
        $this->hitChart = array(
        		0=> array( 
        				10 => "Structure",
        				12 => "1:Medium Plasma Cannon",
        				15 => "1:Close-In Defense System",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		1=> array( //redirect to PRIMARY
        				10 => "Structure",
        				12 => "1:Medium Plasma Cannon",
        				15 => "1:Close-In Defense System",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //redirect to PRIMARY
        				10 => "Structure",
        				12 => "1:Medium Plasma Cannon",
        				15 => "1:Close-In Defense System",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),        		
        ); //end of hit chart
    }
}
?>
