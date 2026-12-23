<?php declare(strict_types=1);
class BrixadiiCourierRefit extends LCV{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 45;
        $this->faction = "Nexus Support Units";
        $this->phpclass = "BrixadiiCourierRefit";
        $this->imagePath = "img/ships/Nexus/brixadii_police_frigate.png";
			$this->canvasSize = 70; //img has 200px per side
        $this->shipClass = "Brixadii Nor'lix Courier (2111)";
			$this->variantOf = "Brixadii Nor'lix Courier";
			$this->occurence = "common";
		$this->unofficial = true;
			$this->isd = 2111;

        $this->hangarRequired = ''; //Nexus LCVs are more independent than their B5 counterparts
	    $this->notes = 'May deploy independently.';
        
        $this->forwardDefense = 9;
        $this->sideDefense = 11;
        
		$this->agile = true;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14*5;
 
		$this->addAftSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
  
		$this->addPrimarySystem(4, new Reactor(3, 7, 0, 0));
		$this->addPrimarySystem(5, new CnC(99, 1, 0, 0)); //C&C should be unhittable anyway
//        $this->addPrimarySystem(new AntiquatedScanner(4, 9, 2, 3));
    	$sensors = new Scanner(3, 9, 2, 4);
			$sensors->markLCV();
			$this->addPrimarySystem(6, $sensors);
		$this->addPrimarySystem(7, new Engine(3, 10, 0, 6, 3));

		$this->addFrontSystem(8, new ScatterPulsar(2, 4, 2, 0, 360));
		$this->addFrontSystem(9, new CargoBay(1, 9));
	    
        $this->addPrimarySystem(11, new Structure(3, 27));
	    
        $this->hitChart = array(
        		0=> array( 
        				11 => "Structure",
						12 => "1:Scatter Pulsar",
        				15 => "1:Cargo Bay",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		1=> array( //redirect to PRIMARY
        				11 => "Structure",
						12 => "1:Scatter Pulsar",
        				15 => "1:Cargo Bay",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //redirect to PRIMARY
        				11 => "Structure",
						12 => "1:Scatter Pulsar",
        				15 => "1:Cargo Bay",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),        		
        ); //end of hit chart
    }
}
?>
