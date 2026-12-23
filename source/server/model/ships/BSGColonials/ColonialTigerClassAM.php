<?php declare(strict_types=1);
class ColonialTigerClassAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
         $this->pointCost = 800;
        $this->faction = "BSG Colonials";
        $this->phpclass = "ColonialTigerClassAM";
        $this->imagePath = "img/ships/BSG/ColonialTiger.png";
        $this->shipClass = "Tiger Gunstar";
        $this->fighters = array("normal" => 6, "superheavy" => 1);
 //       $this->isd = 2160;
        $this->canvasSize = 145;

		$this->unofficial = true;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        
        $this->iniativebonus = 35;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(40); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 40); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P

        $this->addPrimarySystem(1, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 6, 7));
        $this->addPrimarySystem(4, new Engine(5, 14, 0, 10, 3));
        $this->addPrimarySystem(5, new Hangar(4, 7));
        $this->addPrimarySystem(6, new Thruster(4, 13, 0, 5, 3));
        $this->addPrimarySystem(7, new Thruster(4, 13, 0, 5, 4));
        $this->addPrimarySystem(8, new BSGFlakBattery(4, 6, 2, 0, 360));
        $hyperdrive = new JumpEngine(3, 12, 6, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(9, $hyperdrive);
        
        $this->addFrontSystem(10, new Thruster(5, 8, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(5, 8, 0, 3, 1));		
		$this->addFrontSystem(12, new BSGMainBattery(5, 9, 6, 330, 30));
		$this->addFrontSystem(13, new BSGMedBattery(5, 9, 4, 300, 360)); 
		$this->addFrontSystem(14, new BSGMedBattery(5, 9, 4, 330, 30)); 
        $this->addFrontSystem(15, new BSGMedBattery(5, 9, 4, 0, 60)); 
        $this->addFrontSystem(16, new AmmoMissileRackS(5, 0, 0, 270, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(17, new AmmoMissileRackS(5, 0, 0, 0, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(18, new Bulkhead(0, 5));
		$this->addFrontSystem(19, new Bulkhead(0, 5));

        $this->addAftSystem(20, new Thruster(5, 12, 0, 6, 2));
        $this->addAftSystem(21, new Thruster(5, 12, 0, 6, 2));
		$this->addAftSystem(22, new BSGMedBattery(5, 7, 4, 180, 240));
		$this->addAftSystem(23, new BSGMedBattery(5, 9, 4, 150, 210));
		$this->addAftSystem(24, new BSGMedBattery(5, 7, 4, 120, 180));		
        $this->addAftSystem(25, new Bulkhead(0, 5));		
        $this->addAftSystem(26, new AmmoMissileRackS(5, 0, 0, 120, 240, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base		
		$this->addAftSystem(27, new RapidGatling(4, 4, 1, 180, 360)); 
		$this->addAftSystem(28, new RapidGatling(4, 4, 1, 180, 360)); 
		$this->addAftSystem(29, new RapidGatling(4, 4, 1, 0, 180)); 
		$this->addAftSystem(30, new RapidGatling(4, 4, 1, 0, 180)); 

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure( 5, 50));
        $this->addAftSystem(32, new Structure( 5, 50));
        $this->addPrimarySystem(34, new Structure( 5, 60));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					9 => "Flak Battery",					
					11 => "Thruster",
					13 => "Scanner",
					15 => "Engine",
					16 => "Hangar",
					17 => "Hyperdrive",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					8 => "Battery",
					10 => "Class-S Missile Rack",
                    18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					8 => "Battery",
                    9 => "Class-S Missile Rack",
                    11 => "Rapid Gatling Railgun",
					18 => "Structure",
					20 => "Primary",
			),
		);
		

    }
}
?>
