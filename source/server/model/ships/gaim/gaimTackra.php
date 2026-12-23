<?php declare(strict_types=1);
class gaimTackra extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimTackra";
		$this->imagePath = "img/ships/GaimTackra.png";
		$this->shipClass = "Tackra Escort Cutter";
		$this->canvasSize = 100;
        $this->isd = 2246;

		$this->forwardDefense = 13;
		$this->sideDefense = 13;

		$this->turncost = 0.33;
		$this->turndelaycost = 0.5;
		$this->accelcost = 2;
		$this->rollcost = 1;
		$this->pivotcost = 1;
		$this->iniativebonus = 60;

		$this->addPrimarySystem(0, new Reactor(4, 13, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
		$this->addPrimarySystem(3, new Engine(4, 11, 0, 8, 2));
		$this->addPrimarySystem(4, new Hangar(4, 2, 2));
		$this->addPrimarySystem(5, new Thruster(3, 13, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 4));

		$this->addFrontSystem(7, new Thruster(3, 7, 0, 3, 1));
		$this->addFrontSystem(8, new Thruster(3, 7, 0, 3, 1));
		$this->addFrontSystem(9, new ScatterGun(3, 8, 3, 240, 360));
		$this->addFrontSystem(10, new TwinArray(2, 6, 2, 270, 90));
		$this->addFrontSystem(11, new TwinArray(2, 6, 2, 270, 90));
		$this->addFrontSystem(12, new TwinArray(2, 6, 2, 270, 90));
		$this->addFrontSystem(13, new ScatterGun(3, 8, 3, 0, 120));
		$this->addFrontSystem(14, new Bulkhead(0, 2));

		$this->addAftSystem(15, new Thruster(4, 8, 0, 4, 2));
		$this->addAftSystem(16, new Thruster(4, 8, 0, 4, 2));
		$this->addAftSystem(17, new TwinArray(2, 6, 2, 180, 360));
        $this->addAftSystem(18, new TwinArray(2, 6, 2, 0, 180));
		$this->addAftSystem(19, new Bulkhead(0, 2));
	
        $this->addPrimarySystem(21, new Structure( 4, 38));
		
				$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        11 => "Scanner",
                        14 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        8 => "Scattergun",
                        11 => "Twin Array",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        10 => "Twin Array",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}



?>
