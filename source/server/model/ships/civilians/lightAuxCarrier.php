<?php declare(strict_types=1);
class lightAuxCarrier extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 120;
		$this->faction = "Civilians";
        $this->phpclass = "lightAuxCarrier";
        $this->imagePath = "img/ships/civilianFreighter.png";
        $this->shipClass = "Light Auxiliary Carrier";
			$this->variantOf = "Commercial Freighter";	    
			$this->occurence = "common";
        $this->canvasSize = 100;
		$this->isd = 2160;	

        $this->fighters = array("normal"=>8, "cargo shuttles"=>4);
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
		$this->iniativebonus = -20;
		
		$cA = new CargoBay(2, 19);
		$cB = new CargoBay(2, 19);
		$cC = new CargoBay(2, 19);
		$cD = new CargoBay(2, 19);
		$cE = new CargoBay(2, 19);
		$cF = new CargoBay(2, 19);
		$cG = new CargoBay(2, 19);
		$cH = new CargoBay(2, 19);
		
		$cA->displayName = "Cargo Bay A";
		$cB->displayName = "Cargo Bay B";
		$cC->displayName = "Cargo Bay C";
		$cD->displayName = "Cargo Bay D";
		$cE->displayName = "Cargo Bay E";
		$cF->displayName = "Cargo Bay F";
		$cG->displayName = "Cargo Bay G";
		$cH->displayName = "Cargo Bay H";
         
        $this->addPrimarySystem(0, new Reactor(3, 3, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 2, 2));
        $this->addPrimarySystem(3, new Engine(3, 6, 0, 4, 3));
		$this->addPrimarySystem(4, new Hangar(3, 12)); //Technically the Hangar capacity is in the CargoBays, but we can't do that yet
		$this->addPrimarySystem(5, new StdParticleBeam(2, 4, 2, 0, 360));
		$this->addPrimarySystem(6, new Thruster(2, 10, 0, 2, 3));
		$this->addPrimarySystem(7, new Thruster(2, 10, 0, 2, 4));
		
        $this->addFrontSystem(8, new Thruster(2, 8, 0, 4, 1));
        $this->addFrontSystem(9, $cA);
        $this->addFrontSystem(10, $cB);
        $this->addFrontSystem(11, $cC);
        $this->addFrontSystem(12, $cD);
		
        $this->addAftSystem(13, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(14, $cE);
        $this->addAftSystem(15, $cF);
        $this->addAftSystem(16, $cG);
        $this->addAftSystem(17, $cH);
       
        $this->addPrimarySystem(19, new Structure( 3, 56));
        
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
        				3 => "Thruster",
        				5 => "Cargo Bay A",
        				7 => "Cargo Bay B",
        				9 => "Cargo Bay C",
        				11 => "Cargo Bay D",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				3 => "Thruster",
        				5 => "Cargo Bay E",
        				7 => "Cargo Bay F",
        				9 => "Cargo Bay G",
        				11 => "Cargo Bay H",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
