<?php declare(strict_types=1);
class Vigilant1704HKAM extends BaseShip{
    /*Orieni Vigilant Combat Support Ship, variant ISD 1704 (WoCR)*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 755;
		$this->faction = "Orieni Imperium";
        $this->phpclass = "Vigilant1704HKAM";
        $this->imagePath = "img/ships/vigilant.png";
        $this->shipClass = "Vigilant Hunter-Killer Support Ship (Early)";
        $this->variantOf = "Vigilant Combat Support Ship";
	    $this->isd = 1704;
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>6, "Hunter-Killers"=>6);
        $this->canvasSize = 200;
		$this->customFighter = array("Hunter-Killer"=>6);          
		
        $this->forwardDefense = 17;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->limited = 10;
		
		
		        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(96); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 96); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
  //      $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C        
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		$this->enhancementOptionsEnabled[] = 'AMMO_KK';               
  //      $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
		//By the Book Orieni should have access to missie types: KK, B, A, H, L, C, but L and C not available until 2005 so disabled on these older ships.
		
		
        
        $this->addPrimarySystem(1, new Reactor(5, 20, 0, 4));
        $this->addPrimarySystem(2, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 25, 5, 6));//+4 minesweeping bonus
        $this->addPrimarySystem(4, new Engine(5, 25, 0, 9, 4));
        $this->addPrimarySystem(5, new Hangar(4, 14, 6, 0, 'fighters', array(), false, array('HkShiningLight', 'HkShiningStar', 'Templar', 'HighTemplar')));
        $this->addPrimarySystem(6, new JumpEngine(5, 30, 6, 25));
        $this->addPrimarySystem(7, new HKControlNodeOrieni(5, 12, 1, 1));
		$this->addPrimarySystem(8, new AmmoMissileRackSO(5, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(9, new ReloadRack(6, 9));
        
        $this->addFrontSystem(10, new Thruster(3, 12, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(3, 12, 0, 3, 1));
        $this->addFrontSystem(12, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(13, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(14, new OrieniGatlingRG(1, 4, 1, 240, 120));
		$this->addFrontSystem(15, new AmmoMissileRackSO(5, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(16, new AmmoMissileRackSO(5, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addAftSystem(17, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(18, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(19, new Thruster(2, 15, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(2, 15, 0, 3, 2));
        $this->addAftSystem(21, new Thruster(2, 15, 0, 3, 2));
		
        $this->addLeftSystem(22, new Thruster(4, 20, 0, 6, 3));
        $this->addLeftSystem(23, new CargoBay(2, 25));
        $this->addLeftSystem(24, new CargoBay(2, 25));
        $this->addLeftSystem(25, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(26, new OrieniGatlingRG(1, 4, 1, 180, 360));

        $this->addRightSystem(27, new Thruster(4, 20, 0, 6, 4));
        $this->addRightSystem(28, new CargoBay(2, 25));
        $this->addRightSystem(29, new CargoBay(2, 25));
        $this->addRightSystem(30, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(31, new OrieniGatlingRG(1, 4, 1, 0, 180));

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
			15 => "Reload Rack",
			17 => "Hangar",
			18 => "HK Control Node",
			19 => "Reactor",
			20 => "C&C",
		),

		//Forward
		1=> array(
			4 => "Thruster",
			8 => "Class-SO Missile Rack",
			11 => "Gatling Railgun",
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
			11 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),

		//Starboard
		4=> array(
			4 => "Thruster",
			6 => "Gatling Railgun",
			11 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),

	);

        
    }
}
?>
