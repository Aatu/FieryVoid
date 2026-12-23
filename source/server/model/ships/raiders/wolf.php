<?php declare(strict_types=1);
class Wolf extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 450;
    	$this->faction = "Raiders";
        $this->phpclass = "Wolf";
        $this->imagePath = "img/ships/civilianFreighter.png"; //need to change this
        $this->shipClass = "Wolf Raider";
        $this->canvasSize = 100;
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2200;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
    	$this->iniativebonus = 0;
    	$this->fighters = array("light"=>6, "cargo shuttles"=>2);
    	 
        $this->addPrimarySystem(0, new Reactor(4, 9, 0, 0));
        $this->addPrimarySystem(1, new Engine(4, 12, 0, 8, 3));
        $this->addPrimarySystem(2, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(4, new Hangar(4, 4, 2));
    	$this->addPrimarySystem(5, new Thruster(2, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(2, 10, 0, 4, 4));
        $this->addPrimarySystem(7, new StdParticleBeam(2, 4, 1, 0, 360));
		
        $this->addFrontSystem(8, new Thruster(2, 8, 0, 6, 1));
		$this->addFrontSystem(9, new ParticleCannon(3, 8, 7, 240, 60));
		$this->addFrontSystem(10, new ParticleCannon(3, 8, 7, 300, 120));
		$this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 180, 60));
		$this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 300, 180));
		$this->addFrontSystem(13, new CargoBay(3, 10));
		$this->addFrontSystem(14, new CargoBay(3, 10));
		$this->addFrontSystem(15, new Hangar(3, 2, 2));
		$this->addFrontSystem(16, new Hangar(3, 2, 2));
				
        $this->addAftSystem(17, new Thruster(2, 12, 0, 8, 2));
        $this->addAftSystem(18, new ParticleCannon(3, 8, 7, 120, 300));
        $this->addAftSystem(19, new ParticleCannon(3, 8, 7, 60, 240));
        $this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 120, 360));
        $this->addAftSystem(21, new StdParticleBeam(2, 4, 1, 0, 240));
        $this->addAftSystem(22, new CargoBay(3, 20));
        $this->addAftSystem(23, new CargoBay(3, 20));
        
        $this->addPrimarySystem(25, new Structure( 4, 56));
        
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
        				5 => "Particle Cannon",
        				7 => "Standard Particle Beam",
        				9 => "Cargo Bay",
        				11 => "Hangar",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				3 => "Thruster",
        				5 => "Particle Cannon",
        				7 => "Standard Particle Beam",
        				11 => "Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
        
    }

}



?>
