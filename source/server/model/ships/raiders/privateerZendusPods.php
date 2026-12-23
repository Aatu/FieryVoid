<?php declare(strict_types=1);
class PrivateerZendusPods extends BaseShip{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 450;
		$this->faction = "Raiders";
		$this->phpclass = "PrivateerZendusPods";
		$this->shipClass = "Torata Privateer Zendus Cruiser (w/Cargo Pods)";
		$this->variantOf = "Raider Zendus Cruiser";
		$this->occurence = "common";
		$this->imagePath = "img/ships/TorataPrivateerZendusPods.png";
		$this->canvasSize = 200;
		$this->shipSizeClass = 3;
		$this->isd = 2240;
		$this->fighters = array("cargo shuttles"=>2); 	
		$this->limited = 10; 		
		
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes = "Used by Torata Raiders.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		
		$this->unofficial = true;
		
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
		$this->addPrimarySystem(2, new Scanner(4, 16, 5, 6));
		$this->addPrimarySystem(3, new Engine(4, 18, 0, 10, 3));
		$this->addPrimarySystem(4, new JumpEngine(4, 12, 4, 30));
		$this->addPrimarySystem(5, new Hangar(2, 2, 1));
		
		$this->addFrontSystem(6, new PlasmaAccelerator(4, 10, 5, 300, 60));
		$this->addFrontSystem(7, new MediumPlasma(3, 5, 3, 240, 60));
		$this->addFrontSystem(8, new MediumPlasma(3, 5, 3, 300, 120));
		$this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));
		$this->addFrontSystem(10, new Thruster(4, 8, 0, 3, 1));
		
		$this->addAftSystem(11, new MediumPlasma(3, 5, 3, 120, 300));
		$this->addAftSystem(12, new MediumPlasma(3, 5, 3, 60, 240));
		$this->addAftSystem(13, new Thruster(4, 12, 0, 5, 2));
		$this->addAftSystem(14, new Thruster(4, 12, 0, 5, 2));

		$this->addLeftSystem(15, new Thruster(4, 15, 0, 4, 3));

		$this->addRightSystem(16, new Thruster(4, 15, 0, 4, 4));


		$pod = new CargoBay(2, 40);
		$pod->displayName = "Cargo Pod";
		$this->addLeftSystem(17, $pod);

		$pod = new CargoBay(2, 40);
		$pod->displayName = "Cargo Pod";
		$this->addRightSystem(18, $pod);
		
		
		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(19, new Structure(4, 3));
		$this->addAftSystem(20, new Structure(4, 32));
		$this->addLeftSystem(21, new Structure(4, 40));
		$this->addRightSystem(22, new Structure(4, 40));
		$this->addPrimarySystem(24, new Structure(4, 56));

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
				11 => "Medium Plasma Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				8 => "Medium Plasma Cannon",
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
