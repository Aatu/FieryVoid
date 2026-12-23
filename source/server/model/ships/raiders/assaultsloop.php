<?php declare(strict_types=1);
class AssaultSloop extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
		$this->faction = "Raiders";
        $this->phpclass = "AssaultSloop";
        $this->imagePath = "img/ships/Raidersloop.png";
        $this->shipClass = "Assault Sloop";
        $this->canvasSize = 100;
			$this->occurence = "uncommon";
			$this->variantOf = 'Sloop';
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";

		$this->isd = 2245;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 2;
    	$this->iniativebonus = 60;
    	$this->fighters = array("assault shuttles"=>6); //Actually Breachin Pods

   		$this->enhancementOptionsEnabled[] = 'ELT_MRN'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MRN'; //To enable extra Marines enhancement
         
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 4, 5));
        $this->addPrimarySystem(3, new Hangar(3, 6, 2));
    	$this->addPrimarySystem(4, new GrapplingClaw(5, 0, 0, 300, 60, 5, false));
    	$this->addPrimarySystem(5, new GrapplingClaw(5, 0, 0, 300, 60, 5, false));
    	$this->addPrimarySystem(6, new Thruster(3, 10, 0, 3, 3));
    	$this->addPrimarySystem(7, new Thruster(3, 10, 0, 3, 4));
		
        $this->addFrontSystem(8, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(9, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addFrontSystem(13, new StdParticleBeam(2, 4, 1, 300, 120));		

        $this->addAftSystem(14, new Engine(3, 11, 0, 6, 2));
        $this->addAftSystem(15, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addAftSystem(17, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 8, 0, 3, 2));
	
        $this->addPrimarySystem(20, new Structure( 4, 40));
        
        $this->hitChart = array(
        		0=> array(
        				10 => "Thruster",
        				13 => "Grappling Claw",
        				16 => "Scanner",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				6 => "Thruster",
        				10 => "Standard Particle Beam",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				10 => "Standard Particle Beam",
        				9 => "Engine",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }

}



?>
