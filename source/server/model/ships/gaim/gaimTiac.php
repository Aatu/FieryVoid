<?php declare(strict_types=1);
class gaimTiac extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 720;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimTiac";
		$this->imagePath = "img/ships/GaimTiac.png";
		$this->shipClass = "Tiac Long Range Explorer";
		$this->shipSizeClass = 3;
			$this->limited = 33;
	    
        $this->isd = 2251;

		$this->forwardDefense = 14;
		$this->sideDefense = 15;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 4;
		$this->rollcost = 4;
		$this->pivotcost = 4;

		$this->iniativebonus = 0;

		$this->addPrimarySystem(0, new Reactor(5, 22, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
		$this->addPrimarySystem(2, new ELINTScanner(5, 20, 9, 10));
		$this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(5, 5, 1));

		$this->addFrontSystem(5, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(7, new BattleLaser(4, 6, 6, 240, 360));
		$this->addFrontSystem(8, new BattleLaser(4, 6, 6, 0, 120));
		$this->addFrontSystem(9, new TwinArray(3, 6, 2, 180, 60));
		$this->addFrontSystem(10, new TwinArray(3, 6, 2, 300, 180));
		$this->addFrontSystem(11, new Bulkhead(0, 4));
		$this->addFrontSystem(12, new Bulkhead(0, 4));

		$this->addAftSystem(13, new Thruster(4, 13, 0, 5, 2));
		$this->addAftSystem(14, new Thruster(4, 13, 0, 5, 2));
		$this->addAftSystem(15, new TwinArray(3, 6, 2, 120, 360));
		$this->addAftSystem(16, new TwinArray(3, 6, 2, 0, 240));
		$this->addAftSystem(17, new JumpEngine(4, 20, 5, 48));
		$this->addAftSystem(18, new Bulkhead(0, 4));
		$this->addAftSystem(19, new Bulkhead(0, 4));

		$this->addLeftSystem(20, new Thruster(4, 15, 0, 4, 3));
		$this->addLeftSystem(21, new PacketTorpedo(4, 6, 5, 240, 360));
		$this->addLeftSystem(22, new Bulkhead(0, 4));
		$this->addLeftSystem(23, new Bulkhead(0, 4));

		$this->addRightSystem(24, new Thruster(4, 15, 0, 4, 4));
		$this->addRightSystem(25, new PacketTorpedo(4, 6, 5, 0, 120));
		$this->addRightSystem(26, new Bulkhead(0, 4));
		$this->addRightSystem(27, new Bulkhead(0, 4));
        
        $this->addFrontSystem(28, new Structure( 5, 44));
        $this->addAftSystem(29, new Structure( 5, 44));
        $this->addLeftSystem(30, new Structure( 5, 48));
        $this->addRightSystem(31, new Structure( 5, 48));
        $this->addPrimarySystem(33, new Structure( 5, 44));
		
		
		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        12 => "ELINT Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        3 => "Thruster",
                        5 => "Twin Array",
						9 => "Battle Laser",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        7 => "Thruster",
                        9 => "Jump Engine",
						11 => "Twin Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
						7 => "Packet Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
						7 => "Packet Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
