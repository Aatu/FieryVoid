<?php declare(strict_types=1);
class GromeTrokanAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 900;
	$this->faction = "Grome Autocracy";
        $this->phpclass = "GromeTrokanAM";
        $this->imagePath = "img/ships/GromeTrokan.png";
        $this->shipClass = "Trokan Flagship";
			$this->limited = 10;
        $this->shipSizeClass = 3;
		$this->canvasSize = 180; //img has 200px per side

	    $this->notes = 'Antiquated Sensors (cannot be boosted)';

        $this->fighters = array("normal"=>12);

		$this->isd = 2238;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 19;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 99; //cannot roll
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
 
 	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(450); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoHShellBasic(), 50); //add full load of basic shells  
	    $ammoMagazine->addAmmoEntry(new AmmoMShellBasic(), 400); //add full load of basic shells   
	    	    
		$this->enhancementOptionsEnabled[] = 'SHELL_HFLH';//add enhancement options for ammo - Heavy Flash Shell
	    $this->enhancementOptionsEnabled[] = 'SHELL_MFLH';//add enhancement options for ammo - Medium Flash Shell
	    $this->enhancementOptionsEnabled[] = 'SHELL_HSCT';//add enhancement options for ammo - Heavy Scatter Shell	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MSCT';//add enhancement options for ammo - Medium Scatter Shell	
	    $this->enhancementOptionsEnabled[] = 'SHELL_HHVY';//add enhancement options for ammo - Heavy Heavy Shell	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MHVY';//add enhancement options for ammo - Medium Heavy Shell	
	    $this->enhancementOptionsEnabled[] = 'SHELL_HLR';//add enhancement options for ammo - Heavy Long Range Shell	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MLR';//add enhancement options for ammo - Medium Long Range Shell	
	    $this->enhancementOptionsEnabled[] = 'SHELL_HULR';//add enhancement options for ammo - Heavy Ultra Long Range Shell		    

	            
        $this->addPrimarySystem(1, new Reactor(4, 25, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 30, 0, 0));
        $this->addPrimarySystem(3, new AntiquatedScanner(4, 20, 6, 6));
        $this->addPrimarySystem(4, new GromeTargetingArray(2, 0, 0, 0, 360, 2, false, false)); //Armor, health, power, startarc, endarc, output, escort, base	
        $this->addPrimarySystem(5, new GromeTargetingArray(2, 0, 0, 0, 360, 2, false, false)); //Armor, health, power, startarc, endarc, output, escort, base
        $this->addPrimarySystem(6, new Engine(4, 32, 0, 10, 4));
		$this->addPrimarySystem(7, new Hangar(3, 14));
		$this->addPrimarySystem(8, new JumpEngine(4, 20, 4, 36));
		
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(11, new AmmoHeavyRailGun(4, 0, 0, 330, 30, $ammoMagazine));	
		$this->addFrontSystem(12, new GromeFlakCannon(2, 4, 2, 240, 60));
		$this->addFrontSystem(13, new GromeFlakCannon(2, 4, 2, 300, 120));
        $this->addFrontSystem(14, new ConnectionStrut(4));

        $this->addAftSystem(15, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(3, 16, 0, 4, 2));
		$this->addAftSystem(18, new GromeFlakCannon(2, 4, 2, 120, 300));
		$this->addAftSystem(19, new GromeFlakCannon(2, 4, 2, 60, 240));
        $this->addAftSystem(20, new ConnectionStrut(4));

        $this->addLeftSystem(21, new GromeFlakCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(22, new GromeFlakCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(23, new GromeFlakCannon(2, 4, 2, 180, 360));
		$this->addLeftSystem(24, new AmmoMediumRailGun(3, 0, 0, 300, 360, $ammoMagazine));
		$this->addLeftSystem(25, new AmmoMediumRailGun(3, 0, 0, 300, 360, $ammoMagazine));
		$this->addLeftSystem(26, new AmmoMediumRailGun(3, 0, 0, 180, 240, $ammoMagazine));
		$this->addLeftSystem(27, new AmmoMediumRailGun(3, 0, 0, 180, 240, $ammoMagazine));
        $this->addLeftSystem(28, new Thruster(3, 10, 0, 3, 3));
        $this->addLeftSystem(29, new Thruster(3, 10, 0, 3, 3));
        $this->addLeftSystem(30, new ConnectionStrut(4));

        $this->addRightSystem(31, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(32, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(33, new GromeFlakCannon(2, 4, 2, 0, 180));
		$this->addRightSystem(34, new AmmoMediumRailGun(3, 0, 0, 0, 60, $ammoMagazine));
		$this->addRightSystem(35, new AmmoMediumRailGun(3, 0, 0, 0, 60, $ammoMagazine));
		$this->addRightSystem(36, new AmmoMediumRailGun(3, 0, 0, 120, 180, $ammoMagazine));
		$this->addRightSystem(37, new AmmoMediumRailGun(3, 0, 0, 120, 180, $ammoMagazine));
        $this->addRightSystem(38, new Thruster(3, 10, 0, 3, 4));
        $this->addRightSystem(39, new Thruster(3, 10, 0, 3, 4));
        $this->addRightSystem(40, new ConnectionStrut(4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(41, new Structure(4, 108));
        $this->addAftSystem(42, new Structure(4, 90));
        $this->addLeftSystem(43, new Structure(4, 110));
        $this->addRightSystem(44, new Structure(4, 110));
        $this->addPrimarySystem(46, new Structure(4, 88));
		
		$this->hitChart = array(
			0=> array(
					7 => "Structure",
					9 => "Targeting Array",
					11 => "Jump Engine",
					13 => "Engine",
					15 => "Scanner",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Heavy Railgun",
					11 => "Flak Cannon",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					10 => "Flak Cannon",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			3=> array(
					6 => "Thruster",
					9 => "Medium Railgun",
					12 => "Flak Cannon",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			4=> array(
					6 => "Thruster",
					9 => "Medium Railgun",
					12 => "Flak Cannon",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
		);
    }
}

?>
