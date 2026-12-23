<?php declare(strict_types=1);
class VelraxEarlyCarrier extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 400;
	$this->faction = "Nexus Velrax Republic (early)";
        $this->phpclass = "VelraxEarlyCarrier";
        $this->imagePath = "img/ships/Nexus/VelraxDraskar.png";
        $this->shipClass = "Draskar Early Carrier";
        $this->shipSizeClass = 3;
		$this->canvasSize = 170; //img has 200px per side
//		$this->limited = 33;
		$this->unofficial = true;

        $this->fighters = array("light"=>12, "heavy"=>6);

		$this->isd = 2022;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 0.75;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 4, 5));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 6, 4));
		$this->addPrimarySystem(4, new Hangar(2, 10, 6));
   
        $this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new NexusTwinIonGun(2, 4, 4, 240, 60));
        $this->addFrontSystem(8, new NexusTwinIonGun(2, 4, 4, 300, 120));

        $this->addAftSystem(9, new Thruster(3, 14, 0, 3, 2));
        $this->addAftSystem(10, new Thruster(3, 14, 0, 3, 2));
        $this->addAftSystem(11, new NexusTwinIonGun(2, 4, 4, 90, 270));
		$this->addAftSystem(12, new NexusDartInterceptor(2, 4, 1, 120, 300));
		$this->addAftSystem(13, new NexusDartInterceptor(2, 4, 1, 60, 240));
        $this->addAftSystem(14, new NexusTwinIonGun(2, 4, 4, 90, 270));

        $this->addLeftSystem(15, new PlasmaWaveTorpedo(2, 7, 4, 300, 60));
        $this->addLeftSystem(16, new NexusDartInterceptor(2, 4, 1, 240, 60));
        $this->addLeftSystem(17, new NexusTwinIonGun(2, 4, 4, 180, 360));
        $this->addLeftSystem(18, new Thruster(3, 12, 0, 4, 3));
		$this->addLeftSystem(19, new Hangar(2, 6, 6, 3));

        $this->addRightSystem(20, new PlasmaWaveTorpedo(2, 7, 4, 300, 60));
        $this->addRightSystem(21, new NexusDartInterceptor(2, 4, 1, 300, 120));
        $this->addRightSystem(22, new NexusTwinIonGun(2, 4, 4, 0, 180));
        $this->addRightSystem(23, new Thruster(3, 12, 0, 4, 4));
		$this->addRightSystem(24, new Hangar(2, 6, 6, 3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure(3, 42));
        $this->addAftSystem(26, new Structure(3, 40));
        $this->addLeftSystem(27, new Structure(3, 40));
        $this->addRightSystem(28, new Structure(3, 40));
        $this->addPrimarySystem(30, new Structure(3, 40));
		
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
					8 => "Twin Ion Gun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Dart Interceptor",
					10 => "Twin Ion Gun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Plasma Wave",
					8 => "Dart Interceptor",
					10 => "Twin Ion Gun",
					12 => "Hangar",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Plasma Wave",
					8 => "Dart Interceptor",
					10 => "Twin Ion Gun",
					12 => "Hangar",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
