<?php declare(strict_types=1);
class SalbezShvrez extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 345;
        $this->faction = "Nexus Sal-bez Coalition";
        $this->phpclass = "SalbezShvrez";
        $this->imagePath = "img/ships/Nexus/salbez_shvrez3.png";
        $this->shipClass = "Shv'rez Frigate";
		$this->unofficial = true;
        $this->canvasSize = 90;

	    $this->isd = 2125;

        $this->fighters = array("Breaching Pods"=>1);
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 10, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 8, 3));
        $this->addPrimarySystem(4, new Thruster(3, 13, 0, 5, 3));
        $this->addPrimarySystem(5, new Thruster(3, 13, 0, 5, 4));        
        $this->addPrimarySystem(6, new Hangar(2, 2, 1));
        
		$this->addFrontSystem(7, new MediumLaser(3, 6, 5, 240, 360));
		$this->addFrontSystem(8, new LightLaser(2, 4, 3, 270, 90));
		$this->addFrontSystem(9, new NexusImprovedParticleBeam(2, 3, 1, 240, 120));
		$this->addFrontSystem(10, new NexusImprovedParticleBeam(2, 3, 1, 240, 120));
		$this->addFrontSystem(11, new MediumLaser(3, 6, 5, 0, 120));
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(13, new Thruster(3, 8, 0, 3, 1));
	    
		$this->addAftSystem(14, new NexusImprovedParticleBeam(2, 3, 1, 60, 300));
		$this->addAftSystem(15, new NexusImprovedParticleBeam(2, 3, 1, 60, 300));
		$this->addAftSystem(16, new LightLaser(2, 4, 3, 90, 270));
        $this->addAftSystem(17, new Thruster(3, 13, 0, 4, 2));    
        $this->addAftSystem(18, new Thruster(3, 13, 0, 4, 2));    
       
        $this->addPrimarySystem(20, new Structure(5, 45));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Scanner",
			14 => "Engine",
			16 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			7 => "Medium Laser",
			9 => "Light Laser",
			11 => "Improved Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			9 => "Light Laser",
			11 => "Improved Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
