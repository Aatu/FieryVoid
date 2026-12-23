<?php declare(strict_types=1);
class wlcChlonasAnVothi extends BaseShipNoAft
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);
		$this->pointCost = 650;
		$this->phpclass = "wlcChlonasAnVothi";
		$this->imagePath = "img/ships/ChlonasAnVothi.png";
		$this->canvasSize = 200;
		$this->shipClass = "An'Vothi Cruiser";
		$this->fighters = array("heavy" => 12);
		$this->forwardDefense = 15;
		$this->sideDefense = 16;
		$this->turncost = 0.75;
		$this->turndelaycost = 0.75;
		$this->accelcost = 3;
		$this->rollcost = 3;
		$this->pivotcost = 3;

		$this->faction = "Ch'Lonas Cooperative";
		$this->isd = 2245;
		$this->unofficial = true;
		$this->limited = 33;
		$this->iniativebonus = 3 *5;
		
		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 17, 5, 7));
		$this->addPrimarySystem(3, new Engine(4, 14, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(4, 14));
		$this->addAftSystem(5, new Thruster(4, 22, 0, 10, 2));
		$this->addPrimarySystem(6, new LightParticleBeamShip(2, 2, 1, 0, 360));
		$this->addPrimarySystem(7, new LightParticleBeamShip(2, 2, 1, 0, 360));
		$this->addPrimarySystem(8, new LightParticleBeamShip(2, 2, 1, 0, 360));
		$this->addPrimarySystem(9, new LightParticleBeamShip(2, 2, 1, 0, 360));

		$this->addFrontSystem(10, new CustomPulsarLaser(4, 0, 0, 300, 60));
		$this->addFrontSystem(11, new CustomPulsarLaser(4, 0, 0, 300, 60));
		$this->addFrontSystem(12, new CustomGatlingMattergunLight(2, 0, 0, 240, 60));
		$this->addFrontSystem(13, new CustomGatlingMattergunLight(2, 0, 0, 300, 120));
		$this->addFrontSystem(14, new Thruster(4, 12, 0, 3, 1));
		$this->addFrontSystem(15, new Thruster(4, 12, 0, 3, 1));

		$this->addLeftSystem(16, new AssaultLaser(3, 6, 4, 240, 0));
		$this->addLeftSystem(17, new AssaultLaser(3, 6, 4, 180, 300));
		$this->addLeftSystem(18, new CustomPulsarLaser(4, 0, 0, 240, 60));
		$this->addLeftSystem(19, new CustomGatlingMattergunLight(2, 0, 0, 180, 360));
		$this->addLeftSystem(20, new Thruster(4, 16, 0, 5, 3));

		$this->addRightSystem(21, new AssaultLaser(3, 6, 4, 0, 120));
		$this->addRightSystem(22, new AssaultLaser(3, 6, 4, 60, 180));
		$this->addRightSystem(23, new CustomPulsarLaser(4, 0, 0, 300, 120));
		$this->addRightSystem(24, new CustomGatlingMattergunLight(2, 0, 0, 0, 180));
		$this->addRightSystem(25, new Thruster(4, 16, 0, 5, 4));
		
		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(26, new Structure(5, 36));
		$this->addLeftSystem(27, new Structure(5, 54));
		$this->addRightSystem(28, new Structure(5, 54));
		$this->addPrimarySystem(30, new Structure(5, 56));


		$this->hitChart = array(
			0=> array(
				6 => "Structure",
				8 => "Light Particle Beam",
				11 => "2:Thruster",
				13 => "Scanner",
				15 => "Hangar",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				7 => "Pulsar Laser",
				10 => "Light Gatling Mattergun",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				3 => "Thruster",
				5 => "Pulsar Laser",
				8 => "Assault Laser",
				10 => "Light Gatling Mattergun",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				3 => "Thruster",
				5 => "Pulsar Laser",
				8 => "Assault Laser",
				10 => "Light Gatling Mattergun",
				18 => "Structure",
				20 => "Primary",
			),
		);
	}
}
?>
