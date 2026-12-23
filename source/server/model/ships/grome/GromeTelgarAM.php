<?php declare(strict_types=1);
class GromeTelgarAM extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Grome Autocracy";
        $this->phpclass = "GromeTelgarAM";
        $this->imagePath = "img/ships/GromeTelgar.png";
        $this->shipClass = "Telgar Defense Frigate";
        $this->canvasSize = 75;
	    $this->isd = 2218;

	    $this->notes = 'Antiquated Sensors (cannot be boosted)';
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;

 	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(100); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately 
	    $ammoMagazine->addAmmoEntry(new AmmoLShellBasic(), 100); //add full load of basic shells  
	    	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_LFLH';//add enhancement options for ammo - Light Flash Shell
	    $this->enhancementOptionsEnabled[] = 'SHELL_LSCT';//add enhancement options for ammo - Light Scatter Shell	
	    $this->enhancementOptionsEnabled[] = 'SHELL_LHVY';//add enhancement options for ammo - Light Heavy Shell	    
	    
         
        $this->addPrimarySystem(1, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(2, new CnC(3, 12, 0, 0));
        $this->addPrimarySystem(3, new AntiquatedScanner(3, 12, 4, 4));
        $this->addPrimarySystem(4, new GromeTargetingArray(2, 0, 0, 0, 360, 2, false, false)); //Armor, health, power, startarc, endarc, output, escort, base
        $this->addPrimarySystem(5, new Engine(3, 16, 0, 6, 3));
        $this->addPrimarySystem(6, new Hangar(1, 1, 1));
        $this->addPrimarySystem(7, new Thruster(2, 13, 0, 3, 3));
        $this->addPrimarySystem(8, new Thruster(2, 13, 0, 3, 4));     
        $this->addPrimarySystem(9, new ConnectionStrut(3));
        
		$this->addFrontSystem(10, new AmmoLightRailGun(2, 6, 3, 300, 60, $ammoMagazine));
		$this->addFrontSystem(11, new AmmoLightRailGun(2, 6, 3, 300, 60, $ammoMagazine));
		$this->addFrontSystem(12, new GromeFlakCannon(2, 4, 2, 180, 360));
		$this->addFrontSystem(13, new GromeFlakCannon(2, 4, 2, 180, 360));
		$this->addFrontSystem(14, new GromeFlakCannon(2, 4, 2, 0, 180));
		$this->addFrontSystem(15, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addFrontSystem(16, new Thruster(2, 10, 0, 3, 1));
	    
        $this->addAftSystem(17, new Thruster(2, 8, 0, 3, 2));    
        $this->addAftSystem(18, new Thruster(2, 8, 0, 3, 2));    
		$this->addAftSystem(19, new GromeFlakCannon(2, 4, 2, 180, 360));
		$this->addAftSystem(20, new GromeFlakCannon(2, 4, 2, 180, 360));
		$this->addAftSystem(21, new GromeFlakCannon(2, 4, 2, 0, 180));
		$this->addAftSystem(22, new GromeFlakCannon(2, 4, 2, 0, 180));
       
        $this->addPrimarySystem(24, new Structure(3, 80));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			4 => "Thruster",
			7 => "Connection Strut",
			9 => "Targeting Array",
			12 => "Engine",
			15 => "Scanner",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			6 => "Light Railgun",
			10 => "Flak Cannon",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			10 => "Flak Cannon",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
