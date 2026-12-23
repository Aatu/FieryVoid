<?php declare(strict_types=1);
class ColonialFreyaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 975;
	$this->faction = "BSG Colonials";
        $this->phpclass = "ColonialFreyaAM";
        $this->imagePath = "img/ships/BSG/ColonialOdin.png";
        $this->shipClass = "Freya Missile Battlestar";
			$this->occurence = "rare";
			$this->variantOf = "Odin Battlestar";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 160px per side
//		$this->unlimited 
		$this->unofficial = true;

        $this->fighters = array("medium"=>18);

		$this->notes = "Primary users: Colonial Fleet";
		$this->isd = 1965;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 0.75;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(260); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 260); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
                
        $this->addPrimarySystem(1, new Reactor(6, 27, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 20, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 9, 3, 7));
        $this->addPrimarySystem(4, new Engine(5, 20, 0, 10, 4));
        $this->addPrimarySystem(5, new ReloadRack(5, 9));
		$this->addPrimarySystem(6, new BSGFlakBattery(5, 6, 2, 0, 360));
   
        $this->addFrontSystem(7, new Thruster(3, 15, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(3, 15, 0, 4, 1));
		$this->addFrontSystem(9, new Bulkhead(0, 5));
		$this->addFrontSystem(10, new RapidGatling(5, 4, 1, 300, 60));
		$this->addFrontSystem(11, new RapidGatling(5, 4, 1, 300, 60));
        $this->addFrontSystem(12, new AmmoMissileRackL(5, 0, 0, 330, 30, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(13, new AmmoMissileRackS(5, 0, 0, 300, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(14, new AmmoMissileRackS(5, 0, 0, 330, 30, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(15, new AmmoMissileRackS(5, 0, 0, 0, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addAftSystem(16, new Thruster(3, 15, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(4, 16, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 15, 0, 3, 2));
        $this->addAftSystem(19, new Bulkhead(0, 5));
		$this->addAftSystem(20, new RapidGatling(5, 4, 1, 120, 240));
		$this->addAftSystem(21, new RapidGatling(5, 4, 1, 120, 240));
        $this->addAftSystem(22, new AmmoMissileRackL(4, 0, 0, 120, 240, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(23, new AmmoMissileRackS(4, 0, 0, 120, 240, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(24, new AmmoMissileRackS(4, 0, 0, 90, 270, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $hyperdrive = new JumpEngine(6, 30, 8, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addAftSystem(25, $hyperdrive);

        $this->addLeftSystem(26, new Thruster(4, 20, 0, 4, 3));
        $this->addLeftSystem(27, new Bulkhead(0, 6));
		$this->addLeftSystem(28, new RapidGatling(5, 4, 1, 210, 330));
		$this->addLeftSystem(29, new RapidGatling(5, 4, 1, 210, 330));
        $this->addLeftSystem(30, new AmmoMissileRackL(5, 0, 0, 210, 330, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(31, new AmmoMissileRackS(5, 0, 0, 210, 330, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(32, new AmmoMissileRackS(5, 0, 0, 210, 330, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(33, new Hangar(5, 10));

        $this->addRightSystem(34, new Thruster(4, 20, 0, 4, 4));
        $this->addRightSystem(35, new Bulkhead(0, 6));
		$this->addRightSystem(36, new RapidGatling(5, 4, 1, 30, 150));
		$this->addRightSystem(37, new RapidGatling(5, 4, 1, 30, 150));
        $this->addRightSystem(38, new AmmoMissileRackL(5, 0, 0, 30, 150, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(39, new AmmoMissileRackS(5, 0, 0, 30, 150, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(40, new AmmoMissileRackS(5, 0, 0, 30, 150, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(41, new Hangar(5, 10));
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(42, new Structure(6, 50));
        $this->addAftSystem(43, new Structure(5, 42));
        $this->addLeftSystem(44, new Structure(5, 50));
        $this->addRightSystem(45, new Structure(5, 50));
        $this->addPrimarySystem(47, new Structure(5, 40));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Flak Battery",
					14 => "Scanner",
					16 => "Engine",
					17 => "Reload Rack",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Rapid Gatling Railgun",
					9 => "Class-L Missile Rack",
					11 => "Class-S Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
                    5 => "Thruster",
					7 => "Rapid Gatling Railgun",
                    9 => "Class-S Missile Rack",
					11 => "Class-L Missile Rack",
                    13 => "HyperDrive",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Hangar",
					8 => "Class-L Missile Rack",
					9 => "Rapid Gatling Railgun",
                    13 => "Class-S Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Hangar",
					8 => "Class-L Missile Rack",
					9 => "Rapid Gatling Railgun",
                    13 => "Class-S Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
