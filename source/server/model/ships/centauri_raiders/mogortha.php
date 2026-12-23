<?php declare(strict_types=1);
class Mogortha extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 380;
		$this->faction = "Raiders";
		$this->phpclass = "Mogortha";
		$this->imagePath = "img/ships/CentauriPrivateerMogortha.png";
		$this->shipClass = "Centauri Privateer Mogortha Frigate";
		$this->agile = true;
		$this->canvasSize = 100;
		$this->isd = 2198;

		$this->notes = "Used only by Centauri Privateers";

		$this->forwardDefense = 12;
		$this->sideDefense = 12;

		$this->turncost = 0.33;
		$this->turndelaycost = 0.33;
		$this->accelcost = 2;
		$this->rollcost = 2;
		$this->pivotcost = 2;
		$this->iniativebonus = 60;
		 
		$this->addPrimarySystem(0, new Reactor(5, 10, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
		$this->addPrimarySystem(3, new Engine(4, 11, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(4, 1));
		$this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
		$this->addPrimarySystem(7, new TwinArray(4, 6, 2, 0, 0));

		$this->addFrontSystem(8, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(9, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(10, new TwinArray(2, 6, 2, 180, 60));
		$this->addFrontSystem(11, new TwinArray(2, 6, 2, 300, 180));
		$this->addFrontSystem(12, new PlasmaAccelerator(3, 10, 5, 300, 60));

		$this->addAftSystem(13, new Thruster(3, 12, 0, 5, 2));
		$this->addAftSystem(14, new Thruster(3, 12, 0, 5, 2));

		$this->addPrimarySystem(16, new Structure( 5, 50));


		//d20 hit chart
		$this->hitChart = array(
			0=> array(
				7 => "Thruster",
				9 => "Twin Array",
				12 => "Scanner",
				15 => "Engine",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),

			1=> array(
				3 => "Thruster",
				7 => "Plasma Accelerator",
				10 => "Twin Array",
				17 => "Structure",
				20 => "Primary",
			),

			2=> array(
				8 => "Thruster",
				17 => "Structure",
				20 => "Primary",
			),
		);
	}
}
?>