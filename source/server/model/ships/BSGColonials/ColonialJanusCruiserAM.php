<?php declare(strict_types=1);
class ColonialJanusCruiserAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 725;
        $this->faction = "BSG Colonials";
        $this->phpclass = "ColonialJanusCruiserAM";
        $this->imagePath = "img/ships/BSG/ColonialJanus.png";
        $this->shipClass = "Janus Cruiser";
        $this->fighters = array("normal" => 0, "superheavy" => 1);
 //       $this->isd = 2160;
        $this->canvasSize = 140;
        $this->limited = 33;

		$this->unofficial = true;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 4;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 20;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(40); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 40); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P

        $this->addPrimarySystem(1, new Reactor(6, 18, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 12, 6, 6));
        $this->addPrimarySystem(4, new Engine(6, 14, 0, 10, 3));
        $this->addPrimarySystem(5, new Hangar(5, 2));
        $this->addPrimarySystem(6, new Thruster(4, 13, 0, 5, 3));
        $this->addPrimarySystem(7, new Thruster(4, 13, 0, 5, 4));
        $this->addPrimarySystem(8, new RapidGatling(5, 4, 1, 0, 360));
        $this->addPrimarySystem(9, new RapidGatling(5, 4, 1, 0, 360));
        $hyperdrive = new JumpEngine(4, 12, 6, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(10, $hyperdrive);
        
        $this->addFrontSystem(11, new Thruster(6, 8, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(6, 8, 0, 3, 1));
		$this->addFrontSystem(13, new BSGMainBattery(6, 9, 6, 300, 360));
		$this->addFrontSystem(14, new BSGMainBattery(6, 9, 6, 330, 30)); 
		$this->addFrontSystem(15, new BSGMainBattery(6, 9, 6, 0, 60)); 
        $this->addFrontSystem(16, new AmmoMissileRackS(5, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(17, new Bulkhead(0, 5));
		$this->addFrontSystem(18, new Bulkhead(0, 5));

        $this->addAftSystem(19, new Thruster(5, 12, 0, 5, 2));
        $this->addAftSystem(20, new Thruster(5, 12, 0, 5, 2));
		$this->addAftSystem(21, new BSGMainBattery(5, 9, 6, 150, 210)); 
        $this->addAftSystem(22, new Bulkhead(0, 5));
        $this->addAftSystem(23, new AmmoMissileRackS(5, 0, 0, 120, 240, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(24, new BSGMedBattery(5, 7, 4, 180, 240)); 
		$this->addAftSystem(25, new BSGMedBattery(5, 7, 4, 120, 180)); 
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 4, 70));
        $this->addAftSystem(27, new Structure( 4, 50));
        $this->addPrimarySystem(29, new Structure( 5, 50 ));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					9 => "Rapid Gatling Railgun",					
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
					9 => "Main Battery",
					11 => "Class-S Missile Rack",
                    18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					8 => "Main Battery",
                    9 => "Class-S Missile Rack",
                    11 => "Battery",
					18 => "Structure",
					20 => "Primary",
			),
		);
		

    }
}
?>