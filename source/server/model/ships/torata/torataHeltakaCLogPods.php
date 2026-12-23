<?php declare(strict_types=1);
class TorataHeltakaCLogPods extends BaseShip{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 600;
		$this->faction = "Torata Regency";
		$this->phpclass = "TorataHeltakaCLogPods";
		$this->imagePath = "img/ships/TorataHeltaka.png";
		$this->shipClass = "Heltaka Logistics Cruiser (w/Cargo Pods)";
		$this->variantOf = "Heltaka Logistics Cruiser";
		$this->canvasSize = 200;
		$this->shipSizeClass = 3;
		$this->isd = 2256;
		$this->fighters = array("cargo shuttles"=>4); 		

		
		$this->notes = "Logistics ship, but Torata do use it in combat fleets.";
		
		$this->forwardDefense = 17;
		$this->sideDefense = 18;

		$this->turncost = 1.33;
		$this->turndelaycost = 1;
		$this->accelcost = 4;
		$this->rollcost = 4;
		$this->pivotcost = 4;
		$this->iniativebonus = 0;

		$this->addPrimarySystem(0, new Reactor(4, 17, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 16, 5, 7));
		$this->addPrimarySystem(3, new Engine(4, 20, 0, 12, 3));
		$this->addPrimarySystem(4, new JumpEngine(4, 16, 4, 27));
		$this->addPrimarySystem(5, new Hangar(4, 4, 1));
		
		$this->addFrontSystem(6, new PlasmaAccelerator(4, 10, 5, 300, 60));
		$this->addFrontSystem(7, new PentagonArray(3, 8, 5, 240, 60));
		$this->addFrontSystem(8, new PentagonArray(3, 8, 5, 300, 120));
		$this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));
		$this->addFrontSystem(10, new Thruster(4, 7, 0, 2, 1));
		$this->addFrontSystem(11, new Thruster(4, 8, 0, 3, 1));
		
		$this->addAftSystem(12, new PentagonArray(3, 8, 5, 120, 300));
		$this->addAftSystem(13, new PentagonArray(3, 8, 5, 60, 240));
		$this->addAftSystem(14, new Thruster(4, 14, 0, 6, 2));
		$this->addAftSystem(15, new Thruster(4, 14, 0, 6, 2));

		$pod = new CargoBay(2, 40);
		$pod->displayName = "Cargo Pod";
		$this->addLeftSystem(16, $pod);
		$this->addLeftSystem(17, new Thruster(4, 15, 0, 6, 3));

		$pod = new CargoBay(2, 40);
		$pod->displayName = "Cargo Pod";
		$this->addRightSystem(18, $pod);
		$this->addRightSystem(19, new Thruster(4, 15, 0, 6, 4));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(20, new Structure(4, 40));
		$this->addAftSystem(21, new Structure(4, 40));
		$this->addLeftSystem(22, new Structure(4, 48));
		$this->addRightSystem(23, new Structure(4, 48));
		$this->addPrimarySystem(25, new Structure(4, 56));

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
				11 => "Pentagon Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				8 => "Pentagon Array",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				5 => "Thruster",
				10 => "Cargo Pod",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				5 => "Thruster",
				10 => "Cargo Pod",
				18 => "Structure",
				20 => "Primary",
			),
		);
	}
}



?>