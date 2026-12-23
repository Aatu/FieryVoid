<?php declare(strict_types=1);
class ChoukaPledgeMinelayerAM extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 175;
        $this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaPledgeMinelayerAM";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRevelation.png";
        $this->shipClass = "Pledge Minelayer";
			$this->variantOf = "Revelation War Barge";
			$this->occurence = "uncommon";		
		$this->unofficial = true;
        $this->canvasSize = 75;
	    $this->isd = 1952;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = -20;

		$this->IFFSystem = false;        

	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(32); //80+20 Basic, 80 Intercept and up to 40 Mines
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoVedasA(), 0); //add full load of basic missiles
//	    $ammoMagazine->addAmmoEntry(new AmmoVedasB(), 0); //add full load of basic missiles
//	    $ammoMagazine->addAmmoEntry(new AmmoVedasC(), 0); //add full load of basic missiles

		$this->enhancementOptionsEnabled[] = 'MINE_AML';//add enhancement options for mines - Vedas-A Mines
		$this->enhancementOptionsEnabled[] = 'MINE_BML';//add enhancement options for mines - Vedas-B Mines
		$this->enhancementOptionsEnabled[] = 'MINE_CML';//add enhancement options for mines - Vedas-C Mines
		$this->enhancementOptionsEnabled[] = 'IFF_SYS'; //Abilty to choose IFF enhancement.		 		 		  	    	    	    
         
		$this->addPrimarySystem(1, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(2, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 10, 4, 4));
        $this->addPrimarySystem(4, new Engine(3, 10, 0, 6, 2));
        $this->addPrimarySystem(5, new Hangar(3, 4, 1));
		$this->addPrimarySystem(6, new CargoBay(3, 16));
        $this->addPrimarySystem(7, new Thruster(2, 11, 0, 3, 3));
        $this->addPrimarySystem(8, new Thruster(2, 11, 0, 3, 4));        
        
		$this->addFrontSystem(9, new ChoukaMineLauncher(2, 0, 0, 300, 60, $ammoMagazine, false));
		$this->addFrontSystem(10, new ChoukaMineLauncher(2, 0, 0, 300, 60, $ammoMagazine, false));
        $this->addFrontSystem(11, new LightPlasma(2, 4, 2, 300, 60));	
		$this->addFrontSystem(12, new EWPointPlasmaGun(1, 3, 2, 180, 360));
		$this->addFrontSystem(13, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addFrontSystem(14, new Thruster(2, 13, 0, 3, 1));

		$this->addAftSystem(15, new ChoukaMineLauncher(2, 0, 0, 120, 240, $ammoMagazine, false));
		$this->addAftSystem(16, new ChoukaMineLauncher(2, 0, 0, 120, 240, $ammoMagazine, false));
		$this->addAftSystem(17, new EWPointPlasmaGun(1, 3, 2, 180, 360));
		$this->addAftSystem(18, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addAftSystem(19, new Thruster(2, 18, 0, 6, 2));    
       
        $this->addPrimarySystem(21, new Structure(3, 56));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Cargo Bay",
			13 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			5 => "Light Plasma Cannon",
			7 => "Point Plasma Gun",
			11 => "Mine Launcher",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			7 => "Point Plasma Gun",
			11 => "Mine Launcher",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
