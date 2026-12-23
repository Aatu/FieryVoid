<?php declare(strict_types=1);
class Felucca extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 225;
		$this->faction = "Raiders";
        $this->phpclass = "Felucca";
        $this->imagePath = "img/ships/fastFreighter.png"; 
        $this->shipClass = "Felucca";
        $this->canvasSize = 100;
		$this->fighters = array("cargo shuttles"=>2); 		
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2195;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
    	$this->iniativebonus = 40;
         
        $this->addPrimarySystem(0, new Reactor(4, 7, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 5, 0, 0));
        $this->addPrimarySystem(2, new Engine(4, 20, 0, 15, 3));
        $this->addPrimarySystem(3, new Scanner(4, 12, 3, 5));
        $this->addPrimarySystem(4, new Hangar(3, 2, 1));
    	$this->addPrimarySystem(5, new Thruster(4, 15, 0, 7, 3));
    	$this->addPrimarySystem(6, new Thruster(4, 15, 0, 7, 4));
    	$this->addPrimarySystem(7, new StdParticleBeam(2, 4, 1, 0, 360));
		
		$temp1 = new CargoBay(3, 20);
			$temp1->displayName = "Cargo Bay A";
		$temp2 = new CargoBay(3, 20);
			$temp2->displayName = "Cargo Bay B";
		$temp3 = new CargoBay(3, 20);
			$temp3->displayName = "Cargo Bay C";
		$temp4 = new CargoBay(3, 20);
			$temp4->displayName = "Cargo Bay D";
		   	
    	$this->addFrontSystem(8, new Thruster(4, 8, 0, 5, 1));
		$this->addFrontSystem(9, new Thruster(4, 8, 0, 5, 1));
		$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addFrontSystem(12, $temp1);
		$this->addFrontSystem(13, $temp2);
		
		$this->addAftSystem(14, new Thruster(4, 12, 0, 5, 2));
		$this->addAftSystem(15, new Thruster(4, 12, 0, 5, 2));
		$this->addAftSystem(16, new Thruster(4, 12, 0, 5, 2));
		$this->addAftSystem(17, $temp3);
		$this->addAftSystem(18, $temp4);
		
        $this->addPrimarySystem(20, new Structure( 3, 56));
        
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
        				7 => "Standard Particle Beam",
        				9 => "Cargo Bay A",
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
