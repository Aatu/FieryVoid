<?php declare(strict_types=1);
class Sweepmerlin extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 350;
        $this->faction = "Drazi Freehold (WotCR)";
        $this->phpclass = "Sweepmerlin";
        $this->imagePath = "img/ships/merlin.png";
        $this->shipClass = "Sweepmerlin Minesweeper";
	    $this->isd = 2119;
        $this->agile = true;
        $this->canvasSize = 100;
        $this->occurence = "common"; 
	    $this->variantOf = "Merlin Frigate";
	    $this->unofficial = true; 
 		$this->unofficial = 'S'; //design released after AoG demise	     	            
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
    	$this->iniativebonus = 70;
        $this->minesweeperbonus = 3;    	
        
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 10, 0, 6, 2));
    	$this->addPrimarySystem(4, new Hangar(4, 1, 1));
    	$this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
    	$this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
		
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 240, 0));
    	$this->addFrontSystem(9, new ParticleBlaster(3, 8, 5, 300, 0));
    	$this->addFrontSystem(10, new ParticleBlaster(3, 8, 5, 0, 60));
        $this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 0, 120));
		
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
        				7=> "Standard Particle Beam",
        				10=> "Particle Blaster",
        				17=> "Structure",
        				20=> "Primary",
        		),
        		2=> array(
        				6=> "Thruster",
        				17=> "Structure",
        				20=> "Primary",
        		),
        );
	    
    }
}
?>
