<?php declare(strict_types=1);
class VelraxLightCarrierRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 430;
	$this->faction = "Nexus Velrax Republic";
        $this->phpclass = "VelraxLightCarrierRefit";
        $this->imagePath = "img/ships/Nexus/VelraxResskar2.png";
        $this->shipClass = "Resskar Light Carrier (2105)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 170; //img has 200px per side
		$this->limited = 33;
		$this->unofficial = true;

        $this->fighters = array("light"=>12, "heavy"=>6);

		$this->isd = 2105;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 0.75;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 8, 4));
		$this->addPrimarySystem(4, new Hangar(2, 4, 2));
   
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(7, new DualIonBolter(2, 4, 4, 240, 60));
        $this->addFrontSystem(8, new NexusStreakInterceptor(3, 4, 1, 240, 120));
        $this->addFrontSystem(9, new DualIonBolter(2, 4, 4, 300, 120));

        $this->addAftSystem(10, new Thruster(3, 12, 0, 4, 2));
		$this->addAftSystem(11, new Hangar(2, 6, 6, 3));
        $this->addAftSystem(12, new Thruster(3, 12, 0, 4, 2));
		$this->addAftSystem(13, new JumpEngine(4, 20, 6, 35));

		$this->addLeftSystem(14, new PlasmaWaveTorpedo(3, 7, 4, 300, 60));
        $this->addLeftSystem(15, new DualIonBolter(2, 4, 4, 120, 300));
        $this->addLeftSystem(16, new Thruster(3, 12, 0, 4, 3));
		$this->addLeftSystem(17, new Hangar(2, 7, 6, 3));

		$this->addRightSystem(18, new PlasmaWaveTorpedo(3, 7, 4, 300, 60));
        $this->addRightSystem(19, new DualIonBolter(2, 4, 4, 60, 240));
        $this->addRightSystem(20, new Thruster(3, 12, 0, 4, 4));
		$this->addRightSystem(21, new Hangar(2, 7, 6, 3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(4, 38));
        $this->addAftSystem(23, new Structure(3, 30));
        $this->addLeftSystem(24, new Structure(3, 30));
        $this->addRightSystem(25, new Structure(3, 30));
        $this->addPrimarySystem(27, new Structure(4, 40));
		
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
					6 => "Thruster",
					8 => "Dual Ion Bolter",
					10 => "Streak Interceptor",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Hangar",
					11 => "Jump Engine",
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
