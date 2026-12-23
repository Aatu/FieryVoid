<?php declare(strict_types=1);
class Paragon2003AM extends BaseShip{
    /*Paragon Strike Force Command Ship, variant ISD 1782; WoCR*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1050;
		$this->faction = "Orieni Imperium";
        $this->phpclass = "Paragon2003AM";
        $this->imagePath = "img/ships/prophet.png";
        $this->canvasSize = 280;
        $this->shipClass = "Paragon Strike Force Command Ship (2003)";
        $this->variantOf = "Prophet Command Ship";
	    $this->isd = 2003;
        $this->occurence = "rare";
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
        $ammoMagazine = new AmmoMagazine(72); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 72); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C        
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_KK';//add enhancement options for other missiles - Class-KK               
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
		//By the Book Orieni should have access to missie types: KK, B, A, H, L, C
		
		
        $this->addPrimarySystem(1, new Reactor(5, 42, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 30, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 30, 5, 8));
        $this->addPrimarySystem(4, new Engine(5, 30, 0, 8, 4));
        $this->addPrimarySystem(5, new Hangar(5, 37, 12));
        $this->addPrimarySystem(6, new JumpEngine(5, 40, 6, 25));
        $this->addPrimarySystem(7, new HKControlNodeOrieni(5, 24, 3, 3));
        $this->addPrimarySystem(8, new HeavyLaserLance(4, 6, 4, 0, 360));
        $this->addPrimarySystem(9, new HeavyLaserLance(4, 6, 4, 0, 360));
		$this->addPrimarySystem(10, new AmmoMissileRackSO(5, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
      
        $this->addFrontSystem(11, new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(12, new Thruster(3, 15, 0, 2, 1));
        $this->addFrontSystem(13, new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(14, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(15, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(16, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(17, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(18, new HeavyGausscannon(3, 10, 4, 270, 90));
        $this->addFrontSystem(19, new HeavyGausscannon(3, 10, 4, 270, 90));
		$this->addFrontSystem(20, new AmmoMissileRackSO(5, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(21, new AmmoMissileRackSO(5, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addAftSystem(22, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(23, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(24, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(25, new Thruster(3, 15, 0, 2, 2));
        $this->addAftSystem(26, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(27, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(28, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(29, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(30, new HeavyGausscannon(2, 10, 4, 90, 270));
        $this->addAftSystem(31, new HeavyGausscannon(2, 10, 4, 90, 270));
		$this->addAftSystem(32, new AmmoMissileRackSO(5, 0, 0, 90, 270, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addLeftSystem(33, new Thruster(4, 25, 0, 6, 3));
        $this->addLeftSystem(34, new HeavyLaserLance(3, 6, 4, 180, 360));
        $this->addLeftSystem(35, new HeavyLaserLance(3, 6, 4, 180, 360));
        $this->addLeftSystem(36, new HeavyGausscannon(3, 10, 4, 180, 360));
        $this->addLeftSystem(37, new HeavyGausscannon(3, 10, 4, 180, 360));
        $this->addLeftSystem(38, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(39, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(40, new OrieniGatlingRG(1, 4, 1, 180, 360));
		$this->addLeftSystem(41, new AmmoMissileRackSO(5, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addRightSystem(42, new Thruster(4, 25, 0, 6, 4));
        $this->addRightSystem(43, new HeavyLaserLance(3, 6, 4, 0, 180));
        $this->addRightSystem(44, new HeavyLaserLance(3, 6, 4, 0, 180));
        $this->addRightSystem(45, new HeavyGausscannon(3, 10, 4, 0, 180));
        $this->addRightSystem(46, new HeavyGausscannon(3, 10, 4, 0, 180));
        $this->addRightSystem(47, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(48, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(49, new OrieniGatlingRG(1, 4, 1, 0, 180));
		$this->addRightSystem(50, new AmmoMissileRackSO(5, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base


		//structures
        $this->addFrontSystem(51, new Structure(4, 60));
        $this->addAftSystem(52, new Structure(4, 60));
        $this->addLeftSystem(53, new Structure(4, 68));
        $this->addRightSystem(54, new Structure(4, 68));
        $this->addPrimarySystem(56, new Structure(5, 60));

	//d20 hit chart
	$this->hitChart = array(
		
		//PRIMARY
		0=> array( 
			6 => "Structure",
			7 => "Heavy Laser Lance",
			8 => "Class-SO Missile Rack",
			10 => "Jump Engine",
			12 => "Scanner",
			14 => "Engine",
			16 => "Hangar",
			18 => "HK Control Node",
			19 => "Reactor",
			20 => "C&C",
		),
		//Forward
		1=> array(
			4 => "Thruster",
			6 => "Class-SO Missile Rack",
			9 => "Heavy Gauss Cannon",
			11 => "Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
		//Aft
		2=> array(
			5 => "Thruster",
			6 => "Class-SO Missile Rack",
			9 => "Heavy Gauss Cannon",
			11 => "Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
		//Port
		3=> array(
			3 => "Thruster",
			5 => "Heavy Laser Lance",
			8 => "Heavy Gauss Cannon",
			9 => "Class-SO Missile Rack",
			11 => "Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
		//Starboard
		4=> array(
			3 => "Thruster",
			5 => "Heavy Laser Lance",
			8 => "Heavy Gauss Cannon",
			9 => "Class-SO Missile Rack",
			11 => "Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
	);


    }
}
?>
        