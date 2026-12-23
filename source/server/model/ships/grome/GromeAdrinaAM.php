<?php declare(strict_types=1);
class GromeAdrinaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 700;
	$this->faction = "Grome Autocracy";
        $this->phpclass = "GromeAdrinaAM";
        $this->imagePath = "img/ships/GromeMogorta.png";
        $this->shipClass = "Adrina War Escort";
			$this->variantOf = "Mogorta Warship";
			$this->occurence = "rare";          
        $this->shipSizeClass = 3;
		$this->canvasSize = 165; //img has 200px per side

	    $this->notes = 'Antiquated Sensors (cannot be boosted)';
	    $this->notes .= '<br>Haphazard Targeting Systems';	    

		$this->isd = 2253;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 99; //cannot roll
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

 	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(100); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately 
	    $ammoMagazine->addAmmoEntry(new AmmoMShellBasic(), 100); //add full load of basic shells   
	    	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MFLH';//add enhancement options for ammo - Medium Flash Shell	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MSCT';//add enhancement options for ammo - Medium Scatter Shell		    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MHVY';//add enhancement options for ammo - Medium Heavy Shell		    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MLR';//add enhancement options for ammo - Medium Long Range Shell	    
        
        $this->addPrimarySystem(1, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(3, new AntiquatedScanner(3, 16, 5, 6));
        $targetingArray1 = new GromeTargetingArray(2, 0, 0, 0, 360, 2, true, false); //Armor, health, power, startarc, endarc, output, escort, base	
			$targetingArray1->markHaphazard();
			$this->addPrimarySystem(4, $targetingArray1);
        $targetingArray2 = new GromeTargetingArray(2, 0, 0, 0, 360, 3, true, false); //Armor, health, power, startarc, endarc, output, escort, base	
			$targetingArray2->markHaphazard();
			$this->addPrimarySystem(5, $targetingArray2);
        $targetingArray3 = new GromeTargetingArray(2, 0, 0, 0, 360, 2, true, false); //Armor, health, power, startarc, endarc, output, escort, base	
			$targetingArray3->markHaphazard();
			$this->addPrimarySystem(6, $targetingArray3);							 
        $this->addPrimarySystem(7, new Engine(4, 24, 0, 6, 4));
		$this->addPrimarySystem(8, new Hangar(2, 2, 2));
		$this->addPrimarySystem(9, new JumpEngine(4, 20, 4, 36));
		
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 2, 1));
		$this->addFrontSystem(12, new AmmoMediumRailGun(3, 9, 6, 300, 360, $ammoMagazine));
		$this->addFrontSystem(13, new AmmoMediumRailGun(3, 9, 6, 0, 60, $ammoMagazine));
		$targetingArray4 = new GromeTargetingArray(2, 0, 0, 240, 60, 3, true, false); //Armor, health, power, startarc, endarc, output, escort, base	
			$targetingArray4->markHaphazard();
			$this->addFrontSystem(14, $targetingArray4);
		$targetingArray5 = new GromeTargetingArray(2, 0, 0, 300, 120, 3, true, false); //Armor, health, power, startarc, endarc, output, escort, base	
			$targetingArray5->markHaphazard();
			$this->addFrontSystem(15, $targetingArray5);					
        $this->addFrontSystem(16, new ConnectionStrut(4));

        $this->addAftSystem(17, new Thruster(3, 16, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 16, 0, 3, 2));
		$targetingArray6 = new GromeTargetingArray(2, 0, 0, 120, 300, 3, true, false); //Armor, health, power, startarc, endarc, output, escort, base	
			$targetingArray6->markHaphazard();
			$this->addAftSystem(19, $targetingArray6);
		$targetingArray7 = new GromeTargetingArray(2, 0, 0, 60, 240, 3, true, false); //Armor, health, power, startarc, endarc, output, escort, base	
			$targetingArray7->markHaphazard();
			$this->addAftSystem(20, $targetingArray7);  			        		
        $this->addAftSystem(21, new ConnectionStrut(3));

        $this->addLeftSystem(22, new GromeFlakCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(23, new GromeFlakCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(24, new GromeFlakCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(25, new Thruster(3, 15, 0, 3, 3));
        $this->addLeftSystem(26, new ConnectionStrut(3));

        $this->addRightSystem(27, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(28, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(29, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(30, new Thruster(3, 15, 0, 3, 4));
        $this->addRightSystem(31, new ConnectionStrut(3));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(32, new Structure(4, 84));
        $this->addAftSystem(33, new Structure(3, 80));
        $this->addLeftSystem(34, new Structure(3, 100));
        $this->addRightSystem(35, new Structure(3, 100));
        $this->addPrimarySystem(37, new Structure(4, 75));
		
		$this->hitChart = array(
			0=> array(
					7 => "Structure",
					9 => "Targeting Array",
					11 => "Jump Engine",
					13 => "Engine",
					16 => "Scanner",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Targeting Array",					
					8 => "Medium Railgun",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					10 => "Targeting Array",	
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			3=> array(
					6 => "Thruster",
					10 => "Flak Cannon",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			4=> array(
					6 => "Thruster",
					10 => "Flak Cannon",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
		);
    }
}

?>
