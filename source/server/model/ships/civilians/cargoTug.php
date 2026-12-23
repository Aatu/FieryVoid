<?php declare(strict_types=1);
class CargoTug extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 100;
		$this->faction = "Civilians";
        $this->phpclass = "CargoTug";
        $this->imagePath = "img/ships/civilianTug.png"; 
        $this->shipClass = "Cargo Tug";
        $this->canvasSize = 100;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->isd = 2195;
		$this->fighters = array("cargo shuttles"=>1);		
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
		$this->iniativebonus = -20;
		     
        $this->addPrimarySystem(0, new Reactor(2, 3, 0, 0));
        $this->addPrimarySystem(1, new Scanner(2, 6, 1, 1));
        $this->addPrimarySystem(2, new Engine(2, 18, 0, 12, 3));
		$this->addPrimarySystem(3, new Hangar(2, 1, 1));
		$this->addPrimarySystem(4, new Thruster(2, 15, 0, 6, 3));
		$this->addPrimarySystem(5, new Thruster(2, 15, 0, 6, 4));
		
        $this->addFrontSystem(6, new Thruster(2, 10, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(2, 10, 0, 4, 1));
		$this->addFrontSystem(8, new CnC(3, 5, 0, 0));
		$this->addFrontSystem(9, new StdParticleBeam(1, 4, 1, 0, 360));
		$this->addFrontSystem(10, new CargoBay(2, 20));
		
        $this->addAftSystem(11, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(14, new CargoBay(2, 20));
        $this->addAftSystem(15, new CargoBay(2, 20));
        $this->addAftSystem(16, new CargoBay(2, 20));
        $this->addAftSystem(17, new CargoBay(2, 20));
        
        $this->addPrimarySystem(19, new Structure( 3, 40));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Thruster",
        				11 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				20 => "Reactor",
        		),
        		1=> array(
        				5 => "Thruster",
        				8 => "Standard Particle Beam",
        				9 => "C&C",
        				11 => "Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				8 => "Thruster",
        				12 => "Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
