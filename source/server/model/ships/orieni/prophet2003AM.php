<?php declare(strict_types=1);
class Prophet2003AM extends BaseShip{
    /*Orieni Prophet Command Ship, variant ISD 2003 (WoCR)*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 790;
		$this->faction = "Orieni Imperium";
        $this->phpclass = "Prophet2003AM";
        $this->imagePath = "img/ships/prophet.png";
        $this->canvasSize = 280;
        $this->shipClass = "Prophet Command Ship (2003)";
			$this->variantOf = "Prophet Command Ship";
	    $this->isd = 2003;
        $this->limited = 33;
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>12, "Hunter-Killers"=>18, "assault shuttles"=>6);
		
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
		
		
        
        $this->addPrimarySystem(1, new Reactor(5, 34, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 30, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 30, 4, 7));
        $this->addPrimarySystem(4, new Engine(5, 30, 0, 8, 4));
        $this->addPrimarySystem(5, new Hangar(5, 37, 12));
        $this->addPrimarySystem(6, new JumpEngine(5, 40, 6, 25));
        $this->addPrimarySystem(7, new HKControlNodeOrieni(5, 24, 3, 3));
        
		$this->addFrontSystem(8, new AmmoMissileRackSO(5, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(9, new AmmoMissileRackSO(5, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(10, new HeavyGausscannon(3, 10, 4, 270, 90));
        $this->addFrontSystem(11, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(12, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(13, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(14, new CargoBay(2, 25));
        $this->addFrontSystem(15, new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(16, new Thruster(3, 15, 0, 2, 1));
        $this->addFrontSystem(17, new Thruster(2, 15, 0, 2, 1));

        $this->addAftSystem(18, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(19, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(20, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(21, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(22, new CargoBay(2, 25));
		$this->addAftSystem(23, new AmmoMissileRackSO(5, 0, 0, 90, 270, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(24, new HeavyGausscannon(2, 10, 4, 90, 270));
        $this->addAftSystem(25, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(26, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(27, new OrieniGatlingRG(1, 4, 1, 60, 300));
		
		$this->addLeftSystem(28, new AmmoMissileRackSO(5, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(29, new HeavyGausscannon(3, 10, 4, 180, 360));
        $this->addLeftSystem(30, new HeavyLaserLance(3, 6, 4, 180, 360));
        $this->addLeftSystem(31, new HeavyLaserLance(3, 6, 4, 180, 360));
        $this->addLeftSystem(32, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(33, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(34, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(35, new CargoBay(2, 25));
        $this->addLeftSystem(36, new Thruster(4, 25, 0, 6, 3));

		$this->addRightSystem(37, new AmmoMissileRackSO(5, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(38, new HeavyGausscannon(3, 10, 4, 0, 180));
        $this->addRightSystem(39, new HeavyLaserLance(3, 6, 4, 0, 180));
        $this->addRightSystem(40, new HeavyLaserLance(3, 6, 4, 0, 180));
        $this->addRightSystem(41, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(42, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(43, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(44, new CargoBay(2, 25));
        $this->addRightSystem(45, new Thruster(4, 25, 0, 6, 4));

		//structures
        $this->addFrontSystem(46, new Structure(4, 60));
        $this->addAftSystem(47, new Structure(4, 60));
        $this->addLeftSystem(48, new Structure(4, 68));
        $this->addRightSystem(49, new Structure(4, 68));
        $this->addPrimarySystem(51, new Structure(5, 60));
        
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
			5 => "Class-SO Missile Rack",
			7 => "Heavy Gauss Cannon",
			9 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Aft
		2=> array(
			5 => "Thruster",
			6 => "Class-SO Missile Rack",
			8 => "Heavy Gauss Cannon",
			10 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Port
		3=> array(
			3 => "Thruster",
			5 => "Heavy Laser Lance",
			7 => "Heavy Gauss Cannon",
			8 => "Class-SO Missile Rack",
			10 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Starboard
		4=> array(
			3 => "Thruster",
			5 => "Heavy Laser Lance",
			7 => "Heavy Gauss Cannon",
			8 => "Class-SO Missile Rack",
			10 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
	);
        
        
    }

}



?>