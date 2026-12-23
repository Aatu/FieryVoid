<?php declare(strict_types=1);
class RaklaviAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600;
		$this->faction = "Kor-Lyan Kingdoms";
//	$this->faction = "Custom Ships";
        $this->phpclass = "RaklaviAM";
        $this->imagePath = "img/ships/korlyan_raklavi.png";
        $this->shipClass = "Raklavi Carrier";
        $this->shipSizeClass = 3;
		$this->canvasSize = 190; //img has 200px per side

		$this->fighters = array("normal"=>24);

		$this->isd = 2227;

	    $this->notes = 'Atmospheric Capable.';
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 5;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 0;

	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(160); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 80); //add full load of basic missiles 
	    $ammoMagazine->addAmmoEntry(new AmmoMissileI(), 80); //add full load of basic missiles  	      

	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H    
	    $this->enhancementOptionsEnabled[] = 'AMMO_I';//add enhancement options for other missiles - Class-I
	    $this->enhancementOptionsEnabled[] = 'AMMO_J';//add enhancement options for other missiles - Class-J	     
	    $this->enhancementOptionsEnabled[] = 'AMMO_K';//add enhancement options for other missiles - Class-K   
	    $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
	    $this->enhancementOptionsEnabled[] = 'AMMO_M';//add enhancement options for other missiles - Class-M	    
		$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P    	    	    	    
	    $this->enhancementOptionsEnabled[] = 'AMMO_S';//add enhancement options for other missiles - Class-S
	    $this->enhancementOptionsEnabled[] = 'AMMO_HM';//add enhancement options for other missiles - Class-HM
	    $this->enhancementOptionsEnabled[] = 'AMMO_X';//add enhancement options for other missiles - Class-X
		$this->enhancementOptionsEnabled[] = 'AMMO_Z';//add enhancement options for other missiles - Class-Z   		

        
        $this->addPrimarySystem(1, new Reactor(5, 25, 0, 1));
        $this->addPrimarySystem(2, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 16, 4, 5));
        $this->addPrimarySystem(4, new Engine(5, 20, 0, 10, 4));
		$this->addPrimarySystem(5, new Hangar(5, 26, 12));
   
        $this->addFrontSystem(6, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(8, new AmmoMissileRackL(3, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(9, new AmmoMissileRackD(4, 0, 0, 240, 60, $ammoMagazine, false));
        $this->addFrontSystem(10, new AmmoMissileRackD(4, 0, 0, 300, 120, $ammoMagazine, false));
        $this->addFrontSystem(11, new AmmoMissileRackL(3, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addAftSystem(12, new Thruster(4, 6, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(5, 12, 0, 6, 2));
        $this->addAftSystem(14, new Thruster(4, 6, 0, 2, 2));
        $this->addAftSystem(15, new AmmoMissileRackL(3, 0, 0, 120, 300, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(16, new AmmoMissileRackD(2, 0, 0, 120, 300, $ammoMagazine, false));
        $this->addAftSystem(17, new AmmoMissileRackD(2, 0, 0, 60, 240, $ammoMagazine, false));
        $this->addAftSystem(18, new AmmoMissileRackL(3, 0, 0, 60, 240, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addLeftSystem(19, new StdParticleBeam(3, 4, 1, 180, 360));
        $this->addLeftSystem(20, new StdParticleBeam(3, 4, 1, 180, 360));
        $this->addLeftSystem(21, new StdParticleBeam(3, 4, 1, 180, 360));
        $this->addLeftSystem(22, new Thruster(4, 15, 0, 5, 3));

        $this->addRightSystem(23, new StdParticleBeam(3, 4, 1, 0, 180));
        $this->addRightSystem(24, new StdParticleBeam(3, 4, 1, 0, 180));
        $this->addRightSystem(25, new StdParticleBeam(3, 4, 1, 0, 180));
        $this->addRightSystem(26, new Thruster(4, 15, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(5, 44));
        $this->addAftSystem(28, new Structure(5, 39));
        $this->addLeftSystem(29, new Structure(5, 51));
        $this->addRightSystem(30, new Structure(5, 51));
        $this->addPrimarySystem(32, new Structure(5, 54));
		
		$this->hitChart = array(
			0=> array(
					11 => "Structure",
					13 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Class-D Missile Rack",
					10 => "Class-L Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Class-D Missile Rack",
					10 => "Class-L Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					10 => "Standard Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					10 => "Standard Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
