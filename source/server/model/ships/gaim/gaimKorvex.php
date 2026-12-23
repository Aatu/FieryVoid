<?php declare(strict_types=1);
class gaimKorvex extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 800;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimKorvex";
		$this->imagePath = "img/ships/GaimKorvex.png";
		$this->shipClass = "Korvex Battlecruiser";
		$this->shipSizeClass = 3;
		$this->fighters = array("normal"=>12);
		$this->unofficial = true;
	    
        $this->isd = 2266;

		$this->forwardDefense = 18;
		$this->sideDefense = 15;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 4;
		$this->rollcost = 4;
		$this->pivotcost = 3;

		$this->iniativebonus = 0;

		// This unit has thrusters in non-traditional locations
		// It has retro, main, and side thrusters on the port and starboard 
		// It also has a retro in front and a main in aft
		// Port thrusters
		$t1l = new Thruster(4, 6, 0, 2, 1); // port retro
		$t3l = new Thruster(5, 15, 0, 6, 3); // port side
    	$t2l = new Thruster(3, 9, 0, 3, 2); // port main

		//Starboard thrusters
		$t1r = new Thruster(4, 6, 0, 2, 1); // starboard retro
		$t4r = new Thruster(5, 15, 0, 6, 4); // starboard side
		$t2r = new Thruster(3, 9, 0, 3, 2); // starboard main

		//Actual placement of thrusters
		$this->addFrontSystem(0, $t1l);
		$this->addLeftSystem(1, $t3l);
		$this->addAftSystem(2, $t2l);
		$this->addFrontSystem(3, $t1r);
		$this->addRightSystem(4, $t4r);
    	$this->addAftSystem(5, $t2r);

		$this->addPrimarySystem(6, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(7, new CnC(6, 16, 0, 0));
		$this->addPrimarySystem(8, new Scanner(6, 20, 4, 9));
		$this->addPrimarySystem(9, new Engine(5, 12, 0, 12, 4));
		$this->addPrimarySystem(10, new Hangar(5, 4, 2));
		$this->addPrimarySystem(11, new StdParticleBeam(2, 4, 1, 0, 360));
		$this->addPrimarySystem(12, new StdParticleBeam(2, 4, 1, 0, 360));

		$this->addFrontSystem(13, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(14, new Bulkhead(0, 3));
		$this->addFrontSystem(15, new Bulkhead(0, 3));
		$this->addFrontSystem(16, new ParticleConcentrator(5, 9, 7, 240, 360));
		$this->addFrontSystem(17, new PacketTorpedo(5, 6, 5, 300, 120));
        $this->addFrontSystem(18, new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(19, new TwinArray(3, 6, 2, 240, 120));

		$this->addAftSystem(20, new Thruster(5, 9, 0, 6, 2));
		$this->addAftSystem(21, new Hangar(4, 12, 6));
		$this->addAftSystem(22, new Bulkhead(0, 3));
		$this->addAftSystem(23, new Bulkhead(0, 3));
		$this->addAftSystem(24, new JumpEngine(4, 20, 5, 20));
        $this->addAftSystem(25, new TwinArray(3, 6, 2, 60, 300));
		
		$this->addLeftSystem(26, new Bulkhead(0, 4));
		$this->addLeftSystem(27, new Bulkhead(0, 4));
		$this->addLeftSystem(28, new BattleLaser(5, 6, 6, 240, 360));
		$this->addLeftSystem(29, new PacketTorpedo(5, 6, 5, 240, 360));
        $this->addLeftSystem(30, new TwinArray(3, 6, 2, 180, 60));

		$this->addRightSystem(31, new Bulkhead(0, 4));
		$this->addRightSystem(32, new Bulkhead(0, 4));
		$this->addRightSystem(33, new BattleLaser(4, 6, 6, 0, 120));
		$this->addRightSystem(34, new PacketTorpedo(4, 6, 5, 0, 120));
        $this->addRightSystem(35, new TwinArray(3, 6, 2, 300, 180));
        
        $this->addFrontSystem(36, new Structure( 6, 56));
        $this->addAftSystem(37, new Structure( 4, 48));
        $this->addLeftSystem(38, new Structure( 6, 56));
        $this->addRightSystem(39, new Structure( 5, 72));
        $this->addPrimarySystem(41, new Structure( 6, 60));
		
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
                        6 => "Particle Concentrator",
                        8 => "Packet Torpedo",
						10 => "Twin Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
						8 => "Twin Array",
                        10 => "Hangar",
						12 => "Jump Engine",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        2 => "1:Thruster",
                        4 => "3:Thruster",
                        6 => "2:Thruster",
                        8 => "Twin Array",
						10 => "Packet Torpedo",
						12 => "Battle Laser",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        2 => "1:Thruster",
                        4 => "4:Thruster",
                        6 => "2:Thruster",
                        8 => "Twin Array",
						10 => "Packet Torpedo",
						12 => "Battle Laser",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
