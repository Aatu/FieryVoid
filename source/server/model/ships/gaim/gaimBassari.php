<?php declare(strict_types=1);
class gaimBassari extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 650;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimBassari";
		$this->imagePath = "img/ships/GaimBassari.png";
		$this->shipClass = "Bassari Heavy Cruiser";
		$this->shipSizeClass = 3;
		$this->fighters = array("normal"=>12);
			$this->limited = 10;
	    
        $this->isd = 2258;

		$this->forwardDefense = 15;
		$this->sideDefense = 17;

		$this->turncost = 0.66;
		$this->turndelaycost = 0.66;
		$this->accelcost = 2;
		$this->rollcost = 3;
		$this->pivotcost = 2;

		$this->iniativebonus = 5;

		$this->addPrimarySystem(0, new Reactor(4, 16, 0, 2));
		$this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 14, 4, 7));
		$this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(5, 14));

		$this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(7, new PacketTorpedo(3, 6, 5, 300, 60));
		$this->addFrontSystem(8, new TwinArray(2, 6, 2, 240, 60));
		$this->addFrontSystem(9, new TwinArray(2, 6, 2, 300, 120));
		$this->addFrontSystem(10, new ScatterGun(3, 8, 3, 240, 60));
		$this->addFrontSystem(11, new ScatterGun(3, 8, 3, 300, 120));
		$this->addFrontSystem(12, new Bulkhead(0, 2));
		$this->addFrontSystem(13, new Bulkhead(0, 2));

		$this->addAftSystem(14, new Thruster(3, 10, 0, 4, 2));
		$this->addAftSystem(15, new Thruster(3, 10, 0, 4, 2));
		$this->addAftSystem(16, new TwinArray(2, 6, 2, 180, 300));
		$this->addAftSystem(17, new TwinArray(2, 6, 2, 60, 180));
		$this->addAftSystem(18, new PacketTorpedo(3, 6, 5, 120, 240));
		$this->addAftSystem(19, new ScatterGun(3, 8, 3, 120, 240));
		$this->addAftSystem(20, new ScatterGun(3, 8, 3, 120, 240));
		$this->addAftSystem(21, new Bulkhead(0, 2));
		$this->addAftSystem(22, new Bulkhead(0, 2));

		$this->addLeftSystem(23, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(24, new TwinArray(2, 6, 2, 180, 360));
		$this->addLeftSystem(25, new TwinArray(2, 6, 2, 180, 360));
		$this->addLeftSystem(26, new AssaultLaser(3, 6, 4, 300, 360));
		$this->addLeftSystem(27, new Bulkhead(0, 2));
		$this->addLeftSystem(28, new Bulkhead(0, 2));

		$this->addRightSystem(29, new Thruster(3, 15, 0, 5, 4));
		$this->addRightSystem(30, new TwinArray(2, 6, 2, 0, 180));
		$this->addRightSystem(31, new TwinArray(2, 6, 2, 0, 180));
		$this->addRightSystem(32, new AssaultLaser(3, 6, 4, 0, 60));
		$this->addRightSystem(33, new Bulkhead(0, 2));
		$this->addRightSystem(34, new Bulkhead(0, 2));
        
        $this->addFrontSystem(35, new Structure( 4, 32));
        $this->addAftSystem(36, new Structure( 4, 32));
        $this->addLeftSystem(37, new Structure( 4, 40));
        $this->addRightSystem(38, new Structure( 4, 40));
        $this->addPrimarySystem(40, new Structure( 4, 36));
		
		
		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        11 => "Scanner",
                        14 => "Engine",
                        16 => "Hangar",
                        18 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
						6 => "Twin Array",
						9 => "Scattergun",
                        10 => "Packet Torpedo",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        4 => "Thruster",
						6 => "Twin Array",
						9 => "Scattergun",
                        10 => "Packet Torpedo",
                        17 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        3 => "Thruster",
						5 => "Assault Laser",
                        8 => "Twin Array",
                        17 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        3 => "Thruster",
						5 => "Assault Laser",
                        8 => "Twin Array",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
