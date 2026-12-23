<?php declare(strict_types=1);
class CentauriLightTransportArmed extends LCV{
	/*approximated as MCV, no EW restrictions*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 70;
    $this->faction = "Civilians";
	$this->phpclass = "CentauriLightTransportArmed";
	$this->shipClass = "Centauri Armed Light Transport";
        $this->variantOf = "Centauri Light Transport";
        $this->occurence = "common";
	$this->imagePath = "img/ships/CentauriLightTransport.png";
	$this->canvasSize = 100;
	$this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup

	$this->notes = 'Atmospheric Capable.';
	$this->forwardDefense = 11;
	$this->sideDefense = 11;
	$this->isd = 2125;
	
	$this->turncost = 0.33;
	$this->turndelaycost = 0.33;
	$this->accelcost = 2;
	$this->rollcost = 1;
	$this->pivotcost = 1;
	$this->iniativebonus = 0;
	
	$this->addFrontSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
	
	$this->addPrimarySystem(4, new Reactor(2, 3, 0, 0));
	$this->addPrimarySystem(5, new CnC(99, 99, 0, 0)); //C&C should be unhittable anyway
	$this->addPrimarySystem(6, new Scanner(2, 4, 2, 2));
	$this->addPrimarySystem(7, new Engine(4, 6, 0, 4, 1));
	$this->addPrimarySystem(8, new CargoBay(2, 20));
	$this->addFrontSystem(9, new TwinArray(3, 6, 2, 240, 120));
	$this->addPrimarySystem(11, new Structure(2, 12));
        $this->hitChart = array(
        		0=> array( //should never happen
        				20 => "Structure",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				7 => "Structure",
        				9 => "1:Twin Array",
        				15 => "0:Cargo Bay",
        				17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //same as Fwd
        				7 => "Structure",
        				9 => "1:Twin Array",
        				15 => "0:Cargo Bay",
        				17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		
        ); //end of hit chart
    }
}
?>
