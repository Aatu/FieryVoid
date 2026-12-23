<?php declare(strict_types=1);
class ColonialJupiterClassAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1500;
	$this->faction = "BSG Colonials";
        $this->phpclass = "ColonialJupiterClassAM";
        $this->imagePath = "img/ships/BSG/ColonialBattlestar.png";
        $this->shipClass = "Jupiter Battlestar";
        $this->shipSizeClass = 3;
		$this->canvasSize = 180; //img has 200px per side
		$this->limited = 33;
		$this->unofficial = true;

        $this->fighters = array("medium"=>24, "heavy"=>6, "superheavy"=>6);
		$this->customFighter = array("Python"=>6);

		$this->notes = 'Primary users: Colonial Fleet';
        $this->notes .= '<br>Python capable';
		$this->isd = 1948;
        
        $this->forwardDefense = 17;
        $this->sideDefense = 19;
        
        $this->turncost = 1.25;
        $this->turndelaycost = 1.25;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 6;
        $this->iniativebonus = -5;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(80); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 80); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
        
        $this->addPrimarySystem(1, new Reactor(6, 40, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 30, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 14, 3, 6));
        $this->addPrimarySystem(4, new Engine(5, 28, 0, 12, 5));
        $this->addPrimarySystem(5, new ReloadRack(5, 9));
		$this->addPrimarySystem(6, new BSGFlakBattery(5, 6, 2, 0, 360));
		$this->addPrimarySystem(7, new BSGFlakBattery(5, 6, 2, 0, 360));
//		$this->addPrimarySystem(new Bulkhead(0, 6));
//      $this->addPrimarySystem(new Bulkhead(0, 6));
//		$this->addPrimarySystem(new Thruster(5, 24, 0, 4, 2));
		$hyperdrive = new JumpEngine(6, 30, 8, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(8, $hyperdrive);
   
        $this->addFrontSystem(9, new Thruster(6, 20, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(6, 20, 0, 3, 1));
		$this->addFrontSystem(11, new Bulkhead(0, 6));
		$this->addFrontSystem(12, new Bulkhead(0, 6));
		$this->addFrontSystem(13, new BSGMainBattery(6, 9, 6, 300, 360));
		$this->addFrontSystem(14, new BSGMainBattery(6, 9, 6, 0, 60));
        $this->addFrontSystem(15, new AmmoMissileRackL(6, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(16, new AmmoMissileRackL(6, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(17, new RapidGatling(6, 4, 1, 270, 90));
        $this->addFrontSystem(18, new RapidGatling(6, 4, 1, 270, 90));

        $this->addAftSystem(19, new Thruster(6, 18, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(6, 18, 0, 3, 2));
        $this->addAftSystem(21, new Thruster(6, 18, 0, 3, 2));
        $this->addAftSystem(22, new Thruster(6, 18, 0, 3, 2));
		$this->addAftSystem(23, new Bulkhead(0, 6));
		$this->addAftSystem(24, new Bulkhead(0, 6));
        $this->addAftSystem(25, new BSGMainBattery(6, 9, 6, 180, 240));
		$this->addAftSystem(26, new BSGMainBattery(6, 9, 6, 120, 180));
        $this->addAftSystem(27, new AmmoMissileRackL(6, 0, 0, 180, 270, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(28, new AmmoMissileRackL(6, 0, 0, 90, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(29, new RapidGatling(6, 4, 1, 90, 270));
		$this->addAftSystem(30, new RapidGatling(6, 4, 1, 90, 270));

        $this->addLeftSystem(31, new Thruster(6, 18, 0, 3, 3));
        $this->addLeftSystem(32, new Thruster(6, 18, 0, 3, 3));
		$this->addLeftSystem(33, new Bulkhead(0, 6));
		$this->addLeftSystem(34, new Bulkhead(0, 6));
        $this->addLeftSystem(35, new BSGMainBattery(6, 9, 6, 210, 330));
        $this->addLeftSystem(36, new BSGMainBattery(6, 9, 6, 210, 330));
        $this->addLeftSystem(37, new BSGFlakBattery(6, 6, 2, 180, 360));
        $this->addLeftSystem(38, new BSGFlakBattery(6, 6, 2, 180, 360));
		$this->addLeftSystem(39, new BSGMedBattery(6, 7, 4, 180, 360));
		$this->addLeftSystem(40, new BSGMedBattery(6, 7, 4, 180, 360));
		$this->addLeftSystem(41, new RapidGatling(6, 4, 1, 210, 330));
		$this->addLeftSystem(42, new RapidGatling(6, 4, 1, 210, 330));
		$this->addLeftSystem(43, new RapidGatling(6, 4, 1, 210, 330));
		$this->addLeftSystem(44, new Hangar(6, 18));

        $this->addRightSystem(45, new Thruster(6, 18, 0, 3, 4));
        $this->addRightSystem(46, new Thruster(6, 18, 0, 3, 4));
		$this->addRightSystem(47, new Bulkhead(0, 6));
		$this->addRightSystem(48, new Bulkhead(0, 6));
        $this->addRightSystem(49, new BSGMainBattery(6, 9, 6, 30, 150));
        $this->addRightSystem(50, new BSGMainBattery(6, 9, 6, 30, 150));
        $this->addRightSystem(51, new BSGFlakBattery(6, 6, 2, 0, 180));
        $this->addRightSystem(52, new BSGFlakBattery(6, 6, 2, 0, 180));
		$this->addRightSystem(53, new BSGMedBattery(6, 7, 4, 0, 180));
		$this->addRightSystem(54, new BSGMedBattery(6, 7, 4, 0, 180));
		$this->addRightSystem(55, new RapidGatling(6, 4, 1, 30, 150));
		$this->addRightSystem(56, new RapidGatling(6, 4, 1, 30, 150));
		$this->addRightSystem(57, new RapidGatling(6, 4, 1, 30, 150));
		$this->addRightSystem(58, new Hangar(6, 18));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(59, new Structure(6, 80));
        $this->addAftSystem(60, new Structure(6, 70));
        $this->addLeftSystem(61, new Structure(6, 90));
        $this->addRightSystem(62, new Structure(6, 90));
        $this->addPrimarySystem(64, new Structure(6, 70));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Hyperdrive",
					14 => "Scanner",
					15 => "Engine",
					16 => "Flak Battery",
					17 => "Reload Rack",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					7 => "Main Battery",
					9 => "Class-L Missile Rack",
                    10 => "Rapid Gatling Railgun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Main Battery",
					9 => "Class-L Missile Rack",
                    10 => "Rapid Gatling Railgun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					5 => "Hangar",
					7 => "Main Battery",
					9 => "Battery",
					10 => "Flak Battery",
                    12 => "Rapid Gatling Railgun",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					5 => "Hangar",
					7 => "Main Battery",
					9 => "Battery",
					10 => "Flak Battery",
                    12 => "Rapid Gatling Railgun",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>