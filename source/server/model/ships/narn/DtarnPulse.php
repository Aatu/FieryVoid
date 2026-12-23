<?php declare(strict_types=1);
class DtarnPulse extends LCV{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 225;
    $this->faction = "Narn Regime";
	$this->phpclass = "DtarnPulse";
	$this->shipClass = "D'Tarn Light Gunboat (Pulse)";
			$this->occurence = "common";
			$this->variantOf = "D'Tarn Light Gunboat (Plasma)";
	$this->imagePath = "img/ships/trakk.png";
	$this->canvasSize = 90;
	$this->agile = true;

	$this->forwardDefense = 9;
	$this->sideDefense = 11;
	$this->isd = 2241;

	$this->turncost = 0.33;
	$this->turndelaycost = 0.33;
	$this->accelcost = 2;
	$this->rollcost = 1;
	$this->pivotcost = 2;
	$this->iniativebonus = 14 *5;
  
	$this->addFrontSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
  
	$this->addPrimarySystem(4, new Reactor(3, 10, 0, 0));
	$this->addPrimarySystem(5, new CnC(99, 99, 0, 0)); //C&C should be unhittable anyway
	    	$sensors = new Scanner(3, 12, 3, 5);
		$sensors->markLCV();
		$this->addPrimarySystem(6, $sensors);
	$this->addPrimarySystem(7, new Engine(3, 9, 0, 8, 2));
	$this->addFrontSystem(8, new LightPulse(2, 4, 2, 240, 60));
	$this->addFrontSystem(9, new MediumPulse(3, 6, 3, 300, 60));
	$this->addFrontSystem(10, new LightPulse(2, 4, 2, 300, 120));
	$this->addPrimarySystem(12, new Structure(3, 36));
  
        $this->hitChart = array(
        		0=> array( //should never happen (...but actually sometimes does!)
        				10 => "Structure",
        				12 => "1:Medium Pulse Cannon",
        				15 => "1:Light Pulse Cannon",
        				17 => "Engine",
        				19 => "Reactor",
        				20 => "Scanner",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				10 => "Structure",
        				12 => "1:Medium Pulse Cannon",
        				15 => "1:Light Pulse Cannon",
        				17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //same as Fwd
        				10 => "Structure",
        				12 => "1:Medium Pulse Cannon",
        				15 => "1:Light Pulse Cannon",
        				17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
				),
        		
        ); //end of hit chart
    }
}
?>
