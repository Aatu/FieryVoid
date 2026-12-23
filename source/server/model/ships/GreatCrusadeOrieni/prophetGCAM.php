<?php declare(strict_types=1);
class prophetGCAM extends BaseShip{
    /*Orieni Prophet Command Ship, Great Crusade*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1150;
		$this->faction = "Great Crusade Orieni Imperium";
        $this->phpclass = "prophetGCAM";
        $this->imagePath = "img/ships/GCprophet.png";
        $this->canvasSize = 240;
        $this->shipClass = "Prophet Command Ship (2240)";
	    $this->isd = 2240;
        $this->limited = 33;
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>12, "medium"=>18, "assault shuttles"=>6);

		$this->unofficial = true;
		
        $this->forwardDefense = 19;
        $this->sideDefense = 19;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 6;
        $this->rollcost = 4;
        $this->pivotcost = 3;
		
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(60); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 60); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C        
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_KK';//add enhancement options for other missiles - Class-KK               
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
		//By the Book Orieni should have access to missie types: KK, B, A, H, L, C
        
        $this->addPrimarySystem(1, new Reactor(5, 42, 0, 0));
//        $this->addPrimarySystem(new CnC(6, 30, 0, 0));
		$this->addPrimarySystem(2, new FlagBridge(6, 30, 0, 1, 'Orieni Command Bonus', 5,  true, true, true, false, array("Great Crusade Orieni Imperium", "Orieni Imperium")));
        $this->addPrimarySystem(3, new Scanner(5, 30, 4, 8));
        $this->addPrimarySystem(4, new Engine(5, 30, 0, 8, 4));
        $this->addPrimarySystem(5, new Hangar(5, 38, 12));
        $this->addPrimarySystem(6, new JumpEngine(5, 40, 6, 25));
        $this->addPrimarySystem(7, new HKControlNodeOrieni(5, 24, 3, 3));
        
		$this->addFrontSystem(8, new AmmoMissileRackL(5, 6, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(9, new AmmoMissileRackL(5, 6, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(10, new HeavyGaussRifle(4, 12, 5, 270, 90));
        $this->addFrontSystem(11, new ImpRapidGatling(2, 4, 2, 240, 120));
        $this->addFrontSystem(12, new ImpRapidGatling(2, 4, 2, 240, 120));
        $this->addFrontSystem(13, new ImpRapidGatling(2, 4, 2, 240, 120));
        $this->addFrontSystem(14, new CargoBay(2, 25));
        $this->addFrontSystem(15, new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(16, new Thruster(3, 15, 0, 2, 1));
        $this->addFrontSystem(17, new Thruster(2, 15, 0, 2, 1));

        $this->addAftSystem(18, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(19, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(20, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(21, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(22, new CargoBay(2, 25));
		$this->addAftSystem(23, new AmmoMissileRackL(5, 6, 0, 90, 270, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(24, new HeavyGaussRifle(4, 12, 5, 90, 270));
        $this->addAftSystem(25, new ImpRapidGatling(2, 4, 2, 60, 300));
        $this->addAftSystem(26, new ImpRapidGatling(2, 4, 2, 60, 300));
        $this->addAftSystem(27, new ImpRapidGatling(2, 4, 2, 60, 300));
		
		$this->addLeftSystem(28, new AmmoMissileRackL(5, 6, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(29, new HeavyGaussRifle(4, 12, 5, 180, 360));
        $this->addLeftSystem(30, new WarLance(3, 9, 6, 180, 360));
        $this->addLeftSystem(31, new WarLance(3, 9, 6, 180, 360));
        $this->addLeftSystem(32, new ImpRapidGatling(2, 4, 2, 180, 360));
        $this->addLeftSystem(33, new ImpRapidGatling(2, 4, 2, 180, 360));
        $this->addLeftSystem(34, new ImpRapidGatling(2, 4, 2, 180, 360));
        $this->addLeftSystem(35, new CargoBay(2, 25));
        $this->addLeftSystem(36, new Thruster(4, 25, 0, 6, 3));

		$this->addRightSystem(37, new AmmoMissileRackL(5, 6, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(38, new HeavyGaussRifle(4, 12, 5, 0, 180));
        $this->addRightSystem(39, new WarLance(3, 9, 6, 0, 180));
        $this->addRightSystem(40, new WarLance(3, 9, 6, 0, 180));
        $this->addRightSystem(41, new ImpRapidGatling(2, 4, 2, 0, 180));
        $this->addRightSystem(42, new ImpRapidGatling(2, 4, 2, 0, 180));
        $this->addRightSystem(43, new ImpRapidGatling(2, 4, 2, 0, 180));
        $this->addRightSystem(44, new CargoBay(2, 25));
        $this->addRightSystem(45, new Thruster(4, 25, 0, 6, 4));

		//structures
        $this->addFrontSystem(46, new Structure(6, 60));
        $this->addAftSystem(47, new Structure(5, 60));
        $this->addLeftSystem(48, new Structure(5, 68));
        $this->addRightSystem(49, new Structure(5, 68));
        $this->addPrimarySystem(51, new Structure(6, 60));
        
	//d20 hit chart
	$this->hitChart = array(
		
		//PRIMARY
		0=> array( 
			7 => "Structure",
			9 => "Jump Engine",
			11 => "Scanner",
			13 => "Engine",
			16 => "Hangar",
			18 => "HK Control Node",
			19 => "Reactor",
			20 => "C&C",
		),
		//Forward
		1=> array(
			3 => "Thruster",
			5 => "Class-L Missile Rack",
			7 => "Heavy Gauss Rifle",
			9 => "Improved Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Aft
		2=> array(
			5 => "Thruster",
			6 => "Class-L Missile Rack",
			8 => "Heavy Gauss Rifle",
			10 => "Improved Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Port
		3=> array(
			3 => "Thruster",
			5 => "War Lance",
			7 => "Heavy Gauss Rifle",
			8 => "Class-L Missile Rack",
			10 => "Improved Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Starboard
		4=> array(
			3 => "Thruster",
			5 => "War Lance",
			7 => "Heavy Gauss Rifle",
			8 => "Class-L Missile Rack",
			10 => "Improved Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
	);
        
        
    }

}



?>