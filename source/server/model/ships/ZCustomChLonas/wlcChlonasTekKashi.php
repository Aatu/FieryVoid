
<?php
class wlcChlonasTekKashi extends HeavyCombatVesselLeftRight
{
/*Ch'Lonas Tek'Kashi Destroyer Leader (Es'Kashi variant), variant ISD 2250*/
	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 540;
		$this->phpclass = "wlcChlonasTekKashi";
		$this->imagePath = "img/ships/ChlonasEsKashi.png";
		$this->canvasSize = 200;
		$this->shipClass = "Tek'Kashi Destroyer Leader";

		$this->faction = "Ch'Lonas Cooperative";
		$this->variantOf = "Es'Kashi Destroyer";
		$this->occurence = "rare";
		$this->isd = 2250;
		$this->unofficial = true;

		$this->forwardDefense = 13;
		$this->sideDefense = 14;

		$this->turncost = 0.66;
		$this->turndelaycost = 0.50;
		$this->accelcost = 2;
		$this->rollcost = 2;
		$this->pivotcost = 2;
		$this->iniativebonus = 7 *5;


		$this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 15, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 13, 4, 7));
		$this->addPrimarySystem(3, new Engine(5, 11, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 2));
		$this->addAftSystem(5, new Thruster(4, 15, 0, 4, 1));
		$this->addAftSystem(6, new Thruster(5, 21, 0, 8, 2));
		$this->addFrontSystem(7, new CustomPulsarLaser(4, 0, 0, 300, 60));
		$this->addFrontSystem(8, new CustomPulsarLaser(4, 0, 0, 300, 60));

		$this->addLeftSystem(9, new Thruster(4, 15, 0, 4, 3));
		$this->addLeftSystem(10, new CustomGatlingMattergunMedium(3, 0, 0, 240, 360));
		$this->addLeftSystem(11, new AssaultLaser(3, 6, 4, 240, 60));
		$this->addLeftSystem(12, new CustomGatlingMattergunLight(2, 0, 0, 180, 360));

		$this->addRightSystem(13, new Thruster(4, 15, 0, 4, 4));
		$this->addRightSystem(14, new CustomGatlingMattergunMedium(3, 0, 0, 0, 120));
		$this->addRightSystem(15, new AssaultLaser(3, 6, 4, 300, 120));
		$this->addRightSystem(16, new CustomGatlingMattergunLight(2, 0, 0, 0, 180));


		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addLeftSystem(17, new Structure( 4, 44));
		$this->addRightSystem(18, new Structure( 4, 44));
		$this->addPrimarySystem(20, new Structure( 5, 36 ));


		//d20 hit chart
		$this->hitChart = array(
			0=> array(
				5 => "Structure",
				7 => "1:Pulsar Laser",
				11 => "2:Thruster",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			
			3=> array(
				4 => "Thruster",
				7 => "Assault Laser",
				10 => "Gatling Mattergun",
				12 => "Light Gatling Mattergun",
				18 => "Structure",
				20 => "Primary",
			),
			
			4=> array(
				4 => "Thruster",
				7 => "Assault Laser",
				10 => "Gatling Mattergun",
				12 => "Light Gatling Mattergun",
				18 => "Structure",
				20 => "Primary",
			),
		);
	}
}

?>