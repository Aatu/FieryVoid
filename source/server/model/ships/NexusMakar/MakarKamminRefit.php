<?php declare(strict_types=1);
class MakarKamminRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 630;
	$this->faction = "Nexus Makar Federation";
        $this->phpclass = "MakarKamminRefit";
        $this->imagePath = "img/ships/Nexus/makar_pycirin2.png";
        $this->shipClass = "Kammin Jumpcruiser (2108)";
			$this->variantOf = "Pycirin Heavy Cruiser (2108)";
			$this->occurence = "rare";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; 
		$this->unofficial = true;

		$this->isd = 2108;

        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 24, 0, 0));
 		$this->addPrimarySystem(2, new Scanner(4, 16, 5, 6));
		$this->addPrimarySystem(3, new Hangar(2, 4, 4));
        $this->addPrimarySystem(4, new Engine(4, 20, 0, 10, 4));
		
        $this->addFrontSystem(5, new Thruster(4, 14, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(4, 14, 0, 4, 1));
		$this->addFrontSystem(7, new NexusLightXRayLaser(2, 3, 1, 270, 90));
		$this->addFrontSystem(8, new NexusXRayLaser(3, 5, 2, 300, 60));
		$this->addFrontSystem(9, new NexusRAMLauncher(3, 8, 4, 300, 60));
		$this->addFrontSystem(10, new NexusXRayLaser(3, 5, 2, 300, 60));
		$this->addFrontSystem(11, new NexusLightXRayLaser(2, 3, 1, 270, 90));

        $this->addAftSystem(12, new Thruster(3, 16, 0, 5, 2));
        $this->addAftSystem(13, new Thruster(3, 16, 0, 5, 2));
		$this->addAftSystem(14, new CargoBay(3, 10));
		$this->addAftSystem(15, new NexusLightXRayLaser(2, 3, 1, 180, 360));
		$this->addAftSystem(16, new NexusXRayLaser(3, 5, 2, 180, 300));
		$this->addAftSystem(17, new JumpEngine(3, 20, 4, 35));
		$this->addAftSystem(18, new NexusXRayLaser(3, 5, 2, 60, 180));
		$this->addAftSystem(19, new NexusLightXRayLaser(2, 3, 1, 0, 180));
		$this->addAftSystem(20, new CargoBay(3, 10));

		$this->addLeftSystem(21, new NexusLightXRayLaser(2, 3, 1, 180, 360));
		$this->addLeftSystem(22, new NexusRAMLauncher(3, 8, 4, 240, 360));
        $this->addLeftSystem(23, new Thruster(3, 15, 0, 5, 3));

		$this->addRightSystem(24, new NexusLightXRayLaser(2, 3, 1, 0, 180));
		$this->addRightSystem(25, new NexusRAMLauncher(3, 8, 4, 0, 120));
        $this->addRightSystem(26, new Thruster(3, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(4, 48));
        $this->addAftSystem(28, new Structure(4, 48));
        $this->addLeftSystem(29, new Structure(4, 48));
        $this->addRightSystem(30, new Structure(4, 48));
        $this->addPrimarySystem(32, new Structure(4, 48));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Light X-Ray Laser",
					8 => "X-Ray Laser",
					10 => "RAM Launcher",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					4 => "Thruster",
					5 => "Cargo Bay",
					7 => "Light X-Ray Laser",
					9 => "X-Ray Laser",
					11 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "RAM Launcher",
					9 => "Light X-Ray Laser",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "RAM Launcher",
					9 => "Light X-Ray Laser",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
