<?php declare(strict_types=1);
class baradaGomtuCruiser extends BaseShip{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 725;
		$this->faction = "Barada Imperium";
		$this->shipClass = "Gomtu Cruiser";
		$this->phpclass = "baradaGomtuCruiser";
		$this->imagePath = "img/ships/baradaGomtuCruiser.png";
		$this->canvasSize = 220;
		$this->shipSizeClass = 3;
		$this->fighters = array("normal"=>24);
		$this->isd = 2247;
		$this->unofficial = true;


		$this->forwardDefense = 14;
		$this->sideDefense = 16;

		$this->turncost = 1.0;
		$this->turndelaycost = 1.0;
		$this->accelcost = 3;
		$this->rollcost = 3;
		$this->pivotcost = 3;
		$this->iniativebonus = 0 *5;

		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 20, 4, 5));
		$this->addPrimarySystem(3, new Engine(5, 16, 0, 6, 4));
		$this->addPrimarySystem(4, new Hangar(5, 26, 12));
		
        $this->addFrontSystem(5, new HeavyParticleBeam(3, 6, 2, 270, 90));
        $this->addFrontSystem(6, new HeavyParticleBeam(3, 6, 2, 270, 90));
        $this->addFrontSystem(7, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 270, 90));
		$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 270, 90));
		$this->addFrontSystem(11, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(12, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(13, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(14, new Thruster(4, 6, 0, 2, 1));
			
		$this->addAftSystem(15, new StdParticleBeam(2, 4, 1, 90, 270));
        $this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 90, 270));
		$this->addAftSystem(17, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(18, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(19, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(20, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(21, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(22, new Thruster(4, 6, 0, 2, 2));

		$this->addLeftSystem(23, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addLeftSystem(24, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addLeftSystem(25, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(26, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(27, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(28, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addLeftSystem(29, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addLeftSystem(30, new Thruster(4, 6, 0, 2, 3));
		$this->addLeftSystem(31, new Thruster(4, 6, 0, 2, 3));
		$this->addLeftSystem(32, new Thruster(4, 6, 0, 2, 3));


		$this->addRightSystem(33, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addRightSystem(34, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addRightSystem(35, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(36, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(37, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(38, new LightParticleBeamShip(2, 2, 1, 60, 240));
		$this->addRightSystem(39, new LightParticleBeamShip(2, 2, 1, 60, 240));
		$this->addRightSystem(40, new Thruster(4, 6, 0, 2, 4));
		$this->addRightSystem(41, new Thruster(4, 6, 0, 2, 4));
		$this->addRightSystem(42, new Thruster(4, 6, 0, 2, 4));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(43, new Structure(5, 56));
		$this->addAftSystem(44, new Structure(5, 52));
		$this->addLeftSystem(45, new Structure(5, 50));
		$this->addRightSystem(46, new Structure(5, 50));
		$this->addPrimarySystem(48, new Structure(5, 55));

		$this->hitChart = array(
			0=> array(
				11 => "Structure",
				13 => "Scanner",
				15 => "Engine",
				18 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				7 => "Heavy Particle Beam",
				10 => "Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				8 => "Thruster",
				10 => "Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				5 => "Thruster",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				5 => "Thruster",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);
	}
}



?>
