<?php declare(strict_types=1);
class Merlin1938 extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 300;
        $this->faction = "Drazi Freehold (WotCR)";
        $this->phpclass = "Merlin1938";
        $this->imagePath = "img/ships/merlin.png";
        $this->shipClass = "Merlin Frigate (Early)";
			$this->occurence = 'common'; 
			$this->variantOf = "Merlin Frigate";
	    $this->isd = 1938;
        $this->agile = true;
        $this->canvasSize = 100;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
    	$this->iniativebonus = 70;
        
        $this->addPrimarySystem(0, new Reactor(4, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 4));
        $this->addPrimarySystem(3, new Engine(3, 10, 0, 6, 2));
    	$this->addPrimarySystem(4, new Hangar(3, 1, 1));
    	$this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
    	$this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
		
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 240, 60));
    	$this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 240, 360));
    	$this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 0, 120));
        $this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 300, 120));
		
        $this->addAftSystem(12, new Thruster(4, 12, 0, 6, 2));
		
        $this->addPrimarySystem(14, new Structure( 4, 33));
              
        $this->hitChart = array(
        		0=> array(
        				8=> "Thruster",
        				11=> "Scanner",
        				14=> "Engine",
        				16=> "Hangar",
        				18=> "Reactor",
        				20=> "C&C",
        		),
        		1=> array(
        				5=> "Thruster",
        				7=> "Medium Plasma Cannon",
        				10=> "Standard Particle Beam",
        				17=> "Structure",
        				20=> "Primary",
        		),
        		2=> array(
        				8=> "Thruster",
        				17=> "Structure",
        				20=> "Primary",
        		),
        );
	    
    }
}
?>