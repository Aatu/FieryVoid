<?php declare(strict_types=1);
class gaimMagrassa extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 525;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimMagrassa";
		$this->imagePath = "img/ships/GaimMagrassa.png";
		$this->shipClass = "Magrassa Strike Carrier";
		$this->shipSizeClass = 3;
		$this->fighters = array("normal"=>24);
	    
        $this->isd = 2252;

		$this->forwardDefense = 16;
		$this->sideDefense = 17;

		$this->turncost = 1;
		$this->turndelaycost = 0.66;
		$this->accelcost = 4;
		$this->rollcost = 3;
		$this->pivotcost = 6;

		$this->iniativebonus = -5;

		$this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 16, 6, 7));
		$this->addPrimarySystem(3, new Engine(4, 14, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 8));

		$this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(7, new Hangar(3, 6));
		$this->addFrontSystem(8, new PacketTorpedo(3, 6, 5, 240, 360));
		$this->addFrontSystem(9, new PacketTorpedo(3, 6, 5, 300, 60));
		$this->addFrontSystem(10, new PacketTorpedo(3, 6, 5, 0, 120));
		$this->addFrontSystem(11, new Bulkhead(0, 3));

		$this->addAftSystem(12, new Thruster(3, 13, 0, 4, 2));
		$this->addAftSystem(13, new Thruster(3, 13, 0, 4, 2));
		$this->addAftSystem(14, new Hangar(3, 12));
		$this->addAftSystem(15, new TwinArray(2, 6, 2, 120, 360));
		$this->addAftSystem(16, new TwinArray(2, 6, 2, 0, 240));
		$this->addAftSystem(17, new Bulkhead(0, 3));
		$this->addAftSystem(18, new Bulkhead(0, 3));

		$this->addLeftSystem(19, new Thruster(3, 13, 0, 3, 3));
		$this->addLeftSystem(20, new ScatterGun(2, 8, 3, 180, 60));
		$this->addLeftSystem(21, new Bulkhead(0, 3));

		$this->addRightSystem(22, new Thruster(3, 13, 0, 3, 4));
		$this->addRightSystem(23, new ScatterGun(2, 8, 3, 300, 180));
		$this->addRightSystem(24, new Bulkhead(0, 3));
        
        $this->addFrontSystem(25, new Structure( 4, 48));
        $this->addAftSystem(26, new Structure( 4, 40));
        $this->addLeftSystem(27, new Structure( 4, 56));
        $this->addRightSystem(28, new Structure( 4, 56));
        $this->addPrimarySystem(30, new Structure( 4, 40));
		
		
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
						5 => "Hangar",
                        10 => "Packet Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Hangar",
						10 => "Twin Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        5 => "Thruster",
                        7 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
                        7 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
