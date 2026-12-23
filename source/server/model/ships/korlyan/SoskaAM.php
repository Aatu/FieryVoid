<?php declare(strict_types=1);
class SoskaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 575;
		$this->faction = "Kor-Lyan Kingdoms";
//	$this->faction = "Custom Ships";
        $this->phpclass = "SoskaAM";
        $this->imagePath = "img/ships/korlyan_soska.png";
        $this->shipClass = "Soska Missile Cruiser";
			$this->occurence = "uncommon";
			$this->variantOf = 'Kosha Light Cruiser';
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 200px per side
 		$this->unofficial = 'S'; //design released after AoG demise

		$this->isd = 2230;
        //$this->fighters = array("assault shuttles"=>2);

	    $this->notes = 'Atmospheric Capable';
		$this->notes .= "<br>Showdowns-9";		
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 1;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(220); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 80); //add full load of basic missiles 
	    $ammoMagazine->addAmmoEntry(new AmmoMissileI(), 60); //add full load of basic missiles  	      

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
        
        $this->addPrimarySystem(1, new Reactor(5, 15, 0, 2));
        $this->addPrimarySystem(2, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 14, 4, 5));
        $this->addPrimarySystem(4, new Engine(5, 18, 0, 8, 4));
		$this->addPrimarySystem(5, new Hangar(4, 2, 2));
   
        $this->addFrontSystem(6, new Thruster(4, 8, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 2, 1));
        $this->addFrontSystem(8, new AmmoMissileRackL(3, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 300, 60));
        $this->addFrontSystem(10, new AmmoMissileRackD(2, 0, 0, 270, 90, $ammoMagazine, false));
        $this->addFrontSystem(11, new AmmoMissileRackL(3, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addAftSystem(12, new Thruster(4, 7, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(4, 7, 0, 2, 2));
        $this->addAftSystem(15, new ReloadRack(3, 9));
		
        $this->addLeftSystem(16, new AmmoMissileRackD(2, 0, 0, 180, 360, $ammoMagazine, false));
        $this->addLeftSystem(17, new AmmoMissileRackL(3, 0, 0, 240, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(18, new Thruster(4, 15, 0, 4, 3));

        $this->addRightSystem(19, new AmmoMissileRackD(2, 0, 0, 0, 180, $ammoMagazine, false));
        $this->addRightSystem(20, new AmmoMissileRackL(3, 0, 0, 0, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(21, new Thruster(4, 15, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(5, 44));
        $this->addAftSystem(23, new Structure(4, 36));
        $this->addLeftSystem(24, new Structure(4, 36));
        $this->addRightSystem(25, new Structure(4, 36));
        $this->addPrimarySystem(27, new Structure(5, 44));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					12 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Class-L Missile Rack",
					8 => "Class-D Missile Rack",
					9 => "Standard Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					7 => "Thruster",
					9 => "Reload Rack",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Class-L Missile Rack",
					8 => "Class-D Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Class-L Missile Rack",
					8 => "Class-D Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
