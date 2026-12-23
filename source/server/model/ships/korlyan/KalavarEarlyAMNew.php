<?php declare(strict_types=1);
class KalavarEarlyAMNew extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 240;
		$this->faction = "Kor-Lyan Kingdoms";
        $this->phpclass = "KalavarEarlyAMNew";
        $this->imagePath = "img/ships/korlyan_kalavar.png";
        $this->shipClass = "Kalavar Orbital Satellite (2220)";
			$this->occurence = "common";
			$this->variantOf = 'Kalavar Orbital Satellite (2240)';
        $this->isd = 2220;
		//$this->unofficial = true; 
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60; 

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(60); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 40); //add full load of basic missiles
	    $ammoMagazine->addAmmoEntry(new AmmoMissileI(), 20); //add full load of basic missiles  	      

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
	    $this->enhancementOptionsEnabled[] = 'AMMO_X';//add enhancement options for other missiles - Class-X
		$this->enhancementOptionsEnabled[] = 'AMMO_Z';//add enhancement options for other missiles - Class-Z           		    	    	    	    
	    //$this->enhancementOptionsEnabled[] = 'AMMO_S';//add enhancement options for other missiles - Class-S
		//Stealth missile removed from Early Kor-Lyan ships, as it's not availablee until 2252

        $this->addPrimarySystem(1, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(2, new Reactor(3, 5, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 5, 2, 4)); 

        /*
		$TargeterA = new ProximityLaser(0, 1, 0, 0, 360, 'A');	
		$LauncherA = new ProximityLaserLauncher(3, 0, 0, 180, 360, 'A'); 
		$TargeterA->addLauncher($LauncherA);
		$this->addAftSystem($TargeterA);
		$this->addAftSystem($LauncherA);
        */	
		$this->addAftSystem(4, new ProximityLaserNew(3, 0, 0, 180, 360));   
        $this->addAftSystem(5, new Thruster(4, 6, 0, 0, 2));
		$this->addAftSystem(6, new ProximityLaserNew(3, 0, 0, 0, 180));  
        /*
		$TargeterB = new ProximityLaser(0, 1, 0, 0, 360, 'B');
		$LauncherB = new ProximityLaserLauncher(3, 0, 0, 0, 180, 'B'); 
		$TargeterB->addLauncher($LauncherB);
		$this->addAftSystem($TargeterB);
		$this->addAftSystem($LauncherB);
        */	
        
        $this->addFrontSystem(7, new AmmoMissileRackL(3, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(8, new AmmoMissileRackD(2, 0, 0, 0, 360, $ammoMagazine, false));
        $this->addFrontSystem(9, new AmmoMissileRackL(3, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(11, new Structure(4, 30));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    11 => "2:Thruster",
		    		13 => "1:Class-L Missile Rack",
		    		15 => "2:Proximity Laser",
                    17 => "Scanner",
                    19 => "Reactor",
                    20 => "1:Class-D Missile Rack",
            )
        );
        
    }
}
