<?php declare(strict_types=1);
class gaimTocrat extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 425;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimTocrat";
		$this->imagePath = "img/ships/GaimTocrat.png";
		$this->shipClass = "Tocrat Supply Barge";
		$this->shipSizeClass = 3;
		$this->fighters = array("light"=>12);
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
	    
        $this->isd = 2251;

		$this->forwardDefense = 15;
		$this->sideDefense = 16;

		$this->turncost = 1.33;
		$this->turndelaycost = 1.33;
		$this->accelcost = 4;
		$this->rollcost = 3;
		$this->pivotcost = 3;

		$this->iniativebonus = -30;

		$this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 16, 5, 5));
		$this->addPrimarySystem(3, new Engine(5, 12, 0, 6, 3));
		$this->addPrimarySystem(4, new Hangar(4, 4, 2));
		$this->addPrimarySystem(5, new CargoBay(2, 360));

		$this->addFrontSystem(6, new Thruster(3, 17, 0, 3, 1));
		$this->addFrontSystem(7, new PacketTorpedo(3, 6, 5, 300, 60));
		$this->addFrontSystem(8, new PacketTorpedo(3, 6, 5, 300, 60));
		$this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 240, 360));
		$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 0, 120));
		$this->addFrontSystem(11, new Bulkhead(0, 3));
		$this->addFrontSystem(12, new Bulkhead(0, 3));

		$this->addAftSystem(13, new Thruster(3, 21, 0, 6, 2));
		$this->addAftSystem(14, new StdParticleBeam(2, 4, 1, 180, 300));
		$this->addAftSystem(15, new StdParticleBeam(2, 4, 1, 60, 180));
		$this->addAftSystem(16, new Bulkhead(0, 3));
		$this->addAftSystem(17, new Bulkhead(0, 3));

		$this->addLeftSystem(18, new Thruster(3, 13, 0, 4, 3));
		$this->addLeftSystem(19, new TwinArray(3, 6, 2, 120, 360));
		$this->addLeftSystem(20, new TwinArray(3, 6, 2, 180, 60));
		//$this->addLeftSystem(new Hangar(3, 6, 6, 5));
		$this->addLeftSystem(21, new Hangar(3, 6, 6, 5, 'fighters', array(), false, array('gaimReskaFighter'))); //Reska-only bay		
		$this->addLeftSystem(22, new Bulkhead(0, 3));
		$this->addLeftSystem(23, new Bulkhead(0, 3));

		$this->addRightSystem(24, new Thruster(3, 13, 0, 4, 4));
		$this->addRightSystem(25, new TwinArray(3, 6, 2, 0, 240));
		$this->addRightSystem(26, new TwinArray(3, 6, 2, 300, 180));
		//$this->addRightSystem(new Hangar(3, 6, 6, 2));
		$this->addRightSystem(27, new Hangar(3, 6, 6, 1, 'fighters', array(), false, array('gaimReskaFighter'))); //Reska-only bay			
		$this->addRightSystem(28, new Bulkhead(0, 3));
		$this->addRightSystem(29, new Bulkhead(0, 3));
        
        $this->addFrontSystem(30, new Structure( 5, 36));
        $this->addAftSystem(31, new Structure( 3, 36));
        $this->addLeftSystem(32, new Structure( 3, 36));
        $this->addRightSystem(33, new Structure( 3, 36));
        $this->addPrimarySystem(35, new Structure( 5, 40));
		
		
		$this->hitChart = array(
                0=> array(
                        4 => "Structure",
                        12 => "Cargo Bay",
						14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
						8 => "Packet Torpedo",
                        10 => "Standard Particle Beam",
						13 => "0:Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
						8 => "Standard Particle Beam",
						12 => "0:Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        5 => "Thruster",
						7 => "Twin Array",
						8 => "Hangar",
						10 => "0:Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
						7 => "Twin Array",
						8 => "Hangar",
						10 => "0:Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
