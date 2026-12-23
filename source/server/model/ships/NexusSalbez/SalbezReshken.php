<?php declare(strict_types=1);
class SalbezReshken extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600;
	$this->faction = "Nexus Sal-bez Coalition";
        $this->phpclass = "SalbezReshken";
        $this->imagePath = "img/ships/Nexus/salbez_reshken3.png";
        $this->shipClass = "Resh-ken Command Cruiser";
			$this->variantOf = "Jer't'kat Heavy Cruiser";
			$this->occurence = "rare";
        $this->shipSizeClass = 3;
		$this->canvasSize = 165; //img has 200px per side
		$this->unofficial = true;
//        $this->limited = 33;

        $this->fighters = array("normal"=>6);
		$this->customFighter = array("Ok-chn"=>6);
        $this->notes = 'Ok-chn capable.';

		$this->isd = 2120;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 30, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 5, 7));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(2, 8, 6));
		
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(7, new MediumLaser(3, 6, 5, 300, 360));
		$this->addFrontSystem(8, new MediumLaser(3, 6, 5, 0, 60));
        $this->addFrontSystem(9, new NexusSwarmTorpedo(3, 5, 2, 300, 60));
		$this->addFrontSystem(10, new NexusImprovedParticleBeam(2, 3, 3, 270, 90));
		$this->addFrontSystem(11, new NexusImprovedParticleBeam(2, 3, 3, 270, 90));

        $this->addAftSystem(12, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 10, 0, 2, 2));
		$this->addAftSystem(16, new LightLaser(3, 4, 3, 90, 270));
		$this->addAftSystem(17, new LightLaser(3, 4, 3, 90, 270));
		$this->addAftSystem(18, new JumpEngine(4, 15, 4, 36));

        $this->addLeftSystem(19, new MediumLaser(3, 6, 5, 240, 360));
        $this->addLeftSystem(20, new NexusSwarmTorpedo(3, 5, 2, 240, 360));
		$this->addLeftSystem(21, new NexusImprovedParticleBeam(2, 3, 1, 240, 60));
		$this->addLeftSystem(22, new NexusImprovedParticleBeam(2, 3, 1, 240, 60));
		$this->addLeftSystem(23, new NexusImprovedParticleBeam(2, 3, 1, 120, 300));
        $this->addLeftSystem(24, new Thruster(3, 15, 0, 4, 3));

        $this->addRightSystem(25, new MediumLaser(3, 6, 5, 0, 120));
        $this->addRightSystem(26, new NexusSwarmTorpedo(3, 5, 2, 0, 120));
		$this->addRightSystem(27, new NexusImprovedParticleBeam(2, 3, 1, 300, 120));
		$this->addRightSystem(28, new NexusImprovedParticleBeam(2, 3, 1, 300, 120));
		$this->addRightSystem(29, new NexusImprovedParticleBeam(2, 3, 1, 60, 240));
        $this->addRightSystem(30, new Thruster(3, 15, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure(4, 40));
        $this->addAftSystem(32, new Structure(4, 40));
        $this->addLeftSystem(33, new Structure(4, 40));
        $this->addRightSystem(34, new Structure(4, 40));
        $this->addPrimarySystem(36, new Structure(5, 40));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					12 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Medium Laser",
					9 => "Swarm Torpedo",
					11 => "Improved Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Light Laser",
					11 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Medium Laser",
					9 => "Swarm Torpedo",
					11 => "Improved Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Medium Laser",
					9 => "Swarm Torpedo",
					11 => "Improved Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
