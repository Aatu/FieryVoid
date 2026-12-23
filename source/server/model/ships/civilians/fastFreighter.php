<?php declare(strict_types=1);
class FastFreighter extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 150;
		$this->faction = "Civilians";
        $this->phpclass = "FastFreighter";
        $this->imagePath = "img/ships/fastFreighter.png";
        $this->shipClass = "Civilian Fast Freighter";
        $this->canvasSize = 100;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->isd = 2188;
		$this->fighters = array("cargo shuttles"=>2); 		
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
		$this->iniativebonus = -15;
		
		$cA = new CargoBay(2, 20);
		$cB = new CargoBay(2, 20);
		$cC = new CargoBay(2, 20);
		$cD = new CargoBay(2, 20);
		
		$cA->displayName = "Cargo Bay A";
		$cB->displayName = "Cargo Bay B";
		$cC->displayName = "Cargo Bay C";
		$cD->displayName = "Cargo Bay D";		
		
        $this->addPrimarySystem(0, new Reactor(3, 3, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 2, 2));
        $this->addPrimarySystem(3, new Engine(3, 18, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(3, 2, 1));
		$this->addPrimarySystem(5, new StdParticleBeam(2, 4, 1, 0, 360));
		$this->addPrimarySystem(6, new Thruster(2, 13, 0, 4, 3));
		$this->addPrimarySystem(7, new Thruster(2, 13, 0, 4, 4));
		
        $this->addFrontSystem(8, new Thruster(2, 8, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(2, 8, 0, 4, 1));
        $this->addFrontSystem(10, $cA);
        $this->addFrontSystem(11, $cB);
        
        $this->addAftSystem(12, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(15, $cC);
        $this->addAftSystem(16, $cD);
       
        $this->addPrimarySystem(18, new Structure( 3, 56));
        
        $this->hitChart = array(
        		0=> array(
        				7 => "Thruster",
        				9 => "Standard Particle Beam",
        				12 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				8 => "Cargo Bay A",
        				11 => "Cargo Bay B",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				5 => "Thruster",
        				8 => "Cargo Bay C",
        				11 => "Cargo Bay D",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
