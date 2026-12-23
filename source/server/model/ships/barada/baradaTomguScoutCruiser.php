<?php declare(strict_types=1);
class baradaTomguScoutCruiser extends BaseShip{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 780;
		$this->faction = "Barada Imperium";
		$this->shipClass = "Tomgu Scout Cruiser";
		$this->phpclass = "baradaTomguScoutCruiser";
		$this->imagePath = "img/ships/baradaGomtuCruiser.png";
		$this->canvasSize = 220;
		$this->shipSizeClass = 3;
		$this->fighters = array("normal"=>12);
		$this->isd = 2236;
		$this->unofficial = true;
		$this->occurence = "uncommon";
        $this->variantOf = 'Gomtu Cruiser';


		$this->forwardDefense = 14;
		$this->sideDefense = 16;

		$this->turncost = 1.0;
		$this->turndelaycost = 1.0;
		$this->accelcost = 3;
		$this->rollcost = 3;
		$this->pivotcost = 3;
		$this->iniativebonus = 0 *5;

		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 15, 0, 0));
		$this->addPrimarySystem(2, new ElintScanner(6, 24, 4, 5));
		$this->addPrimarySystem(3, new Engine(5, 16, 0, 9, 4));
		$this->addPrimarySystem(4, new Hangar(5, 14, 6));
		$this->addPrimarySystem(5, new JumpEngine(5, 10, 2, 40)); 

		
		
		$this->addFrontSystem(6, new ElintScanner(4, 12, 3, 4));
        $this->addFrontSystem(7, new StdParticleBeam(3, 6, 2, 270, 90));
        $this->addFrontSystem(8, new StdParticleBeam(3, 6, 2, 270, 90));
        $this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 270, 90));
		$this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 270, 90));
		$this->addFrontSystem(13, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(14, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(15, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(16, new Thruster(4, 6, 0, 2, 1));
			
		$this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 90, 270));
        $this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 90, 270));
		$this->addAftSystem(19, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(20, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(21, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(22, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(23, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(24, new Thruster(4, 6, 0, 2, 2));

		$this->addLeftSystem(25, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addLeftSystem(26, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addLeftSystem(27, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(28, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(29, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(30, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addLeftSystem(31, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addLeftSystem(32, new Thruster(4, 6, 0, 2, 3));
		$this->addLeftSystem(33, new Thruster(4, 6, 0, 2, 3));
		$this->addLeftSystem(34, new Thruster(4, 6, 0, 2, 3));


		$this->addRightSystem(35, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addRightSystem(36, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addRightSystem(37, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(38, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(39, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(40, new LightParticleBeamShip(2, 2, 1, 60, 240));
		$this->addRightSystem(41, new LightParticleBeamShip(2, 2, 1, 60, 240));
		$this->addRightSystem(42, new Thruster(4, 6, 0, 2, 4));
		$this->addRightSystem(43, new Thruster(4, 6, 0, 2, 4));
		$this->addRightSystem(44, new Thruster(4, 6, 0, 2, 4));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(45, new Structure(5, 56));
		$this->addAftSystem(46, new Structure(5, 52));
		$this->addLeftSystem(47, new Structure(5, 50));
		$this->addRightSystem(48, new Structure(5, 50));
		$this->addPrimarySystem(50, new Structure(5, 55));

		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				11 => "Jump Engine",
				13 => "ELINT Scanner",
				15 => "Engine",
				18 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				7 => "ELINT Scanner",
				11 => "Standard Particle Beam",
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
