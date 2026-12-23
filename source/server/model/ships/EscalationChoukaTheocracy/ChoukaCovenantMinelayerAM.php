<?php declare(strict_types=1);
class ChoukaCovenantMinelayerAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaCovenantMinelayerAM";
        $this->imagePath = "img/ships/EscalationWars/ChoukaCovenant.png";
        $this->shipClass = "Covenant Minelayer";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 10;

		$this->isd = 1957;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;

		$this->IFFSystem = false;        

	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(64); //80+20 Basic, 80 Intercept and up to 40 Mines
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoVedasA(), 0); //add full load of basic missiles
//	    $ammoMagazine->addAmmoEntry(new AmmoVedasB(), 0); //add full load of basic missiles
//	    $ammoMagazine->addAmmoEntry(new AmmoVedasC(), 0); //add full load of basic missiles

		$this->enhancementOptionsEnabled[] = 'MINE_AML';//add enhancement options for mines - Vedas-A Mines
		$this->enhancementOptionsEnabled[] = 'MINE_BML';//add enhancement options for mines - Vedas-B Mines
		$this->enhancementOptionsEnabled[] = 'MINE_CML';//add enhancement options for mines - Vedas-C Mines
		$this->enhancementOptionsEnabled[] = 'IFF_SYS'; //Abilty to choose IFF enhancement.		 		 		  	    	    	    
        
        $this->addPrimarySystem(1, new Reactor(3, 18, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 12, 6, 6));
        $this->addPrimarySystem(4, new Engine(3, 15, 0, 9, 4));
		$this->addPrimarySystem(5, new Hangar(3, 12, 4));
   
        $this->addFrontSystem(6, new Thruster(2, 11, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(2, 11, 0, 4, 1));
		$this->addFrontSystem(8, new EWPointPlasmaGun(2, 3, 2, 270, 90));
		$this->addFrontSystem(9, new EWPointPlasmaGun(2, 3, 2, 270, 90));
		$this->addFrontSystem(10, new ChoukaMineLauncher(2, 0, 0, 300, 60, $ammoMagazine, false));
		$this->addFrontSystem(11, new ChoukaMineLauncher(2, 0, 0, 300, 60, $ammoMagazine, false));
		$this->addFrontSystem(12, new ChoukaMineLauncher(2, 0, 0, 300, 60, $ammoMagazine, false));

        $this->addAftSystem(13, new Thruster(2, 21, 0, 9, 2));
		$this->addAftSystem(14, new ChoukaMineLauncher(2, 0, 0, 120, 240, $ammoMagazine, false));
		$this->addAftSystem(15, new EWPointPlasmaGun(2, 3, 2, 90, 270));
		$this->addAftSystem(16, new EWPointPlasmaGun(2, 3, 2, 90, 270));
		$this->addAftSystem(17, new CargoBay(2, 24));
		$this->addAftSystem(18, new CargoBay(2, 24));

        $this->addLeftSystem(19, new HeavyPlasma(3, 8, 5, 240, 360));
		$this->addLeftSystem(20, new ChoukaMineLauncher(2, 0, 0, 240, 360, $ammoMagazine, false));
		$this->addLeftSystem(21, new ChoukaMineLauncher(2, 0, 0, 240, 360, $ammoMagazine, false));
        $this->addLeftSystem(22, new Thruster(2, 15, 0, 3, 3));
		$this->addLeftSystem(23, new CargoBay(2, 30));
		
        $this->addRightSystem(24, new HeavyPlasma(3, 8, 5, 0, 120));
		$this->addRightSystem(25, new ChoukaMineLauncher(2, 0, 0, 0, 120, $ammoMagazine, false));
		$this->addRightSystem(26, new ChoukaMineLauncher(2, 0, 0, 0, 120, $ammoMagazine, false));
        $this->addRightSystem(27, new Thruster(2, 15, 0, 3, 4));
		$this->addRightSystem(28, new CargoBay(2, 30));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure(3, 60));
        $this->addAftSystem(30, new Structure(3, 60));
        $this->addLeftSystem(31, new Structure(3, 64));
        $this->addRightSystem(32, new Structure(3, 64));
        $this->addPrimarySystem(34, new Structure(3, 68));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					8 => "Mine Launcher",
					10 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					7 => "Mine Launcher",
					10 => "Cargo Bay",
					12 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					5 => "Heavy Plasma Cannon",
					8 => "Mine Launcher",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					5 => "Heavy Plasma Cannon",
					8 => "Mine Launcher",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
