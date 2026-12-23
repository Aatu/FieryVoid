<?php declare(strict_types=1);
class ColonialManticoreClassAM extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 575;
		$this->faction = "BSG Colonials";
        $this->phpclass = "ColonialManticoreClassAM";
        $this->imagePath = "img/ships/BSG/ColonialManticore.png";
        $this->shipClass = "Manticore Corvette";
        $this->canvasSize = 65;
//	    $this->isd = 2007;

		$this->unofficial = true;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 3;
		$this->iniativebonus = 60;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(20); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 20); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
         
        $this->addPrimarySystem(1, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 9, 5, 6));
        $this->addPrimarySystem(4, new Engine(4, 16, 0, 8, 3));
        $this->addPrimarySystem(5, new ReloadRack(4, 9));
		$this->addPrimarySystem(6, new Hangar(4, 4));
		$this->addPrimarySystem(7, new Thruster(4, 9, 0, 4, 3));
		$this->addPrimarySystem(8, new Thruster(4, 9, 0, 4, 4));        
		$this->addPrimarySystem(9, new BSGFlakBattery(5, 6, 2, 0, 360));
		$hyperdrive = new JumpEngine(4, 12, 6, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(10, $hyperdrive);

        $this->addFrontSystem(11, new BSGMainBattery(4, 9, 6, 300, 60));
        $this->addFrontSystem(12, new Thruster(5, 10, 0, 3, 1));
        $this->addFrontSystem(13, new Thruster(5, 10, 0, 3, 1));
		$this->addFrontSystem(14, new Bulkhead(0, 3));
        $this->addFrontSystem(15, new Bulkhead(0, 3));
        $this->addFrontSystem(16, new AmmoMissileRackS(4, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

		$this->addAftSystem(17, new RapidGatling(3, 4, 1, 180, 30));
		$this->addAftSystem(18, new RapidGatling(3, 4, 1, 180, 30));
		$this->addAftSystem(19, new RapidGatling(3, 4, 1, 330, 180));
		$this->addAftSystem(20, new RapidGatling(3, 4, 1, 330, 180));
        $this->addAftSystem(21, new Thruster(3, 9, 0, 4, 2));    
        $this->addAftSystem(22, new Thruster(3, 9, 0, 4, 2));    
		$this->addAftSystem(23, new Bulkhead(0, 2));
       
        $this->addPrimarySystem(25, new Structure(4, 45));

		//d20 hit chart
		$this->hitChart = array(
		
		0=> array(
			6 => "Thruster",
			8 => "Reload Rack",
            9 => "Flak Battery",
			11 => "Scanner",
			14 => "Engine",
			15 => "Hangar",
			17 => "Reactor",
			19 => "Hyperdrive",
			20 => "C&C",
		),
		1=> array(
			6 => "Thruster",
			8 => "Main Battery",
            10 => "Class-S Missile Rack",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			8 => "Rapid Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
	);

			
        }
    }
?>
