<?php declare(strict_types=1);
class wlcChlonasXerEnthain extends BaseShipNoAft
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);
		$this->pointCost = 1050;
		$this->phpclass = "wlcChlonasXerEnthain";
		$this->imagePath = "img/ships/ChlonasXerEnthain.png";
		$this->canvasSize = 280;
		$this->shipClass = "Xer'Enthain Battlecruiser";
		$this->fighters = array("heavy" => 24);
		$this->forwardDefense = 16;
		$this->sideDefense = 19;
		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 3;
		$this->rollcost = 3;
		$this->pivotcost = 3;

		$this->faction = "Ch'Lonas Cooperative";
		$this->isd = 2254;
		$this->unofficial = true;
		$this->limited = 10;
		$this->occurence = "unique";
		$this->iniativebonus = 1*5;
		
		
		$this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 18, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 16, 6, 8));
		$this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 3));
		$this->addAftSystem(4, new JumpEngine(5, 10, 5, 40));
		$this->addPrimarySystem(5, new Hangar(4, 26));
		$this->addAftSystem(6, new Thruster(5, 24, 0, 12, 2));

		$this->addFrontSystem(7, new CustomGatlingMattergunHeavy(5, 0, 0, 300, 60));
		$this->addFrontSystem(8, new CustomGatlingMattergunHeavy(5, 0, 0, 300, 60));
		$this->addFrontSystem(9, new CustomPulsarLaser(4, 0, 0, 300, 60));
		$this->addFrontSystem(10, new AssaultLaser(4, 6, 4, 240, 360));
		$this->addFrontSystem(11, new AssaultLaser(4, 6, 4, 0, 120));
		$this->addFrontSystem(12, new Thruster(4, 15, 0, 4, 1));
		$this->addFrontSystem(13, new Thruster(4, 15, 0, 4, 1));

		$this->addLeftSystem(14, new CustomStrikeLaser(3, 0, 0, 240, 0));
		$this->addLeftSystem(15, new CustomPulsarLaser(4, 0, 0, 240, 0));
		$this->addLeftSystem(16, new CustomGatlingMattergunMedium(4, 0, 0, 240, 60));
		$this->addLeftSystem(17, new CustomMatterStream(4, 0, 0, 240, 60));
		$this->addLeftSystem(18, new CustomGatlingMattergunLight(3, 0, 0, 180, 360));
		$this->addLeftSystem(19, new CustomGatlingMattergunLight(3, 0, 0, 180, 360));
		$this->addLeftSystem(20, new Thruster(4, 15, 0, 6, 3));

		$this->addRightSystem(21, new CustomStrikeLaser(3, 0, 0, 0, 120));
		$this->addRightSystem(22, new CustomPulsarLaser(4, 0, 0, 0, 120));
		$this->addRightSystem(23, new CustomGatlingMattergunMedium(4, 0, 0, 300, 120));
		$this->addRightSystem(24, new CustomMatterStream(4, 0, 0, 300, 120));
		$this->addRightSystem(25, new CustomGatlingMattergunLight(3, 0, 0, 0, 180));
		$this->addRightSystem(26, new CustomGatlingMattergunLight(3, 0, 0, 0, 180));
		$this->addRightSystem(27, new Thruster(4, 15, 0, 6, 4));
		
		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(28, new Structure(5, 50));
		$this->addLeftSystem(29, new Structure(5, 55));
		$this->addRightSystem(30, new Structure(5, 55));
		$this->addPrimarySystem(32, new Structure(5, 50));


		$this->hitChart = array(

		0=> array(
			7 => "Structure",
			8 => "2:Jump Engine",
			11 => "2:Thruster",
			13 => "Scanner",
			15 => "Hangar",
			17 => "Engine",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			4 => "Thruster",
			7 => "Heavy Gatling Mattergun",
			8 => "Pulsar Laser",
			10 => "Assault Laser",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			3 => "Thruster",
			5 => "Matter Stream",
			7 => "Pulsar Laser",
			9 => "Gatling Mattergun",
			10 => "Strike Laser",
			12 => "Light Gatling Mattergun",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			3 => "Thruster",
			5 => "Matter Stream",
			7 => "Pulsar Laser",
			9 => "Gatling Mattergun",
			10 => "Strike Laser",
			12 => "Light Gatling Mattergun",
			18 => "Structure",
			20 => "Primary",
		),
		);
	}
}
?>
