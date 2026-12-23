<?php declare(strict_types=1);
class TrekFederationYClass extends MediumShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 140;
        $this->faction = "StarTrek (early) Federation";
        $this->phpclass = "TrekFederationYClass";
        $this->imagePath = "img/ships/StarTrek/YClassFreighter.png";
        $this->shipClass = "Y-Class Freighter";
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2145;
	
		$this->notes = "Civilian freighter.";

	$this->fighters = array("Shuttlecraft"=>1);
		$this->customFighter = array("Human small craft"=>1); //can deploy small craft with Human crew
        
        $this->forwardDefense = 13;
        $this->sideDefense = 16;

        $this->gravitic = true;    
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 3 *5; //deliberately lowered compared to standard MCV


		$cA = new CargoBay(2, 20);
		$cB = new CargoBay(2, 20);
		$cC = new CargoBay(2, 20);
		$cD = new CargoBay(2, 20);
		$cE = new CargoBay(2, 20);
		$cF = new CargoBay(2, 20);
		$cG = new CargoBay(2, 20);
		$cH = new CargoBay(2, 20);
		
		$cA->displayName = "Cargo Container A";
		$cB->displayName = "Cargo Container B";
		$cC->displayName = "Cargo Container C";
		$cD->displayName = "Cargo Container D";
		$cE->displayName = "Cargo Container E";
		$cF->displayName = "Cargo Container F";
		$cG->displayName = "Cargo Container G";
		$cH->displayName = "Cargo Container H";

        $this->addPrimarySystem(0, new Reactor(3, 6, 0, 2));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 6, 3, 2));
	$impulseDrive = new TrekImpulseDrive(3,15,0,0,2);
        $this->addPrimarySystem(3, new Hangar(2, 1));
	$this->addPrimarySystem(4, new TrekPlasmaBurst(2, 4, 2, 0, 360));
	$this->addPrimarySystem(5, new TrekPlasmaBurst(2, 4, 2, 0, 360));

        $this->addFrontSystem(6, $cA);
        $this->addFrontSystem(7, $cB);
        $this->addFrontSystem(8, $cC);
        $this->addFrontSystem(9, $cD);
        $this->addFrontSystem(10, $cE);
        $this->addFrontSystem(11, $cF);
	    
		$warpNacelle = new TrekWarpDrive(2, 10, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(12, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(2, 10, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(13, $warpNacelle);

        $this->addAftSystem(14, $cG);
        $this->addAftSystem(15, $cH);

		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(16, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(17, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(18, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(19, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance   
        $this->addPrimarySystem(20, $impulseDrive);

        $this->addPrimarySystem(22, new Structure(2, 35));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			2 => "2:Nacelle",
			6 => "Structure",
			9 => "Plasma Burst",
			12 => "Hangar",			
			14 => "Scanner",
			16 => "Engine",
			18 => "Reactor",
			20 => "C&C",
		),
		1=> array(
        		2 => "Cargo Container A",
        		4 => "Cargo Container B",
        		6 => "Cargo Container C",
        		8 => "Cargo Container D",
        		10 => "Cargo Container E",
        		12 => "Cargo Container F",
			13 => "0:Plasma Burst",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
		    4 => "Nacelle",
        		8 => "Cargo Container G",
        		12 => "Cargo Container H",
			13 => "0:Plasma Burst",
			17 => "Structure",
			20 => "Primary",
		),
	);

        
        }
    }
?>
