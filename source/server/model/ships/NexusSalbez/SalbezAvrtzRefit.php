<?php declare(strict_types=1);
class SalbezAvrtzRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 800;
		$this->faction = "Nexus Sal-bez Coalition";
        $this->phpclass = "SalbezAvrtzRefit";
        $this->imagePath = "img/ships/Nexus/salbez_bevtun3.png";
        $this->shipClass = "Av'rtz Explorer Refit";
//        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 10;

        $this->fighters = array("normal"=>12);
		$this->customFighter = array("Ok-chn"=>12);
        $this->notes = 'Ok-chn capable.';

        $this->Enormous = true;
		$this->isd = 2122;
        
        $this->forwardDefense = 17;
        $this->sideDefense = 19;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 28, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 32, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(4, 25, 7, 10));
        $this->addPrimarySystem(3, new Engine(4, 25, 0, 12, 4));
		$this->addPrimarySystem(4, new Hangar(2, 18, 6));
		
        $this->addFrontSystem(5, new Thruster(3, 20, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(3, 20, 0, 4, 1));
		$this->addFrontSystem(7, new MediumLaser(3, 6, 5, 300, 60));
		$this->addFrontSystem(8, new MediumLaser(3, 6, 5, 300, 60));
		$this->addFrontSystem(9, new NexusImprovedParticleBeam(2, 3, 1, 240, 60));
		$this->addFrontSystem(10, new NexusImprovedParticleBeam(2, 3, 1, 300, 120));
		$this->addFrontSystem(11, new CargoBay(2, 15));
		$this->addFrontSystem(12, new CargoBay(2, 15));

        $this->addAftSystem(13, new Thruster(3, 16, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(3, 16, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(3, 16, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(3, 16, 0, 3, 2));
		$this->addAftSystem(17, new MediumLaser(3, 6, 5, 120, 240));
		$this->addAftSystem(18, new MediumLaser(3, 6, 5, 120, 240));
		$this->addAftSystem(19, new CargoBay(2, 20));
		$this->addAftSystem(20, new JumpEngine(4, 20, 5, 50));

        $this->addLeftSystem(21, new MediumLaser(2, 6, 5, 240, 360));
		$this->addLeftSystem(22, new NexusImprovedParticleBeam(2, 3, 1, 180, 360));
		$this->addLeftSystem(23, new NexusImprovedParticleBeam(2, 3, 1, 180, 360));
		$this->addLeftSystem(24, new NexusImprovedParticleBeam(2, 3, 1, 180, 360));
		$this->addLeftSystem(25, new NexusImprovedParticleBeam(2, 3, 1, 180, 360));
		$this->addLeftSystem(26, new NexusSwarmTorpedo(2, 5, 2, 240, 360));
        $this->addLeftSystem(27, new Thruster(3, 20, 0, 6, 3));

        $this->addRightSystem(28, new MediumLaser(2, 6, 5, 0, 120));
		$this->addRightSystem(29, new NexusImprovedParticleBeam(2, 3, 1, 0, 180));
		$this->addRightSystem(30, new NexusImprovedParticleBeam(2, 3, 1, 0, 180));
		$this->addRightSystem(31, new NexusImprovedParticleBeam(2, 3, 1, 0, 180));
		$this->addRightSystem(32, new NexusImprovedParticleBeam(2, 3, 1, 0, 180));
		$this->addRightSystem(33, new NexusSwarmTorpedo(2, 5, 2, 0, 120));
        $this->addRightSystem(34, new Thruster(3, 20, 0, 6, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(35, new Structure(4, 60));
        $this->addAftSystem(36, new Structure(4, 60));
        $this->addLeftSystem(37, new Structure(4, 80));
        $this->addRightSystem(38, new Structure(4, 80));
        $this->addPrimarySystem(40, new Structure(4, 75));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					12 => "ELINT Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Medium Laser",
					8 => "Improved Particle Beam",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Medium Laser",
					10 => "Cargo Bay",
					12 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Medium Laser",
					9 => "Improved Particle Beam",
					11 => "Swarm Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Medium Laser",
					9 => "Improved Particle Beam",
					11 => "Swarm Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
