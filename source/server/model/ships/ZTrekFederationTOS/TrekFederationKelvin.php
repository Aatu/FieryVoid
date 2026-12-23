<?php declare(strict_types=1);
class TrekFederationKelvin extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 425;
        $this->faction = "StarTrek (TOS) Federation";
        $this->phpclass = "TrekFederationKelvin";
        $this->imagePath = "img/ships/StarTrek/FederationKelvin.png";
        $this->shipClass = "Kelvin Destroyer";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2230;

	$this->fighters = array("Shuttlecraft"=>20);
		$this->customFighter = array("Human small craft"=>20); //can deploy small craft with Human crew
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->gravitic = true;  
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 3;
        $this->iniativebonus = 8 *5;  //intentionally lowered

        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 2));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 5, 5));
        $this->addPrimarySystem(3, new Hangar(4, 20,20));
	$impulseDrive = new TrekImpulseDrive(4,24,0,4,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency

	$projection = new TrekShieldProjection(2, 20, 6, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(4, $projector);
		$projector = new TrekShieldProjector(2, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(5, $projector);
	$this->addFrontSystem(6, $projection);

	$this->addFrontSystem(7, new TrekLightPhaserLance(3, 0, 0, 240, 60));
	$this->addFrontSystem(8, new TrekLightPhaserLance(3, 0, 0, 270, 90));
	$this->addFrontSystem(9, new TrekLightPhaserLance(3, 0, 0, 300, 120));
	$this->addFrontSystem(10, new TrekPhasedPulseCannon(2, 0, 0, 240, 60));
	$this->addFrontSystem(11, new TrekPhasedPulseCannon(2, 0, 0, 300, 120));


	    
		$warpNacelle = new TrekWarpDrive(4, 40, 0, 6); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(12, $warpNacelle);


	$projection = new TrekShieldProjection(2, 20, 6, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(13, $projector);
		$projector = new TrekShieldProjector(2, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(14, $projector);
	$this->addAftSystem(15, $projection);

        $this->addAftSystem(16, new TrekPhasedPulseCannon(2, 0, 0, 90, 270));
	$this->addAftSystem(17, new TrekLightPhaserLance(3, 0, 0, 90, 270));


		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(18, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(19, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(20, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(21, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance   
        $this->addPrimarySystem(22, $impulseDrive);

        $this->addPrimarySystem(24, new Structure(4, 54));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			2 => "2:Nacelle",
			9 => "Structure",
			12 => "Hangar",			
			14 => "Scanner",
			16 => "Engine",
			18 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			2 => "Shield Projector",
		    6 => "Light Phaser Lance",
			8 => "Phased Pulse Cannon",
			10 => "0:Hangar",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
		    4 => "Nacelle",
			6 => "0:Hangar",	
			8 => "Shield Projector",
		    10 => "Light Phaser Lance",
			11 => "Phased Pulse Cannon",
			18 => "Structure",		
			20 => "Primary",
		),

	);

        
        }
    }
?>