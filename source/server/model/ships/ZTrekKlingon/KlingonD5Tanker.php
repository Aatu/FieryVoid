<?php declare(strict_types=1);
class KlingonD5Tanker extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 355;
        $this->faction = "StarTrek Klingon";
        $this->phpclass = "KlingonD5Tanker";
        $this->imagePath = "img/ships/StarTrek/KlingonD5Tanker.png";
        $this->shipClass = "Klingon D5 Tanker";
		
		$this->occurence = "common";
		$this->variantOf = "Klingon D5 Cruiser";

		$this->unofficial = true;
        $this->canvasSize = 100;
		$this->isd = 2147;

		$this->fighters = array("Shuttlecraft"=>2);
		$this->customFighter = array("Klingon small craft"=>2); //can deploy small craft with Klingon crew
        
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->gravitic = true;  
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus =  9 *5;

		$this->trueStealth = true;
		$this->canPreOrder = true;

		$this->addPrimarySystem(0, new CloakingDevice(4, 10, 4, 0));
        $this->addPrimarySystem(1, new Reactor(4, 14, 0, 4));
        $this->addPrimarySystem(2, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 5, 5));
        $this->addPrimarySystem(4, new Hangar(4, 2));
		$this->addPrimarySystem(5, new MicroJumpSystem(4, 8, 0, 330, 30, 3, 4));   // Armor, health, power, start arc, end arc, distance, reload time 

		$impulseDrive = new TrekImpulseDrive(4,20,0,3,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency

		$projection = new TrekShieldProjection(2, 15, 5, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(2, 4, 1, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(6, $projector);
			$projector = new TrekShieldProjector(2, 4, 1, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(7, $projector);
		$this->addFrontSystem(8, $projection);

		$this->addFrontSystem(9, new TrekLightDisruptorArray(3, 6, 3, 240, 120));
		$this->addFrontSystem(10, new CargoBay(1, 10));
		$this->addFrontSystem(11, new CargoBay(1, 10));
		$this->addFrontSystem(12, new CargoBay(1, 10));
		$this->addFrontSystem(13, new CargoBay(1, 10));
		$this->addFrontSystem(14, new CargoBay(1, 10));
		$this->addFrontSystem(15, new CargoBay(1, 10));
		$this->addFrontSystem(16, new CargoBay(1, 10));
		$this->addFrontSystem(17, new CargoBay(1, 10));	
	    
		$warpNacelle = new TrekWarpDrive(3, 20, 0, 3); //armor, structure, power usage, impulse output
			$impulseDrive->addThruster($warpNacelle);
			$this->addAftSystem(18, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 20, 0, 3); //armor, structure, power usage, impulse output
			$impulseDrive->addThruster($warpNacelle);
			$this->addAftSystem(19, $warpNacelle);

		$this->addAftSystem(20, new TrekLightDisruptorArray(3, 6, 3, 120, 360));
		$this->addAftSystem(21, new TrekLightDisruptorArray(3, 6, 3, 0, 240));

		$projection = new TrekShieldProjection(1, 12, 3, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 4, 1, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(22, $projector);
		$this->addAftSystem(23, $projection);
		
		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(24, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(25, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(26, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(27, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance   
        $this->addPrimarySystem(28, $impulseDrive);

        $this->addPrimarySystem(30, new Structure(4, 50));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			3 => "2:Nacelle",
			6 => "Structure",
			8 => "Cloaking Device",
			11 => "Warp Drive",
			12 => "Hangar",		
			14 => "Scanner",
			16 => "Engine",
			18 => "Reactor",
			20 => "C&C",
		),

		1=> array(
		    2 => "Shield Projector",
			8 => "Cargo Bay",
			11 => "Light Disruptor Array",
			18 => "Structure",
			20 => "Primary",
		),

		2=> array(
		    2 => "Shield Projector",
			7 => "Nacelle",
			9 => "Light Disruptor Array",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }

?>