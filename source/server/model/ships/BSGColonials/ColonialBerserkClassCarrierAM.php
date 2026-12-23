<?php declare(strict_types=1);
class ColonialBerserkClassCarrierAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 750;
	$this->faction = "BSG Colonials";
        $this->phpclass = "ColonialBerserkClassCarrierAM";
        $this->imagePath = "img/ships/BSG/ColonialBerserk.png";
        $this->shipClass = "Berserk Carrier";
        $this->shipSizeClass = 3;
		$this->canvasSize = 140; //img has 140px per side
//		$this->unlimited 
		$this->unofficial = true;

        $this->fighters = array("medium"=>30, "heavy"=>6, "superheavy"=>6);
		$this->customFighter = array("Python"=>6);

		$this->notes = "Primary users: Colonial Fleet";
        $this->notes .= '<br>Python capable';
		$this->isd = 1948;

        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(80); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 80); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
        
        $this->addPrimarySystem(1, new Reactor(5, 22, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 18, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 9, 3, 7));
        $this->addPrimarySystem(4, new Engine(5, 20, 0, 12, 4));
        $this->addPrimarySystem(5, new ReloadRack(5, 9));
		$this->addPrimarySystem(6, new BSGFlakBattery(5, 6, 2, 0, 360));
//		$this->addPrimarySystem(new Bulkhead(0, 5));

        $this->addFrontSystem(7, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 15, 0, 4, 1));
		$this->addFrontSystem(9, new Bulkhead(0, 5));
		$this->addFrontSystem(10, new Bulkhead(0, 5));
		$this->addFrontSystem(11, new RapidGatling(5, 4, 1, 300, 60));

        $this->addAftSystem(12, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(15, new Bulkhead(0, 5));
        $this->addAftSystem(16, new Bulkhead(0, 5));
        $this->addAftSystem(17, new RapidGatling(5, 4, 1, 120, 240));
        $hyperdrive = new JumpEngine(6, 30, 8, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addAftSystem(18, $hyperdrive);

        $this->addLeftSystem(19, new Thruster(3, 20, 0, 3, 3));
        $this->addLeftSystem(20, new BSGFlakBattery(5, 6, 2, 210, 330));
		$this->addLeftSystem(21, new RapidGatling(4, 4, 1, 180, 360));
		$this->addLeftSystem(22, new RapidGatling(4, 4, 1, 180, 360));
        $this->addLeftSystem(23, new RapidGatling(4, 4, 1, 180, 360));
        $this->addLeftSystem(24, new AmmoMissileRackS(4, 0, 0, 210, 330, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(25, new AmmoMissileRackS(4, 0, 0, 210, 330, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(26, new Hangar(4, 21));

        $this->addRightSystem(27, new Thruster(5, 20, 0, 3, 4));
        $this->addRightSystem(28, new BSGFlakBattery(5, 6, 2, 30, 150));
		$this->addRightSystem(29, new RapidGatling(4, 4, 1, 0, 180));
        $this->addRightSystem(30, new RapidGatling(4, 4, 1, 0, 180));
		$this->addRightSystem(31, new RapidGatling(4, 4, 1, 0, 180));
        $this->addRightSystem(32, new AmmoMissileRackS(4, 0, 0, 30, 150, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(33, new AmmoMissileRackS(4, 0, 0, 30, 150, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(34, new Hangar(4, 21));
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(35, new Structure(4, 70));
        $this->addAftSystem(36, new Structure(4, 65));
        $this->addLeftSystem(37, new Structure(4, 40));
        $this->addRightSystem(38, new Structure(4, 40));
        $this->addPrimarySystem(40, new Structure(5, 50));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Flak Battery",
					14 => "Scanner",
					15 => "Engine",
					17 => "Reload Rack",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Rapid Gatling Railgun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
                    5 => "Thruster",
					7 => "Rapid Gatling Railgun",
                    10 => "Hyperdrive",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Hangar",
					8 => "Rapid Gatling Railgun",
					10 => "Flak Battery",
                    12 => "Class-S Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Hangar",
					8 => "Rapid Gatling Railgun",
					10 => "Flak Battery",
                    12 => "Class-S Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>