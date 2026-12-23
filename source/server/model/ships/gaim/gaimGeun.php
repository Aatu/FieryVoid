<?php declare(strict_types=1);
class gaimGeun extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 700;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimGeun";
		$this->imagePath = "img/ships/GaimGeun.png";
		$this->shipClass = "Geun Defender";
		$this->shipSizeClass = 3;
		$this->fighters = array("normal"=>12);
			$this->limited = 33;
	    
        $this->isd = 2256;

		$this->forwardDefense = 16;
		$this->sideDefense = 16;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 5;
		$this->rollcost = 3;
		$this->pivotcost = 4;

		$this->iniativebonus = -10;

		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
		$this->addPrimarySystem(3, new Engine(5, 11, 0, 5, 4));
		$this->addPrimarySystem(4, new Hangar(5, 14));
		$this->addPrimarySystem(5, new StdParticleBeam(3, 4, 1, 0, 360));
		$this->addPrimarySystem(6, new StdParticleBeam(3, 4, 1, 0, 360));

		$this->addFrontSystem(7, new Thruster(4, 20, 0, 5, 1));
		$this->addFrontSystem(8, new ParticleConcentrator(4, 9, 7, 300, 60));
		$this->addFrontSystem(9, new ParticleConcentrator(4, 9, 7, 300, 60));
		$this->addFrontSystem(10, new PacketTorpedo(4, 6, 5, 240, 60));
		$this->addFrontSystem(11, new PacketTorpedo(4, 6, 5, 300, 120));
		$this->addFrontSystem(12, new Bulkhead(0, 2));
		$this->addFrontSystem(13, new Bulkhead(0, 2));

		$this->addAftSystem(14, new Thruster(4, 20, 0, 5, 2));
		$this->addAftSystem(15, new PacketTorpedo(3, 6, 5, 120, 240));
		$this->addAftSystem(16, new PacketTorpedo(3, 6, 5, 120, 240));
		$this->addAftSystem(17, new Bulkhead(0, 2));
		$this->addAftSystem(18, new Bulkhead(0, 2));

		$this->addLeftSystem(19, new Thruster(4, 15, 0, 3, 3));
		$this->addLeftSystem(20, new ScatterGun(4, 8, 3, 180, 360));
		$this->addLeftSystem(21, new ScatterGun(4, 8, 3, 180, 360));
		$this->addLeftSystem(22, new Bulkhead(0, 2));
		$this->addLeftSystem(23, new Bulkhead(0, 2));

		$this->addRightSystem(24, new Thruster(4, 15, 0, 3, 4));
		$this->addRightSystem(25, new ScatterGun(4, 8, 3, 0, 180));
		$this->addRightSystem(26, new ScatterGun(4, 8, 3, 0, 180));
		$this->addRightSystem(27, new Bulkhead(0, 2));
		$this->addRightSystem(28, new Bulkhead(0, 2));
        
        $this->addFrontSystem(29, new Structure( 5, 52));
        $this->addAftSystem(30, new Structure( 5, 40));
        $this->addLeftSystem(31, new Structure( 5, 60));
        $this->addRightSystem(32, new Structure( 5, 60));
        $this->addPrimarySystem(34, new Structure( 6, 60));
		
		
		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        11 => "Standard Particle Beam",
                        13 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        7 => "Particle Concentrator",
                        10 => "Packet Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Packet Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        9 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        9 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
