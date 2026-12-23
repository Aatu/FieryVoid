<?php declare(strict_types=1);
class LiberatorPulse extends LCV{
	/*Deneth Liberator LCV, from Raiders-2*/ 

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 235;
        $this->faction = "Deneth Tribes";
	$this->phpclass = "LiberatorPulse";
	$this->shipClass = "Liberator Pulse Gunboat";

	$this->imagePath = "img/ships/DenethLiberator.png";
	$this->canvasSize = 80;

	$this->agile = true;


	$this->forwardDefense = 10;
	$this->sideDefense = 11;

	//$this->limited = 33;
	//$this->occurence = "rare";
	$this->isd = 2242;
	//$this->unofficial = true;
	$this->variantOf = "Liberator Plasma Gunboat";

	$this->turncost = 0.25;
	$this->turndelaycost = 0.25;
	$this->accelcost = 1;
	$this->rollcost = 1;
	$this->pivotcost = 1;
	$this->iniativebonus = 14 *5;


	$this->addAftSystem(0, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(1, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(2, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(3, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance


	$this->addPrimarySystem(4, new Reactor(4, 9, 0, 0));
	$this->addPrimarySystem(5, new CnC(99, 1, 0, 0)); //C&C should be unhittable anyway
	    $sensors = new Scanner(4, 12, 3, 4);
		$sensors->markLCV();
		$this->addPrimarySystem(6, $sensors);
	$this->addPrimarySystem(7, new Engine(4, 13, 0, 6, 1));

	$this->addFrontSystem(8, new TwinArray(2, 6, 2, 180, 0));
	$this->addFrontSystem(9, new TwinArray(2, 6, 2, 0, 180));
	$this->addFrontSystem(10, new MediumPulse(3, 6, 3, 300, 60));


	$this->addPrimarySystem(12, new Structure( 5, 31));



        $this->hitChart = array(
        		0=> array( 
        				11 => "Structure",
        				13 => "1:Medium Pulse Cannon",
        				16 => "1:Twin Array",
        				18 => "Engine",
        				19 => "Reactor",
        				20 => "Scanner",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				11 => "Structure",
        				13 => "1:Medium Pulse Cannon",
        				16 => "1:Twin Array",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //same as Fwd
        				11 => "Structure",
        				13 => "1:Medium Pulse Cannon",
        				16 => "1:Twin Array",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		
        ); //end of hit chart


    }
}
?>
