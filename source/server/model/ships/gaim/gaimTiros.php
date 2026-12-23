<?php declare(strict_types=1);
class gaimTiros extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 650;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimTiros";
		$this->imagePath = "img/ships/GaimTiac.png";
		$this->shipClass = "Tiros Cruiser";
			$this->variantOf = "Tiac Long Range Explorer";
			$this->occurence = "common";
		$this->shipSizeClass = 3;
		$this->fighters = array("normal"=>6);
	    
        $this->isd = 2252;

		$this->forwardDefense = 14;
		$this->sideDefense = 15;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 4;
		$this->rollcost = 4;
		$this->pivotcost = 4;

		$this->iniativebonus = 0;

		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 16, 5, 8));
		$this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(5, 8));

		$this->addFrontSystem(5, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(7, new HeavyPulse(4, 6, 4, 240, 360));
		$this->addFrontSystem(8, new HeavyPulse(4, 6, 4, 0, 120));
		$this->addFrontSystem(9, new TwinArray(3, 6, 2, 180, 60));
		$this->addFrontSystem(10, new TwinArray(3, 6, 2, 300, 180));
		$this->addFrontSystem(11, new Bulkhead(0, 4));
		$this->addFrontSystem(12, new Bulkhead(0, 4));

		$this->addAftSystem(13, new Thruster(4, 13, 0, 5, 2));
		$this->addAftSystem(14, new Thruster(4, 13, 0, 5, 2));
		$this->addAftSystem(15, new TwinArray(3, 6, 2, 120, 360));
		$this->addAftSystem(16, new TwinArray(3, 6, 2, 0, 240));
		$this->addAftSystem(17, new MediumPulse(4, 6, 3, 90, 270));
		$this->addAftSystem(18, new Bulkhead(0, 4));
		$this->addAftSystem(19, new Bulkhead(0, 4));

		$this->addLeftSystem(20, new Thruster(4, 15, 0, 4, 3));
		$this->addLeftSystem(21, new PacketTorpedo(4, 6, 5, 240, 360));
		$this->addLeftSystem(22, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(23, new Bulkhead(0, 4));
		$this->addLeftSystem(24, new Bulkhead(0, 4));

		$this->addRightSystem(25, new Thruster(4, 15, 0, 4, 4));
		$this->addRightSystem(26, new PacketTorpedo(4, 6, 5, 0, 120));
		$this->addRightSystem(27, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(28, new Bulkhead(0, 4));
		$this->addRightSystem(29, new Bulkhead(0, 4));
        
        $this->addFrontSystem(30, new Structure( 5, 44));
        $this->addAftSystem(31, new Structure( 5, 44));
        $this->addLeftSystem(32, new Structure( 5, 48));
        $this->addRightSystem(33, new Structure( 5, 48));
        $this->addPrimarySystem(35, new Structure( 5, 44));
		
		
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
                        5 => "Twin Array",
						9 => "Heavy Pulse Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        7 => "Thruster",
						8 => "Medium Pulse Cannon",
						10 => "Twin Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
						6 => "Packet Torpedo",
						7 => "Twin Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
						6 => "Packet Torpedo",
						7 => "Twin Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
