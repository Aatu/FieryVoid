<?php declare(strict_types=1);
class Righteous1894AM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 725;
		$this->faction = "Orieni Imperium";
        $this->phpclass = "Righteous1894AM";
        $this->imagePath = "img/ships/righteous.png";
        $this->shipClass = "Righteous Missile Support Ship (early)";
	    $this->variantOf = "Vigilant Combat Support Ship";	    
        $this->limited = 10;
        $this->occurence = "rare";
	    $this->isd = 1894;
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>12);
        $this->canvasSize = 200;
		
        $this->forwardDefense = 17;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        
		
		        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(188); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 188); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C        
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_KK';//add enhancement options for other missiles - Class-KK               
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
		//By the Book Orieni should have access to missie types: KK, B, A, H, L, C
		
		
        
        $this->addPrimarySystem(1, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 25, 5, 6));
        $this->addPrimarySystem(4, new Engine(5, 25, 0, 9, 4));
        $this->addPrimarySystem(5, new Hangar(4, 14));
        $this->addPrimarySystem(6, new JumpEngine(5, 30, 6, 25));
        $this->addPrimarySystem(7, new ReloadRack(6, 9, 0, 0));
		$this->addPrimarySystem(8, new AmmoMissileRackSO(5, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        
		$this->addFrontSystem(9, new AmmoMissileRackSO(5, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(10, new AmmoMissileRackSO(5, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(11, new AmmoMissileRackSO(5, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(12, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(13, new Thruster(3, 12, 0, 3, 1));
        $this->addFrontSystem(14, new Thruster(3, 12, 0, 3, 1));
	    
        $this->addAftSystem(15, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(16, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(17, new Thruster(2, 15, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(2, 15, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(2, 15, 0, 3, 2));
		
		$this->addLeftSystem(20, new AmmoMissileRackSO(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(21, new AmmoMissileRackSO(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(22, new AmmoMissileRackSO(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(23, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(24, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(25, new Thruster(4, 20, 0, 6, 3));
	    
		$this->addRightSystem(26, new AmmoMissileRackSO(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(27, new AmmoMissileRackSO(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(28, new AmmoMissileRackSO(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(29, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(30, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(31, new Thruster(4, 20, 0, 6, 4));
	    
		//structures
        $this->addFrontSystem(32, new Structure(4, 48));
        $this->addAftSystem(33, new Structure(4, 44));
        $this->addLeftSystem(34, new Structure(4, 45));
        $this->addRightSystem(35, new Structure(4, 45));
        $this->addPrimarySystem(37, new Structure(5, 56));
	    
	//d20 hit chart
	$this->hitChart = array(
		
		//PRIMARY
		0=> array( 
			7 => "Structure",
			8 => "Class-SO Missile Rack",
			10 => "Jump Engine",
			12 => "Scanner",
			14 => "Engine",
			16 => "Reload Rack",
			18 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		//Forward
		1=> array(
			5 => "Thruster",
			9 => "Class-SO Missile Rack",
			10 => "Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
		//Aft
		2=> array(
			6 => "Thruster",
			9 => "Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
		//Port
		3=> array(
			4 => "Thruster",
			6 => "Gatling Railgun",
			11 => "Class-SO Missile Rack",
			18 => "Structure",
			20 => "Primary",
		),
		//Starboard
		4=> array(
			4 => "Thruster",
			6 => "Gatling Railgun",
			11 => "Class-SO Missile Rack",
			18 => "Structure",
			20 => "Primary",
		),
	);
	    
	    
    }
}
?>
