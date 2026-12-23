<?php declare(strict_types=1);
class SalbezDrevnanRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 260;
        $this->faction = "Nexus Sal-bez Coalition";
        $this->phpclass = "SalbezDrevnanRefit";
        $this->imagePath = "img/ships/Nexus/salbez_drevnan3.png";
        $this->shipClass = "Drev-nan Auxiliary Escort (2120)";
		$this->unofficial = true;
        $this->canvasSize = 90;
	    $this->isd = 2120;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 999; //cannot roll (2026-12-20: the lines were commented out, which let it roll and pivot for free)
        $this->pivotcost = 999; //cannot pivot
        $this->iniativebonus = 65;
         
        $this->addPrimarySystem(0, new Reactor(4, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 6, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 9, 4));
		$this->addPrimarySystem(4, new LightLaser(0, 4, 3, 0, 360));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(2, 8, 0, 5, 4));        
        $this->addPrimarySystem(7, new Hangar(0, 4, 4));
        
		$this->addFrontSystem(8, new NexusImprovedParticleBeam(2, 3, 1, 180, 60));
		$this->addFrontSystem(9, new NexusImprovedParticleBeam(2, 3, 1, 240, 120));
		$this->addFrontSystem(10, new NexusImprovedParticleBeam(2, 3, 1, 300, 180));
        $this->addFrontSystem(11, new Thruster(2, 6, 0, 4, 1));
	    
		$this->addAftSystem(12, new NexusImprovedParticleBeam(2, 3, 1, 180, 60));
		$this->addAftSystem(13, new NexusImprovedParticleBeam(2, 3, 1, 90, 270));
		$this->addAftSystem(14, new NexusImprovedParticleBeam(2, 3, 1, 300, 180));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 4, 2));    
        $this->addAftSystem(16, new Thruster(2, 6, 0, 4, 2));    
       
        $this->addPrimarySystem(18, new Structure(3, 36));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			7 => "Thruster",
			9 => "Light Laser",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			9 => "Improved Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			9 => "Improved Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
