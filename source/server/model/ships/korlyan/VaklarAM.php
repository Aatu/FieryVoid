<?php declare(strict_types=1);
class VaklarAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Kor-Lyan Kingdoms";
        $this->phpclass = "VaklarAM";
        $this->imagePath = "img/ships/korlyan_vaklar2.png";
        $this->shipClass = "Vaklar Logistics Frigate";
	    $this->isd = 2208;
		$this->canvasSize = 130;
// 		$this->unofficial = 'S'; //design released after AoG demise

	    $this->notes = 'Atmospheric Capable.';
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 20;
        
		$this->IFFSystem = false; 
      
	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(280); //pass magazine capacity - 20 rounds per launcher, plus reload racks 80 each. 160+40 Basic, 40 Intercept and up to 40 Mines
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 200); //add full load of basic missiles 
	    $ammoMagazine->addAmmoEntry(new AmmoMissileI(), 40); //add full load of basic missiles
	    $ammoMagazine->addAmmoEntry(new AmmoBLMineB(), 0); //add full load of basic missiles
//	    $ammoMagazine->addAmmoEntry(new AmmoBLMineW(), 0); //add full load of basic missiles 
//	    $ammoMagazine->addAmmoEntry(new AmmoBLMineH(), 0); //add full load of basic missiles 	    	     	      	      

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
		$this->enhancementOptionsEnabled[] = 'MINE_BLB';//add enhancement options for mines - Basic Mines
		$this->enhancementOptionsEnabled[] = 'MINE_BLW';//add enhancement options for mines - Wide-Range Mines
		$this->enhancementOptionsEnabled[] = 'MINE_BLH';//add enhancement options for mines - Wide-Range Mines
		$this->enhancementOptionsEnabled[] = 'IFF_SYS'; //Abilty to choose IFF enhancement.		 		 		  	    	    	    
	    //$this->enhancementOptionsEnabled[] = 'AMMO_S';//add enhancement options for other missiles - Class-S
		//Stealth missile removed from Early Kor-Lyan ships, as it's not available until 2252

        
        $this->addPrimarySystem(1, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 10, 5, 6));
        $this->addPrimarySystem(4, new Engine(4, 15, 0, 8, 2));
        $this->addPrimarySystem(5, new ReloadRack(3, 9));
        $this->addPrimarySystem(6, new ReloadRack(3, 9));
        $this->addPrimarySystem(7, new Hangar(3, 2, 1));
        $this->addPrimarySystem(8, new AmmoMissileRackS(3, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(9, new AmmoMissileRackS(3, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addPrimarySystem(10, new CargoBay(3, 54));
        $this->addPrimarySystem(11, new Thruster(4, 13, 0, 4, 3));
        $this->addPrimarySystem(12, new Thruster(4, 13, 0, 4, 4));        
        
        $this->addFrontSystem(13, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(14, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(15, new BallisticMineLauncher(3, 0, 0, 300, 60, $ammoMagazine, false));        
        $this->addFrontSystem(16, new AmmoMissileRackD(2, 0, 0, 240, 60, $ammoMagazine, false));
        $this->addFrontSystem(17, new StdParticleBeam(2, 4, 1, 240, 60));	 
        $this->addFrontSystem(18, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addFrontSystem(19, new AmmoMissileRackD(2, 0, 0, 300, 120, $ammoMagazine, false));
		
        $this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 120, 300));
        $this->addAftSystem(21, new StdParticleBeam(2, 4, 1, 60, 240));
        $this->addAftSystem(22, new Thruster(4, 6, 0, 2, 2));
        $this->addAftSystem(23, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(24, new Thruster(4, 6, 0, 2, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 36));
        $this->addAftSystem(26, new Structure( 4, 36));
        $this->addPrimarySystem(28, new Structure( 4, 36));
        
        
        $this->hitChart = array(
                0=> array(
                        4 => "Structure",
                        6 => "Thruster",
						8 => "Cargo Bay",
						10 => "Class-S Missile Rack",
						12 => "Reload Rack",
                        14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
						7 => "Standard Particle Beam",
                        9 => "Class-D Missile Rack",
						10 => "Ballistic Mine Launcher",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        10 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }

}



?>
