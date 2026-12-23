<?php declare(strict_types=1);
class OchlavitaMAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 525;
	$this->faction = "Dilgar Imperium";
        $this->phpclass = "OchlavitaMAM";
        $this->imagePath = "img/ships/ochlavita_m.png";
        $this->shipClass = "Ochlavita-M Missile Destroyer";
                $this->isd = 2228;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 35;
        
        $this->occurence = "rare";
        $this->variantOf = "Ochlavita Destroyer";


        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(120); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 120); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F        
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
        //$this->enhancementOptionsEnabled[] = 'AMMO_K';//Dilgar were wiped out before Starburst missile was devised
        //$this->enhancementOptionsEnabled[] = 'AMMO_M';//Dilgar were wiped out before Multiwarhead missile was devised
        //$this->enhancementOptionsEnabled[] = 'AMMO_P';//Dilgar were wiped out before Piercing missile was devised     


	$this->addPrimarySystem(1, new Reactor(4, 20, 0, 0));
	$this->addPrimarySystem(2, new CnC(5, 15, 0, 0));
	$this->addPrimarySystem(3, new Scanner(5, 12, 4, 8));
	$this->addPrimarySystem(4, new Engine(5, 13, 0, 6, 2));
	$this->addPrimarySystem(5, new Hangar(3, 2, 2));
	$this->addPrimarySystem(6, new Thruster(3, 11, 0, 4, 3));
	$this->addPrimarySystem(7, new Thruster(3, 11, 0, 4, 4));
	  
	$this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
	$this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(10, new AmmoMissileRackS(3, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(11, new AmmoMissileRackS(3, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(12, new AmmoMissileRackS(3, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(13, new AmmoMissileRackS(3, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
	$this->addFrontSystem(14, new ScatterPulsar(1, 4, 2, 240, 60));
	$this->addFrontSystem(15, new ScatterPulsar(1, 4, 2, 300, 120));
	$this->addFrontSystem(16, new ScatterPulsar(1, 4, 2, 270, 90));

	$this->addAftSystem(17, new Thruster(2, 4, 0, 2, 2));
	$this->addAftSystem(18, new Thruster(3, 8, 0, 3, 2));
	$this->addAftSystem(19, new Thruster(3, 8, 0, 3, 2));
	$this->addAftSystem(20, new Thruster(2, 4, 0, 2, 2));
	$this->addAftSystem(21, new Engine(3, 9, 0, 4, 2));
	$this->addAftSystem(22, new ScatterPulsar(1, 4, 2, 120, 300));
	$this->addAftSystem(23, new ScatterPulsar(1, 4, 2, 60, 240));
		$this->addAftSystem(24, new AmmoMissileRackS(3, 0, 0, 90, 270, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(25, new AmmoMissileRackS(3, 0, 0, 90, 270, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
 
 
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure(5, 40));
        $this->addAftSystem(27, new Structure(5, 40));
        $this->addPrimarySystem(29, new Structure(5, 52));
	    
	$this->hitChart = array(
		0=> array(
			10 => "Structure",
			13 => "Thruster",
			15 => "Scanner",
			16 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			4 => "Thruster",
			8 => "Class-S Missile Rack",
			11 => "Scatter Pulsar",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			8 => "Class-S Missile Rack",
			10 => "Scatter Pulsar",
			11 => "Engine",
			18 => "Structure",
			20 => "Primary",
		),
	 );
    }
}
?>
