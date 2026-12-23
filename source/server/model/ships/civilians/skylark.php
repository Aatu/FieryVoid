<?php declare(strict_types=1);
class Skylark extends LCV{
	/*approximated as MCV, no EW restrictions*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 80;
    $this->faction = "Civilians";
	$this->phpclass = "skylark";
	$this->shipClass = "Skylark Transport";
	$this->imagePath = "img/ships/Skylark.png"; //sure why not :-) No no more Llort !
	$this->canvasSize = 100;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup

	$this->agile = true;
	$this->forwardDefense = 10;
	$this->sideDefense = 11;
	$this->isd = 2221;
	$this->turncost = 0.33;
	$this->turndelaycost = 0.33;
	$this->accelcost = 1;
	$this->rollcost = 1;
	$this->pivotcost = 1;
	$this->iniativebonus = 2 *5;
	
	$this->addFrontSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
	
	$this->addPrimarySystem(4, new Reactor(3, 3, 0, 0));
	$this->addPrimarySystem(5, new CnC(99, 99, 0, 0)); //C&C should be unhittable anyway
	$this->addPrimarySystem(6, new Scanner(3, 8, 2, 2));
	$this->addPrimarySystem(7, new Engine(3, 9, 0, 4, 1));
	$this->addPrimarySystem(8, new CargoBay(2, 6));
	$this->addPrimarySystem(9, new LightParticleBeamShip(1, 2, 1, 240, 120));
	$this->addPrimarySystem(11, new Structure(3, 30));
        $this->hitChart = array(
        		0=> array( //should never happen
        				20 => "Structure",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				10 => "Structure",
        				12 => "0:Light Particle Beam",
        				14 => "0:Cargo Bay",
        				17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //same as Fwd
        				10 => "Structure",
        				12 => "0:Light Particle Beam",
        				14 => "0:Cargo Bay",
        				17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		
        ); //end of hit chart
    }
}
?>
