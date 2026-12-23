<?php declare(strict_types=1);
class ColonialMinervaClassAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1100;
	$this->faction = "BSG Colonials";
        $this->phpclass = "ColonialMinervaClassAM";
        $this->imagePath = "img/ships/BSG/ColonialMinerva.png";
        $this->shipClass = "Minerva Battlestar";
        $this->shipSizeClass = 3;
		$this->canvasSize = 170; //img has 170px per side
//		$this->limited
		$this->unofficial = true;

        $this->fighters = array("medium"=>12, "superheavy"=>2);

		$this->notes = "Primary users: Colonial Fleet";
		$this->isd = 1935;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(60); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 60); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
        
        $this->addPrimarySystem(1, new Reactor(5, 27, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 9, 3, 6));
        $this->addPrimarySystem(4, new Engine(5, 20, 0, 10, 4));
        $this->addPrimarySystem(5, new ReloadRack(5, 9));
		$hyperdrive = new JumpEngine(5, 30, 8, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(6, $hyperdrive);
   
        $this->addFrontSystem(7, new Thruster(3, 15, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(3, 15, 0, 4, 1));
		$this->addFrontSystem(9, new Bulkhead(0, 5));
        $this->addFrontSystem(10, new BSGMainBattery(5, 9, 6, 300, 360));
        $this->addFrontSystem(11, new BSGMainBattery(5, 9, 6, 300, 360));
        $this->addFrontSystem(12, new BSGMainBattery(5, 9, 6, 0, 60));
        $this->addFrontSystem(13, new BSGMainBattery(5, 9, 6, 0, 60));
        $this->addFrontSystem(14, new AmmoMissileRackL(5, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
//		$this->addFrontSystem(new LMissileRack(5, 6, 0, 270, 360));
//        $this->addFrontSystem(new LMissileRack(5, 6, 0, 0, 90));

        $this->addAftSystem(15, new Thruster(4, 15, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(4, 15, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(4, 15, 0, 3, 2));
        $this->addAftSystem(18, new Bulkhead(0, 5));
        $this->addAftSystem(19, new BSGFlakBattery(5, 6, 2, 120, 240));
		$this->addAftSystem(20, new BSGFlakBattery(5, 6, 2, 120, 240));
    
        $this->addLeftSystem(21, new Thruster(5, 20, 0, 4, 3));
        $this->addLeftSystem(22, new BSGMainBattery(5, 9, 6, 240, 300));
        $this->addLeftSystem(23, new BSGFlakBattery(5, 6, 2, 210, 330));
        $this->addLeftSystem(24, new BSGFlakBattery(5, 6, 2, 210, 330));
        $this->addLeftSystem(25, new RapidGatling(5, 4, 1, 210, 330));
        $this->addLeftSystem(26, new RapidGatling(5, 4, 1, 210, 330));
//        $this->addLeftSystem(new SMissileRack(5, 6, 0, 210, 330));
        $this->addLeftSystem(27, new AmmoMissileRackS(5, 0, 0, 210, 330, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(28, new Hangar(5, 7));

        $this->addRightSystem(29, new Thruster(5, 20, 0, 4, 4));
        $this->addRightSystem(30, new BSGMainBattery(5, 9, 6, 60, 120));
        $this->addRightSystem(31, new BSGFlakBattery(5, 6, 2, 30, 150));
        $this->addRightSystem(32, new BSGFlakBattery(5, 6, 2, 30, 150));
        $this->addRightSystem(33, new RapidGatling(5, 4, 1, 30, 150));
        $this->addRightSystem(34, new RapidGatling(5, 4, 1, 30, 150));
//        $this->addRightSystem(new SMissileRack(5, 6, 0, 30, 150));
        $this->addRightSystem(35, new AmmoMissileRackS(5, 0, 0, 30, 150, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(36, new Hangar(5, 7));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(37, new Structure(4, 40));
        $this->addAftSystem(38, new Structure(4, 40));
        $this->addLeftSystem(39, new Structure(4, 50));
        $this->addRightSystem(40, new Structure(4, 50));
        $this->addPrimarySystem(42, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Hyperdrive",
					14 => "Scanner",
					16 => "Engine",
					18 => "Reload Rack",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Main Battery",
					9 => "Class-L Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
                    4 => "Thruster",
					7 => "Flak Battery",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					6 => "Hangar",
					7 => "Main Battery",
                    9 => "Rapid Gatling Railgun",
					10 => "Flak Battery",
                    12 => "Class-S Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					6 => "Hangar",
					7 => "Main Battery",
                    9 => "Rapid Gatling Railgun",
					10 => "Flak Battery",
					12 => "Class-S Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>