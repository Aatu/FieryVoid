<?php declare(strict_types=1);
class gaimMearc extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 700;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimMearc";
		$this->imagePath = "img/ships/GaimMoas.png";
		$this->shipClass = "Mearc Command Gunship";
			$this->variantOf = "Moas Gunship";
			$this->occurence = "rare";        
		$this->shipSizeClass = 3;
	    
        $this->isd = 2256;

		$this->notes = "Provides +5 initiative to friendly Moas Gunships within 10 hexes.";

		$this->forwardDefense = 15;
		$this->sideDefense = 15;

		$this->turncost = 0.66;
		$this->turndelaycost = 0.66;
		$this->accelcost = 3;
		$this->rollcost = 3;
		$this->pivotcost = 4;

		$this->iniativebonus = 5;

		$this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
		//$this->addPrimarySystem(new CnC(5, 15, 0, 1));
		$this->addPrimarySystem(1, new FlagBridge(5, 15, 0, 1, 'Moas Command Bonus', 10,  false, true, true, "Moas Gunship"));		
		$this->addPrimarySystem(2, new Scanner(4, 18, 8, 8));
		$this->addPrimarySystem(3, new Engine(4, 14, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(4, 4, 2));

		$this->addFrontSystem(5, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(7, new ParticleConcentrator(4, 9, 7, 300, 60));
		$this->addFrontSystem(8, new ParticleConcentrator(4, 9, 7, 300, 60));
		$this->addFrontSystem(9, new ParticleConcentrator(4, 9, 7, 300, 60));
		$this->addFrontSystem(10, new Bulkhead(0, 2));
		$this->addFrontSystem(11, new Bulkhead(0, 2));

		$this->addAftSystem(12, new Thruster(4, 15, 0, 5, 2));
		$this->addAftSystem(13, new Thruster(4, 15, 0, 5, 2));
		$this->addAftSystem(14, new ScatterGun(2, 8, 3, 120, 360));
		$this->addAftSystem(15, new ScatterGun(2, 8, 3, 0, 240));
		$this->addAftSystem(16, new Bulkhead(0, 2));
		$this->addAftSystem(17, new Bulkhead(0, 2));

		$this->addLeftSystem(18, new Thruster(4, 15, 0, 4, 3));
		$this->addLeftSystem(19, new PacketTorpedo(4, 6, 5, 240, 360));
		$this->addLeftSystem(20, new ScatterGun(2, 8, 3, 180, 60));
		$this->addLeftSystem(21, new Bulkhead(0, 4));

		$this->addRightSystem(22, new Thruster(4, 15, 0, 4, 4));
		$this->addRightSystem(23, new PacketTorpedo(4, 6, 5, 0, 120));
		$this->addRightSystem(24, new ScatterGun(2, 8, 3, 300, 180));
		$this->addRightSystem(25, new Bulkhead(0, 4));
        
        $this->addFrontSystem(26, new Structure( 4, 36));
        $this->addAftSystem(27, new Structure( 4, 36));
        $this->addLeftSystem(28, new Structure( 4, 52));
        $this->addRightSystem(29, new Structure( 4, 52));
        $this->addPrimarySystem(31, new Structure( 4, 36));
		
		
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
                        4 => "Thruster",
                        8 => "Particle Concentrator",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
						6 => "Packet Torpedo",
                        8 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
						6 => "Packet Torpedo",
                        8 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
