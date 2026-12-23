<?php declare(strict_types=1);
class GromeCargoBarge extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 250;
		$this->faction = "Civilians";
        $this->phpclass = "GromeCargoBarge";
        $this->imagePath = "img/ships/GromeCargoBarge.png";
        $this->shipClass = "Grome Cargo Carge";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; 
		
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup

	    $this->notes = 'Antiquated Sensors (cannot be boosted)';
		
	    $this->notes = '<br>Unreliable Ship:';
   	    $this->notes .= '<br> - Vulnerable to Criticals';
 	    $this->notes .= '<br> - Sluggish';
		
		$this->fighters = array("cargo shuttles"=>6);     

		$this->isd = 2218;
        
		
		$this->critRollMod += 1;
		$this->iniativebonus = -7;
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';
		$this->enhancementOptionsDisabled[] = 'SLUGGISH';

        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 99; //cannot roll
        $this->pivotcost = 99;
        $this->iniativebonus = -11*5;

 	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(100); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoLShellBasic(), 100); //add full load of basic shells  
 
	    	    
		$this->enhancementOptionsEnabled[] = 'SHELL_HFLH';//add enhancement options for ammo - Heavy Flash Shell
	    $this->enhancementOptionsEnabled[] = 'SHELL_MFLH';//add enhancement options for ammo - Medium Flash Shell
	    $this->enhancementOptionsEnabled[] = 'SHELL_HSCT';//add enhancement options for ammo - Heavy Scatter Shell	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MSCT';//add enhancement options for ammo - Medium Scatter Shell	
	    $this->enhancementOptionsEnabled[] = 'SHELL_HHVY';//add enhancement options for ammo - Heavy Heavy Shell	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MHVY';//add enhancement options for ammo - Medium Heavy Shell 
	    $this->enhancementOptionsEnabled[] = 'SHELL_HLR';//add enhancement options for ammo - Heavy Long Range Shell	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MLR';//add enhancement options for ammo - Medium Long Range Shell	
	    $this->enhancementOptionsEnabled[] = 'SHELL_HULR';//add enhancement options for ammo - Heavy Ultra Long Range Shell	
        
        $this->addPrimarySystem(1, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(3, new AntiquatedScanner(3, 10, 4, 2));
        $this->addPrimarySystem(4, new GromeTargetingArray(2, 0, 0, 0, 360, 2, false, false)); //Armor, health, power, startarc, endarc, output, escort, base	
        $this->addPrimarySystem(5, new Engine(4, 28, 0, 8, 4));
		$this->addPrimarySystem(6, new Hangar(3, 6));
		$this->addPrimarySystem(7, new GromeFlakCannon(2, 4, 2, 0, 360));


        $this->addFrontSystem(8, new Thruster(3, 14, 0, 4, 1));
        $this->addFrontSystem(9, new ConnectionStrut(4));

        $this->addAftSystem(10, new Thruster(3, 15, 0, 4, 2));
        $this->addAftSystem(11, new ConnectionStrut(4));


        $this->addLeftSystem(12, new Thruster(3, 13, 0, 4, 3));
        $this->addLeftSystem(13, new ConnectionStrut(4));
        $this->addLeftSystem(14, new CargoBay(2,147));
		$this->addLeftSystem(15, new AmmoLightRailGun(2, 6, 3, 240, 0, $ammoMagazine));

        $this->addRightSystem(16, new Thruster(3, 13, 0, 4, 4));
        $this->addRightSystem(17, new ConnectionStrut(4));
        $this->addRightSystem(18, new CargoBay(2,147));
		$this->addRightSystem(19, new AmmoLightRailGun(2, 6, 3, 0, 120, $ammoMagazine));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure(4, 36));
        $this->addAftSystem(21, new Structure(4, 36));
        $this->addLeftSystem(22, new Structure(4, 56));
        $this->addRightSystem(23, new Structure(4, 56));
        $this->addPrimarySystem(25, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "Flak Cannon",
					12 => "Targeting Array",
					13 => "Engine",
					16 => "Scanner",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Cargo Bay",
					9 => "Light Railgun",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Cargo Bay",
					9 => "Light Railgun",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
		);
    }
}

?>
