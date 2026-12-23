<?php declare(strict_types=1);
class KoskovaEarlyAMNew extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 775;
		$this->faction = "Kor-Lyan Kingdoms";
//	$this->faction = "Custom Ships";
        $this->phpclass = "KoskovaEarlyAMNew";
        $this->imagePath = "img/ships/korlyan_koskova2.png";
        $this->shipClass = "Koskova Battlecruiser (Early)";
			$this->occurence = "common";
			$this->variantOf = 'Koskova Battlecruiser';
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 200px per side
		$this->unofficial = true; 

		$this->isd = 2235;
        //$this->fighters = array("assault shuttles"=>2);

	    $this->notes = 'Atmospheric Capable.';
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 5;
        $this->rollcost = 1;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(240); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 160); //add full load of basic missiles 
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
		//Early cruiser, but modern Koskova doesn't appear until 2255 so this Early version could potentially have Stealth missiles from 2252.		 	    
        
        $this->addPrimarySystem(1, new Reactor(6, 25, 0, 1));
        $this->addPrimarySystem(2, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(6, 16, 4, 6));
        $this->addPrimarySystem(4, new Engine(6, 20, 0, 10, 4));
		$this->addPrimarySystem(5, new Hangar(6, 2, 2));
        $this->addPrimarySystem(6, new ReloadRack(4, 9));
        $this->addPrimarySystem(7, new StdParticleBeam(4, 4, 1, 0, 360));
        $this->addPrimarySystem(8, new StdParticleBeam(4, 4, 1, 0, 360));
        $this->addPrimarySystem(9, new JumpEngine(4, 20, 4, 30));
   
        $this->addFrontSystem(10, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(12, new AmmoMissileRackL(3, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(13, new ParticleCannon(3, 8, 7, 300, 60));
		$this->addFrontSystem(14, new ParticleCannon(3, 8, 7, 300, 60));
		$this->addFrontSystem(15, new ParticleCannon(3, 8, 7, 300, 60));
        $this->addFrontSystem(16, new AmmoMissileRackL(3, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addAftSystem(17, new Thruster(4, 7, 0, 2, 2));
        $this->addAftSystem(18, new Thruster(4, 16, 0, 6, 2));
        $this->addAftSystem(19, new Thruster(4, 7, 0, 2, 2));
        $this->addAftSystem(20, new AmmoMissileRackD(2, 0, 0, 120, 300, $ammoMagazine, false));
        $this->addAftSystem(21, new AmmoMissileRackD(2, 0, 0, 60, 240, $ammoMagazine, false));

        $this->addLeftSystem(22, new AmmoMissileRackD(4, 0, 0, 240, 60, $ammoMagazine, false));
		$this->addLeftSystem(23, new ProximityLaserNew(3, 0, 0, 240, 60));	
		/*
		$TargeterA = new ProximityLaser(3, 0, 0, 0, 360, 'A');
		$LauncherA = new ProximityLaserLauncher(0, 1, 0, 240, 60, 'A'); 
		$TargeterA->addLauncher($LauncherA);
		$this->addLeftSystem($TargeterA);
		$this->addLeftSystem($LauncherA);
		*/
        $this->addLeftSystem(24, new AmmoMissileRackL(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(25, new Thruster(4, 15, 0, 5, 3));

        $this->addRightSystem(26, new AmmoMissileRackD(4, 0, 0, 300, 120, $ammoMagazine, false));
		$this->addRightSystem(27, new ProximityLaserNew(3, 0, 0, 300, 120));
		/*
		$TargeterB = new ProximityLaser(3, 0, 0, 0, 360, 'B');		
		$LauncherB = new ProximityLaserLauncher(0, 1, 0, 300, 120, 'B'); 
		$TargeterB->addLauncher($LauncherB);
		$this->addRightSystem($TargeterB);
		$this->addRightSystem($LauncherB);
		*/
        $this->addRightSystem(28, new AmmoMissileRackL(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(29, new Thruster(4, 15, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure(5, 48));
        $this->addAftSystem(31, new Structure(5, 45));
        $this->addLeftSystem(32, new Structure(5, 55));
        $this->addRightSystem(33, new Structure(5, 55));
        $this->addPrimarySystem(35, new Structure(6, 60));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Reload Rack",
					10 => "Standard Particle Beam",
					12 => "Jump Engine",
					14 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Particle Cannon",
					10 => "Class-L Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Class-D Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Class-L Missile Rack",
					9 => "Proximity Laser",
					11 => "Class-D Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Class-L Missile Rack",
					9 => "Proximity Laser",
					11 => "Class-D Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
