<?php declare(strict_types=1);
class torataFatharPC extends BaseShip{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 525;
		$this->faction = "Torata Regency";
		$this->phpclass = "torataFatharPC";
		$this->imagePath = "img/ships/TorataGolthar.png";
		$this->shipClass = "Fathar Plasma Cruiser";
		$this->canvasSize = 200;
		$this->shipSizeClass = 3;
		$this->isd = 2227;
		$this->unofficial = true;
		$this->occurence = "common";
        $this->variantOf = 'Golthar Fast Cruiser';

		$this->forwardDefense = 17;
		$this->sideDefense = 15;

		$this->turncost = 1;
		$this->turndelaycost = 0.66;
		$this->accelcost = 2;
		$this->rollcost = 3;
		$this->pivotcost = 3;
		$this->iniativebonus = 0;

		$this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 18, 6, 7));
		$this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
		$this->addPrimarySystem(4, new JumpEngine(5, 16, 4, 27));
		$this->addPrimarySystem(5, new Hangar(5, 2, 1));
		
		$this->addFrontSystem(6, new PlasmaAccelerator(4, 10, 5, 300, 60));
		$this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
		$this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));
		$this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));
		
		$this->addAftSystem(10, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(11, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(12, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(13, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(14, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(15, new Thruster(4, 10, 0, 3, 2));

		$this->addLeftSystem(16, new PlasmaAccelerator(4, 10, 5, 270, 60));
		$this->addLeftSystem(17, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addLeftSystem(18, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addLeftSystem(19, new Thruster(3, 15, 0, 6, 3));

		$this->addRightSystem(20, new PlasmaAccelerator(4, 10, 5, 300, 90));
		$this->addRightSystem(21, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addRightSystem(22, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addRightSystem(23, new Thruster(3, 15, 0, 6, 4));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(24, new Structure(4, 48));
		$this->addAftSystem(25, new Structure(4, 48));
		$this->addLeftSystem(26, new Structure(5, 48));
		$this->addRightSystem(27, new Structure(5, 48));
		$this->addPrimarySystem(29, new Structure(5, 50));

		$this->hitChart = array(
			0=> array(
				10 => "Structure",
				12 => "Jump Engine",
				14 => "Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "Plasma Accelerator",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				8 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				6 => "Plasma Accelerator",
				8 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				6 => "Plasma Accelerator",
				8 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);
	}
}



?>