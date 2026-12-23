<?php declare(strict_types=1);
class SalbezAvrtz extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 675;
		$this->faction = "Nexus Sal-bez Coalition (early)";
        $this->phpclass = "SalbezAvrtz";
        $this->imagePath = "img/ships/Nexus/salbez_bevtun3.png";
        $this->shipClass = "Av'rtz Explorer";
//        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 10;

        $this->fighters = array("normal"=>12);

        $this->Enormous = true;
		$this->isd = 2069;
        
        $this->forwardDefense = 17;
        $this->sideDefense = 19;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(3, 28, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 24, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(3, 25, 7, 8));
        $this->addPrimarySystem(3, new Engine(3, 20, 0, 8, 4));
		$this->addPrimarySystem(4, new Hangar(2, 18, 6));
		
        $this->addFrontSystem(5, new Thruster(3, 20, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(3, 20, 0, 4, 1));
		$this->addFrontSystem(7, new LaserCutter(3, 6, 4, 300, 60));
		$this->addFrontSystem(8, new LaserCutter(3, 6, 4, 300, 60));
		$this->addFrontSystem(9, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addFrontSystem(10, new LightParticleBeamShip(1, 2, 1, 300, 120));
		$this->addFrontSystem(11, new CargoBay(2, 20));
		$this->addFrontSystem(12, new CargoBay(2, 20));

        $this->addAftSystem(13, new Thruster(3, 16, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 16, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 16, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(3, 16, 0, 2, 2));
		$this->addAftSystem(17, new LaserCutter(3, 6, 4, 120, 240));
		$this->addAftSystem(18, new LaserCutter(3, 6, 4, 120, 240));
		$this->addAftSystem(19, new CargoBay(2, 20));
		$this->addAftSystem(20, new JumpEngine(4, 20, 5, 50));

        $this->addLeftSystem(21, new LaserCutter(2, 6, 4, 240, 360));
		$this->addLeftSystem(22, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(23, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(24, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(25, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(26, new NexusBoltTorpedo(2, 5, 2, 240, 360));
        $this->addLeftSystem(27, new Thruster(3, 20, 0, 5, 3));
		$this->addLeftSystem(28, new CargoBay(2, 15));

        $this->addRightSystem(29, new LaserCutter(2, 6, 4, 0, 120));
		$this->addRightSystem(30, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(31, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(32, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(33, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(34, new NexusBoltTorpedo(2, 5, 2, 0, 120));
        $this->addRightSystem(35, new Thruster(3, 20, 0, 5, 4));
		$this->addRightSystem(36, new CargoBay(2, 15));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(37, new Structure(3, 60));
        $this->addAftSystem(38, new Structure(3, 60));
        $this->addLeftSystem(39, new Structure(3, 80));
        $this->addRightSystem(40, new Structure(3, 80));
        $this->addPrimarySystem(42, new Structure(3, 75));
		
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
					4 => "Thruster",
					6 => "Laser Cutter",
					8 => "Light Particle Beam",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Laser Cutter",
					10 => "Cargo Bay",
					12 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Laser Cutter",
					8 => "Light Particle Beam",
					10 => "Bolt Torpedo",
					12 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Laser Cutter",
					8 => "Light Particle Beam",
					10 => "Bolt Torpedo",
					12 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
