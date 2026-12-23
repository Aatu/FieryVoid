<?php declare(strict_types=1);
class ColonialMercuryClassAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 2300;
	$this->faction = "BSG Colonials";
        $this->phpclass = "ColonialMercuryClassAM";
        $this->imagePath = "img/ships/BSG/ColonialMercury.png";
        $this->shipClass = "Mercury Battlestar";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->limited = 10;
		$this->unofficial = true;

	    $this->notes = 'May only boost sensors by 2.';
		$this->notes .= '<br>Primary users: Colonial Fleet';
        $this->notes .= '<br>Python capable';

        $this->fighters = array("medium"=>36, "heavy"=>12, "superheavy"=>6);
		$this->customFighter = array("Python"=>12);

		$this->isd = 1948;

//        $this->notes .= '<br>Provides +5 Initiative for all friendly Colonial units';
        
        $this->forwardDefense = 19;
        $this->sideDefense = 21;
        
        $this->turncost = 1.75;
        $this->turndelaycost = 1.75;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 6;
        $this->iniativebonus = -10;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(60); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 60); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
        
        $this->addPrimarySystem(1, new Reactor(7, 45, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 35, 0, 0));
        $this->addPrimarySystem(3, new SWScanner(6, 18, 3, 6));
        $this->addPrimarySystem(4, new Engine(6, 32, 0, 12, 5));
        $this->addPrimarySystem(5, new ReloadRack(5, 9));
		$this->addPrimarySystem(6, new RapidGatling(5, 4, 1, 0, 360));
		$this->addPrimarySystem(7, new RapidGatling(5, 4, 1, 0, 360));
		$this->addPrimarySystem(8, new BSGMedBattery(5, 7, 4, 0, 360));
		$hyperdrive = new JumpEngine(6, 30, 8, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(9, $hyperdrive);

        $this->addFrontSystem(10, new Thruster(6, 30, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(6, 30, 0, 3, 1));
		$this->addFrontSystem(12, new Bulkhead(0, 6));
		$this->addFrontSystem(13, new Bulkhead(0, 6));
		$this->addFrontSystem(14, new BSGMainBattery(6, 9, 6, 270, 360));
		$this->addFrontSystem(15, new BSGMainBattery(6, 9, 6, 330, 30));
        $this->addFrontSystem(16, new BSGMainBattery(6, 9, 6, 0, 90));
        $this->addFrontSystem(17, new BSGMedBattery(6, 7, 4, 270, 360));
        $this->addFrontSystem(18, new BSGMedBattery(6, 7, 4, 300, 60));
        $this->addFrontSystem(19, new BSGMedBattery(6, 7, 4, 0, 90));
        $this->addFrontSystem(20, new AmmoMissileRackL(6, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(21, new EWNuclearTorpedo(5, 6, 3, 300, 60));

        $this->addAftSystem(22, new Thruster(6, 18, 0, 3, 2));
        $this->addAftSystem(23, new Thruster(6, 18, 0, 3, 2));
        $this->addAftSystem(24, new Thruster(6, 18, 0, 3, 2));
        $this->addAftSystem(25, new Thruster(6, 18, 0, 3, 2));
		$this->addAftSystem(26, new Bulkhead(0, 6));
		$this->addAftSystem(27, new Bulkhead(0, 6));
		$this->addAftSystem(28, new BSGMainBattery(6, 9, 6, 180, 270));
        $this->addAftSystem(29, new BSGMainBattery(6, 9, 6, 90, 180));
        $this->addAftSystem(30, new AmmoMissileRackS(6, 0, 0, 150, 210, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(31, new AmmoMissileRackS(6, 0, 0, 150, 210, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(32, new BSGMedBattery(6, 7, 4, 180, 270));
		$this->addAftSystem(33, new BSGMedBattery(6, 7, 4, 90, 180));

        $this->addLeftSystem(34, new Thruster(6, 18, 0, 3, 3));
        $this->addLeftSystem(35, new Thruster(6, 18, 0, 3, 3));
		$this->addLeftSystem(36, new Bulkhead(0, 6));
		$this->addLeftSystem(37, new Bulkhead(0, 6));
        $this->addLeftSystem(38, new BSGMainBattery(6, 9, 6, 210, 330));
        $this->addLeftSystem(39, new BSGMainBattery(6, 9, 6, 210, 330));
		$this->addLeftSystem(40, new BSGMedBattery(6, 7, 4, 210, 330));
		$this->addLeftSystem(41, new BSGMedBattery(6, 7, 4, 210, 330));
		$this->addLeftSystem(42, new BSGMedBattery(6, 7, 4, 210, 330));
        $this->addLeftSystem(43, new BSGFlakBattery(6, 6, 2, 180, 360));
        $this->addLeftSystem(44, new BSGFlakBattery(6, 6, 2, 180, 360));
        $this->addLeftSystem(45, new BSGFlakBattery(6, 6, 2, 180, 360));
		$this->addLeftSystem(46, new RapidGatling(6, 4, 1, 180, 360));
		$this->addLeftSystem(47, new RapidGatling(6, 4, 1, 180, 360));
		$this->addLeftSystem(48, new RapidGatling(6, 4, 1, 180, 360));
		$this->addLeftSystem(49, new RapidGatling(6, 4, 1, 180, 360));
		$this->addLeftSystem(50, new Hangar(6, 27));

        $this->addRightSystem(51, new Thruster(6, 18, 0, 3, 4));
        $this->addRightSystem(52, new Thruster(6, 18, 0, 3, 4));
		$this->addRightSystem(53, new Bulkhead(0, 6));
		$this->addRightSystem(54, new Bulkhead(0, 6));
        $this->addRightSystem(55, new BSGMainBattery(6, 9, 6, 30, 150));
        $this->addRightSystem(56, new BSGMainBattery(6, 9, 6, 30, 150));
		$this->addRightSystem(57, new BSGMedBattery(6, 7, 4, 30, 150));
		$this->addRightSystem(58, new BSGMedBattery(6, 7, 4, 30, 150));
		$this->addRightSystem(59, new BSGMedBattery(6, 7, 4, 30, 150));
        $this->addRightSystem(60, new BSGFlakBattery(6, 6, 2, 0, 180));
        $this->addRightSystem(61, new BSGFlakBattery(6, 6, 2, 0, 180));
        $this->addRightSystem(62, new BSGFlakBattery(6, 6, 2, 0, 180));
		$this->addRightSystem(63, new RapidGatling(6, 4, 1, 0, 180));
		$this->addRightSystem(64, new RapidGatling(6, 4, 1, 0, 180));
		$this->addRightSystem(65, new RapidGatling(6, 4, 1, 0, 180));
		$this->addRightSystem(66, new RapidGatling(6, 4, 1, 0, 180));
		$this->addRightSystem(67, new Hangar(6, 27));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(68, new Structure(7, 90));
        $this->addAftSystem(69, new Structure(6, 80));
        $this->addLeftSystem(70, new Structure(6, 100));
        $this->addRightSystem(71, new Structure(6, 100));
        $this->addPrimarySystem(73, new Structure(6, 80));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					9 => "Rapid Gatling Railgun",
					11 => "Hyperdrive",
					13 => "Scanner",
					15 => "Engine",
					16 => "Battery",
					17 => "Reload Rack",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					7 => "Main Battery",
					8 => "Class-L Missile Rack",
                    10 => "Battery",
					12 => "Nuclear Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Main Battery",
                    8 => "Class-S Missile Rack",
                    10 => "Battery",
					18 => "Structure",
					20 => "Primary",
			),

			3=> array(
					3 => "Thruster",
					5 => "Hangar",
					7 => "Main Battery",
					9 => "Battery",
                    11 => "Rapid Gatling Railgun",
					13 => "Flak Battery",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					5 => "Hangar",
					7 => "Main Battery",
					9 => "Battery",
                    11 => "Rapid Gatling Railgun",
					13 => "Flak Battery",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>