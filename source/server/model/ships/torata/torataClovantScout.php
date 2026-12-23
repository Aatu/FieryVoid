<?php declare(strict_types=1);
class TorataClovantScout extends BaseShip{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 650;
		$this->faction = "Torata Regency";
		$this->phpclass = "TorataClovantScout";
		$this->imagePath = "img/ships/TorataClovant.png";
		$this->canvasSize = 200;
		$this->shipClass = "Clovant Medium Scout";
		$this->limited = 33; //Limited Deployment
		
		$this->shipSizeClass = 3;
		$this->fighters = array("heavy"=>6);
		$this->isd = 2224;
		
		
		$this->notes = "Rare after 2256 (converted to Alovar).";

		$this->forwardDefense = 15;
		$this->sideDefense = 16;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 3;
		$this->rollcost = 3;
		$this->pivotcost = 3;
		$this->iniativebonus = 0;

		$this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
		$this->addPrimarySystem(2, new ElintScanner(5, 24, 6, 10));
		$this->addPrimarySystem(3, new Engine(5, 20, 0, 9, 3));
		$this->addPrimarySystem(4, new JumpEngine(5, 16, 4, 27));
		$this->addPrimarySystem(5, new Hangar(5, 8));
		
		$this->addFrontSystem(6, new ParticleAccelerator(4, 0, 0, 300, 60));
		$this->addFrontSystem(7, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addFrontSystem(11, new Thruster(4, 8, 0, 3, 1));
		$this->addFrontSystem(12, new Thruster(4, 8, 0, 3, 1));
		
		$this->addAftSystem(13, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(15, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(16, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(17, new Thruster(4, 10, 0, 3, 2));

		$this->addLeftSystem(18, new Thruster(4, 15, 0, 5, 3));

		$this->addRightSystem(19, new Thruster(4, 15, 0, 5, 4));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(20, new Structure(4, 48));
		$this->addAftSystem(21, new Structure(4, 44));
		$this->addLeftSystem(22, new Structure(5, 44));
		$this->addRightSystem(23, new Structure(5, 44));
		$this->addPrimarySystem(25, new Structure(5, 44));

		$this->hitChart = array(
			0=> array(
				10 => "Structure",
				12 => "Jump Engine",
				14 => "ELINT Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				7 => "Particle Accelerator",
				12 => "Light Particle Beam",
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
				6 => "Thruster",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				6 => "Thruster",
				18 => "Structure",
				20 => "Primary",
			),
		);
	}
}



?>