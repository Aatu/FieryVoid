<?php declare(strict_types=1);
class gaimLaska extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 775;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimLaska";
		$this->imagePath = "img/ships/GaimLaska.png";
		$this->shipClass = "Laska Battle Cruiser";
		$this->shipSizeClass = 3;
	    
        $this->isd = 2252;

		$this->forwardDefense = 15;
		$this->sideDefense = 17;

		$this->turncost = 0.66;
		$this->turndelaycost = 0.5;
		$this->accelcost = 3;
		$this->rollcost = 2;
		$this->pivotcost = 3;

		$this->iniativebonus = 10;

		$this->addPrimarySystem(0, new Reactor(7, 22, 0, 0));
		$this->addPrimarySystem(1, new CnC(7, 18, 0, 0));
		$this->addPrimarySystem(2, new Scanner(7, 20, 4, 8));
		$this->addPrimarySystem(3, new Engine(6, 20, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(7, 2, 1));

		$this->addFrontSystem(5, new Thruster(6, 10, 0, 3, 1));
		$this->addFrontSystem(6, new Thruster(6, 10, 0, 3, 1));
		$this->addFrontSystem(7, new HeavyPulse(4, 6, 4, 300, 60));
		$this->addFrontSystem(8, new TwinArray(3, 6, 2, 180, 60));
		$this->addFrontSystem(9, new TwinArray(3, 6, 2, 180, 60));
		$this->addFrontSystem(10, new TwinArray(3, 6, 2, 300, 180));
		$this->addFrontSystem(11, new TwinArray(3, 6, 2, 300, 180));
		$this->addFrontSystem(12, new Bulkhead(0, 3));
		$this->addFrontSystem(13, new Bulkhead(0, 3));

		$this->addAftSystem(14, new Thruster(5, 14, 0, 6, 2));
		$this->addAftSystem(15, new Thruster(5, 14, 0, 6, 2));
		$this->addAftSystem(16, new JumpEngine(6, 25, 3, 16));
		$this->addAftSystem(17, new Bulkhead(0, 2));
		$this->addAftSystem(18, new Bulkhead(0, 2));

		$this->addLeftSystem(19, new Thruster(5, 15, 0, 5, 3));
		$this->addLeftSystem(20, new HeavyPulse(4, 6, 4, 240, 360));
		$this->addLeftSystem(21, new ScatterGun(4, 8, 3, 240, 360));
		$this->addLeftSystem(22, new Bulkhead(0, 2));
		$this->addLeftSystem(23, new Bulkhead(0, 2));

		$this->addRightSystem(24, new Thruster(5, 15, 0, 5, 4));
		$this->addRightSystem(25, new HeavyPulse(4, 6, 4, 0, 120));
		$this->addRightSystem(26, new ScatterGun(4, 8, 3, 0, 120));
		$this->addRightSystem(27, new Bulkhead(0, 2));
		$this->addRightSystem(28, new Bulkhead(0, 2));
        
        $this->addFrontSystem(29, new Structure( 6, 44));
        $this->addAftSystem(30, new Structure( 5, 44));
        $this->addLeftSystem(31, new Structure( 5, 56));
        $this->addRightSystem(32, new Structure( 5, 56));
        $this->addPrimarySystem(34, new Structure( 7, 44));
		
		
		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        12 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        3 => "Thruster",
                        5 => "Heavy Pulse Cannon",
                        9 => "Twin Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        7 => "Thruster",
                        12 => "Jump Engine",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        3 => "Thruster",
						6 => "Heavy Pulse Cannon",
                        9 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                         3 => "Thruster",
						6 => "Heavy Pulse Cannon",
                        9 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
