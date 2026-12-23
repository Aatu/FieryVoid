<?php declare(strict_types=1);
class TorataToglatMonitor extends BaseShip{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 800;
		$this->faction = "Torata Regency";
		$this->shipClass = "Toglat System Monitor";
		$this->phpclass = "TorataToglatMonitor";
		$this->imagePath = "img/ships/TorataToglat.png";
		$this->canvasSize = 200;
		$this->shipSizeClass = 3;
		$this->isd = 2242;

		$this->forwardDefense = 18;
		$this->sideDefense = 17;

		$this->turncost = 1.5;
		$this->turndelaycost = 1.5;
		$this->accelcost = 6;
		$this->rollcost = 4;
		$this->pivotcost = 4;
		$this->iniativebonus = -2 *5;

		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 18, 6, 8));
		$this->addPrimarySystem(3, new Engine(5, 20, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(5, 4, 1));
		
		$this->addFrontSystem(5, new LaserAccelerator(4, 7, 6, 300, 60));
		$this->addFrontSystem(6, new LaserAccelerator(4, 7, 6, 240, 120));
		$this->addFrontSystem(7, new LaserAccelerator(4, 7, 6, 300, 60));
		$this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(9, new Thruster(4, 10, 0, 3, 1));
			
		$this->addAftSystem(10, new LaserAccelerator(4, 7, 6, 60, 300));
		$this->addAftSystem(11, new Thruster(4, 16, 0, 4, 2));
		$this->addAftSystem(12, new Thruster(4, 16, 0, 4, 2));

		$this->addLeftSystem(13, new LaserAccelerator(4, 7, 6, 240, 0));
		$this->addLeftSystem(14, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(15, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(18, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(19, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(20, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(21, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(22, new Thruster(4, 15, 0, 6, 3));

		$this->addRightSystem(23, new LaserAccelerator(4, 7, 6, 0, 120));
		$this->addRightSystem(24, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(25, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(26, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(27, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(28, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(29, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(30, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(31, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(32, new Thruster(4, 15, 0, 6, 4));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(33, new Structure(5, 56));
		$this->addAftSystem(34, new Structure(5, 54));
		$this->addLeftSystem(35, new Structure(5, 56));
		$this->addRightSystem(36, new Structure(5, 56));
		$this->addPrimarySystem(38, new Structure(5, 60));

		$this->hitChart = array(
			0=> array(
				12 => "Structure",
				14 => "Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				9 => "Laser Accelerator",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				8 => "Laser Accelerator",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				5 => "Laser Accelerator",
				13 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				5 => "Laser Accelerator",
				13 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);
	}
}



?>
