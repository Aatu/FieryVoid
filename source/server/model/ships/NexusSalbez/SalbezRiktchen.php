<?php declare(strict_types=1);
class SalbezRiktchen extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 570;
	$this->faction = "Nexus Sal-bez Coalition";
        $this->phpclass = "SalbezRiktchen";
        $this->imagePath = "img/ships/Nexus/salbez_riktchen3.png";
        $this->shipClass = "Rik't'chen Carrier";
			$this->variantOf = "Jer't'kat Heavy Cruiser";
			$this->occurence = "uncommon";
        $this->shipSizeClass = 3;
		$this->canvasSize = 140; //img has 200px per side
		$this->unofficial = true;

        $this->fighters = array("heavy"=>12);
		$this->customFighter = array("Ok-chn"=>12);
        $this->notes = 'Ok-chn capable.';

		$this->isd = 2128;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(2, 8, 6));
		
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(7, new NexusImprovedParticleBeam(2, 3, 1, 270, 90));
		$this->addFrontSystem(8, new Hangar(3, 6, 6));
		$this->addFrontSystem(9, new NexusImprovedParticleBeam(2, 3, 1, 270, 90));

        $this->addAftSystem(10, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(11, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(12, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 10, 0, 2, 2));
		$this->addAftSystem(14, new LightLaser(3, 4, 3, 90, 270));
		$this->addAftSystem(15, new LightLaser(3, 4, 3, 90, 270));

        $this->addLeftSystem(16, new MediumLaser(3, 6, 5, 240, 360));
        $this->addLeftSystem(17, new NexusSwarmTorpedo(3, 5, 2, 240, 360));
		$this->addLeftSystem(18, new NexusImprovedParticleBeam(2, 3, 1, 240, 60));
		$this->addLeftSystem(19, new NexusImprovedParticleBeam(2, 3, 1, 240, 60));
		$this->addLeftSystem(20, new NexusImprovedParticleBeam(2, 3, 1, 120, 300));
        $this->addLeftSystem(21, new Thruster(3, 15, 0, 4, 3));

        $this->addRightSystem(22, new MediumLaser(3, 6, 5, 0, 120));
        $this->addRightSystem(23, new NexusSwarmTorpedo(3, 5, 2, 0, 120));
		$this->addRightSystem(24, new NexusImprovedParticleBeam(2, 3, 1, 300, 120));
		$this->addRightSystem(25, new NexusImprovedParticleBeam(2, 3, 1, 300, 120));
		$this->addRightSystem(26, new NexusImprovedParticleBeam(2, 3, 1, 60, 240));
        $this->addRightSystem(27, new Thruster(3, 15, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure(4, 40));
        $this->addAftSystem(29, new Structure(4, 40));
        $this->addLeftSystem(30, new Structure(4, 40));
        $this->addRightSystem(31, new Structure(4, 40));
        $this->addPrimarySystem(33, new Structure(5, 40));
		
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
					6 => "Thruster",
					9 => "Hangar",
					11 => "Improved Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					7 => "Thruster",
					10 => "Light Laser",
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
