<?php declare(strict_types=1);
class VelraxFleetCarrierRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 650;
	$this->faction = "Nexus Velrax Republic";
        $this->phpclass = "VelraxFleetCarrierRefit";
        $this->imagePath = "img/ships/Nexus/velraxNaresh2.png";
        $this->shipClass = "Naresh Fleet Carrier (2107)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 170; //img has 200px per side
		$this->limited = 33;
		$this->unofficial = true;

        $this->fighters = array("light"=>24, "heavy"=>24);

		$this->isd = 2107;
        
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 8, 4));
		$this->addPrimarySystem(4, new Hangar(2, 18, 12));
   
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new NexusStreakInterceptor(3, 4, 1, 240, 60));
        $this->addFrontSystem(8, new DualIonBolter(2, 4, 4, 270, 90));
		$this->addFrontSystem(9, new PlasmaWaveTorpedo(3, 7, 4, 300, 60));
        $this->addFrontSystem(10, new DualIonBolter(2, 4, 4, 270, 90));
        $this->addFrontSystem(11, new NexusStreakInterceptor(3, 4, 1, 300, 120));

        $this->addAftSystem(12, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 9, 0, 2, 2));
		$this->addAftSystem(16, new JumpEngine(4, 20, 6, 35));
        $this->addAftSystem(17, new DualIonBolter(2, 4, 4, 120, 300));
        $this->addAftSystem(18, new NexusStreakInterceptor(3, 4, 1, 120, 300));
        $this->addAftSystem(19, new NexusStreakInterceptor(3, 4, 1, 60, 240));
        $this->addAftSystem(20, new DualIonBolter(2, 4, 4, 60, 240));

		$this->addLeftSystem(21, new PlasmaWaveTorpedo(3, 7, 4, 240, 360));
        $this->addLeftSystem(22, new DualIonBolter(2, 4, 4, 180, 360));
        $this->addLeftSystem(23, new Thruster(3, 12, 0, 4, 3));
		$this->addLeftSystem(24, new Hangar(2, 7, 6, 3));
		$this->addLeftSystem(25, new Hangar(2, 7, 6, 3));
		$this->addLeftSystem(26, new Hangar(2, 7, 6, 3));

		$this->addRightSystem(27, new PlasmaWaveTorpedo(3, 7, 4, 0, 120));
        $this->addRightSystem(28, new DualIonBolter(2, 4, 4, 0, 180));
        $this->addRightSystem(29, new Thruster(3, 12, 0, 4, 4));
		$this->addRightSystem(30, new Hangar(2, 7, 6, 3));
		$this->addRightSystem(31, new Hangar(2, 7, 6, 3));
		$this->addRightSystem(32, new Hangar(2, 7, 6, 3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(33, new Structure(4, 56));
        $this->addAftSystem(34, new Structure(3, 50));
        $this->addLeftSystem(35, new Structure(4, 60));
        $this->addRightSystem(36, new Structure(4, 60));
        $this->addPrimarySystem(38, new Structure(4, 50));
		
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
					6 => "Plasma Wave",
					8 => "Streak Interceptor",
					10 => "Dual Ion Bolter",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Streak Interceptor",
					9 => "Dual Ion Bolter",
					12 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Dual Ion Bolter",
					9 => "Plasma Wave",
					12 => "Hangar",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Dual Ion Bolter",
					9 => "Plasma Wave",
					12 => "Hangar",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
