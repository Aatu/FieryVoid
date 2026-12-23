<?php declare(strict_types=1);
class GromeGralacAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 900;
	$this->faction = "Grome Autocracy";
        $this->phpclass = "GromeGralacAM";
        $this->imagePath = "img/ships/GromeGroth.png";
        $this->shipClass = "Gralac Heavy Carrier";
			$this->variantOf = "Groth Gunship";
			$this->occurence = "rare";
        $this->limited = 33;
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side

	    $this->notes = 'Antiquated Sensors (cannot be boosted)';
	    $this->notes .= '<br>Inadequate Hangars';		

        $this->fighters = array("normal"=>54);

		$this->isd = 2260;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 19;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 99; //cannot roll
        $this->pivotcost = 4;
        $this->iniativebonus = 0;

 
 	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(200); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoMShellBasic(), 200); //add full load of basic shells       

	    $this->enhancementOptionsEnabled[] = 'SHELL_MFLH';//add enhancement options for ammo - Medium Flash Shell	    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MSCT';//add enhancement options for ammo - Medium Scatter Shell		    
	    $this->enhancementOptionsEnabled[] = 'SHELL_MHVY';//add enhancement options for ammo - Medium Heavy Shell
	    $this->enhancementOptionsEnabled[] = 'SHELL_MLR';//add enhancement options for ammo - Medium Long Range Shell	
        
        $this->addPrimarySystem(1, new Reactor(4, 23, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(3, new AntiquatedScanner(3, 20, 6, 6));
        $this->addPrimarySystem(4, new GromeTargetingArray(2, 0, 0, 0, 360, 2, false, false)); //Armor, health, power, startarc, endarc, output, escort, base	
        $this->addPrimarySystem(5, new GromeTargetingArray(2, 0, 0, 0, 360, 2, false, false)); //Armor, health, power, startarc, endarc, output, escort, base
        $this->addPrimarySystem(6, new Engine(4, 28, 0, 8, 4));
		$hangarP = new Hangar(2, 8);
		$hangarP->inadequate = true; //Inadequate Hangars (Unreliable): see baseSystems Hangar::$inadequate
		$this->addPrimarySystem(7, $hangarP);
		$this->addPrimarySystem(8, new JumpEngine(4, 20, 4, 36));
		
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(11, new AmmoMediumRailGun(3, 9, 6, 300, 360, $ammoMagazine));
		$this->addFrontSystem(12, new AmmoMediumRailGun(3, 9, 6, 0, 60, $ammoMagazine));
        $this->addFrontSystem(13, new GromeFlakCannon(5, 4, 2, 240, 60));
        $this->addFrontSystem(14, new GromeFlakCannon(5, 4, 2, 300, 120));
        $this->addFrontSystem(15, new ConnectionStrut(4));

        $this->addAftSystem(16, new Thruster(3, 16, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(3, 16, 0, 4, 2));
		$this->addAftSystem(18, new AmmoMediumRailGun(3, 9, 6, 180, 240, $ammoMagazine));
		$this->addAftSystem(19, new AmmoMediumRailGun(3, 9, 6, 120, 180, $ammoMagazine));
        $this->addAftSystem(20, new ConnectionStrut(4));

        $this->addLeftSystem(21, new GromeFlakCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(22, new GromeFlakCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(23, new GromeFlakCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(24, new GromeFlakCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(25, new Thruster(3, 15, 0, 4, 3));
		$hangarL1 = new Hangar(3, 12); $hangarL1->inadequate = true; //Inadequate Hangars (Unreliable)
		$this->addLeftSystem(26, $hangarL1);
		$hangarL2 = new Hangar(3, 12); $hangarL2->inadequate = true; //Inadequate Hangars (Unreliable)
		$this->addLeftSystem(27, $hangarL2);
        $this->addLeftSystem(28, new ConnectionStrut(4));

        $this->addRightSystem(29, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(30, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(31, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(32, new GromeFlakCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(33, new Thruster(3, 15, 0, 4, 4));
		$hangarR1 = new Hangar(3, 12); $hangarR1->inadequate = true; //Inadequate Hangars (Unreliable)
		$this->addRightSystem(34, $hangarR1);
		$hangarR2 = new Hangar(3, 12); $hangarR2->inadequate = true; //Inadequate Hangars (Unreliable)
		$this->addRightSystem(35, $hangarR2);
        $this->addRightSystem(36, new ConnectionStrut(4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(37, new Structure(4, 94));
        $this->addAftSystem(38, new Structure(4, 90));
        $this->addLeftSystem(39, new Structure(4, 110));
        $this->addRightSystem(40, new Structure(4, 110));
        $this->addPrimarySystem(42, new Structure(4, 80));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Targeting Array",
					10 => "Jump Engine",
					13 => "Engine",
					16 => "Scanner",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					8 => "Medium Railgun",
					11 => "Flak Cannon",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Medium Railgun",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Hangar",
					10 => "Flak Cannon",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Hangar",
					10 => "Flak Cannon",
					15 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
		);
    }
}

?>
