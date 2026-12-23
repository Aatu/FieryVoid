<?php declare(strict_types=1);
class RakartaCannonEarly extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 360;
		$this->faction = "Brakiri Syndicracy";
		$this->phpclass = "RakartaCannonEarly";
		$this->imagePath = "img/ships/rakarta.png";
		$this->shipClass = "Rakarta Frigate (non-Kam-Lassit - Early)";
		$this->canvasSize = 100;
		$this->variantOf = "Rakarta Frigate";

		$this->notes = 'Pri-Wakat Concepts & Solutions (common for other Corporations without separate variant)';//Corporation producing the design
		$this->isd = 2206;
		
		$this->forwardDefense = 11;
		$this->sideDefense = 13;

		$this->turncost = 0.5;
		$this->turndelaycost = 0.5;
		$this->accelcost = 3;
		$this->rollcost = 2;
		$this->pivotcost = 2;
		$this->iniativebonus = 60;

		$this->gravitic = true;

		$this->addPrimarySystem(0, new Reactor(4, 12, 0, 1));
		$this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 9, 5, 7));
		$this->addPrimarySystem(3, new Engine(4, 9, 0, 10, 3));
		$this->addPrimarySystem(4, new GraviticThruster(4, 10, 0, 5, 3));
		$this->addPrimarySystem(5, new GraviticThruster(4, 10, 0, 5, 4));

		$this->addFrontSystem(6, new GraviticCannon(4, 6, 5, 240, 0));
		$this->addFrontSystem(7, new GraviticBolt(4, 5, 2, 180, 0));
		$this->addFrontSystem(8, new GraviticThruster(4, 8, 0, 2, 1));
		$this->addFrontSystem(9, new GraviticThruster(4, 8, 0, 2, 1));
		$this->addFrontSystem(10, new GraviticBolt(4, 5, 2, 0, 180));
		$this->addFrontSystem(11, new GraviticCannon(4, 6, 5, 0, 120));

		$this->addAftSystem(12, new GraviticThruster(4, 10, 0, 5, 2));
		$this->addAftSystem(13, new GraviticThruster(4, 10, 0, 5, 2));
		$this->addAftSystem(14, new Hangar(3, 1, 1));

		$this->addPrimarySystem(16, new Structure( 4, 50));

		$this->hitChart = array(
			0=> array(	
					8 => "Thruster",
					11 => "Scanner",
					14 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					8 => "Gravitic Cannon",
					10 => "Gravitic Bolt",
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
