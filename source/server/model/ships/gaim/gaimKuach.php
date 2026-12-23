<?php declare(strict_types=1);
class gaimKuach extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 425;
		$this->faction = "Gaim Intelligence";
        $this->phpclass = "gaimKuach";
        $this->imagePath = "img/ships/GaimKuach.png";
        $this->shipClass = "Kuach Minesweeping Corvette";
        
		$this->isd = 2253;
		
        $this->forwardDefense = 13;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        $this->minesweeperbonus = 4;

        $this->addPrimarySystem(0, new Reactor(5, 12, 0, 6));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 8, 8));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 8, 2));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addAftSystem(5, new Thruster(4, 13, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(5, 19, 0, 8, 2));
        $this->addFrontSystem(7, new ScatterGun(4, 8, 3, 240, 120));

        $this->addLeftSystem(8, new PacketTorpedo(2, 6, 5, 240, 60));
        $this->addLeftSystem(9, new StdParticleBeam(4, 4, 1, 240, 360));
        $this->addLeftSystem(10, new StdParticleBeam(4, 4, 1, 240, 360));
        $this->addLeftSystem(11, new Thruster(4, 13, 0, 4, 3));
		$this->addLeftSystem(12, new Bulkhead(0, 4));

        $this->addRightSystem(13, new PacketTorpedo(2, 6, 5, 300, 120));
        $this->addRightSystem(14, new StdParticleBeam(4, 4, 1, 0, 120));
        $this->addRightSystem(15, new StdParticleBeam(4, 4, 1, 0, 120));
        $this->addRightSystem(16, new Thruster(4, 13, 0, 4, 4));
		$this->addRightSystem(17, new Bulkhead(0, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(19, new Structure(5, 32));
        $this->addLeftSystem(20, new Structure(4, 40));
        $this->addRightSystem(21, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					11 => "2:Thruster",
					12 => "1:Scattergun",
					14 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			3=> array(
					3 => "Thruster",
					5 => "Standard Particle Beam",
					6 => "Packet Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					5 => "Standard Particle Beam",
					6 => "Packet Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
		);
		
    }
}
