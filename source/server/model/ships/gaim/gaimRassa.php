<?php declare(strict_types=1);
class gaimRassa extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimRassa";
		$this->imagePath = "img/ships/GaimRassa.png";
		$this->shipClass = "Rassa Patrol Frigate";
		$this->canvasSize = 100;

		$this->notes = 'Atmospheric Capable';
		$this->isd = 2251;
		
		$this->forwardDefense = 11;
		$this->sideDefense = 13;

		$this->turncost = 0.5;
		$this->turndelaycost = 0.5;
		$this->accelcost = 3;
		$this->rollcost = 2;
		$this->pivotcost = 2;
		$this->iniativebonus = 60;

		$this->addPrimarySystem(0, new Reactor(4, 12, 0, 1));
		$this->addPrimarySystem(1, new CnC(6, 8, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 9, 5, 7));
		$this->addPrimarySystem(3, new Engine(4, 9, 0, 10, 3));
		$this->addPrimarySystem(4, new Thruster(4, 10, 0, 5, 3));
		$this->addPrimarySystem(5, new Thruster(4, 10, 0, 5, 4));

		$this->addFrontSystem(6, new PacketTorpedo(4, 6, 5, 240, 360));
		$this->addFrontSystem(7, new PacketTorpedo(4, 6, 5, 0, 120));
		$this->addFrontSystem(8, new Thruster(4, 8, 0, 2, 1));
		$this->addFrontSystem(9, new Thruster(4, 8, 0, 2, 1));
		$this->addFrontSystem(10, new TwinArray(4, 6, 2, 180, 360));
		$this->addFrontSystem(11, new TwinArray(4, 6, 2, 0, 180));
		$this->addFrontSystem(12, new Bulkhead(0, 2));

		$this->addAftSystem(13, new Thruster(4, 10, 0, 5, 2));
		$this->addAftSystem(14, new Thruster(4, 10, 0, 5, 2));
		$this->addAftSystem(15, new Hangar(3, 1, 1));
		$this->addAftSystem(16, new Bulkhead(0, 1));

		$this->addPrimarySystem(18, new Structure( 4, 50));
		
		$this->hitChart = array(
			0=> array(
					9 => "Thruster",
					12 => "Scanner",
					15 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					8 => "Packet Torpedo",
					10 => "Twin Array",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Hangar",
					17 => "Structure",
					20 => "Primary",
			),
		);
		
    }
}




?>
