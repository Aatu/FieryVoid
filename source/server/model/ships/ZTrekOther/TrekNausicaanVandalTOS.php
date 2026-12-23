<?php declare(strict_types=1);
class TrekNausicaanVandalTOS extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Trek Playtest Other Factions";
        $this->phpclass = "TrekNausicaanVandalTOS";
        $this->imagePath = "img/ships/StarTrek/NausicaanVandal.png";
        $this->shipClass = "Nausicaan Vandal Destroyer (Upgraded)";

	$this->unofficial = true;
        $this->occurence = "common";

        $this->canvasSize = 100;
	$this->isd = 2260;
	$this->fighters = array("heavy"=>6,"Shuttlecraft"=>1);
	$this->customFighter = array("Nausicaan small craft"=>7); //can deploy small craft with Nausicaan crew
        
        $this->forwardDefense = 11;
        $this->sideDefense = 15;
        
        $this->gravitic = true;  
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus =  12 *5; 

        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 4, 4));
        $this->addPrimarySystem(3, new Hangar(3, 7));
	$impulseDrive = new TrekImpulseDrive(5,20,0,2,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency


		$projection = new TrekShieldProjection(3, 15, 7, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(2, 8, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(4, $projector);
			$projector = new TrekShieldProjector(2, 8, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(5, $projector);
		$this->addFrontSystem(6, $projection);
		$this->addFrontSystem(7, new PlasmaProjector(4, 8, 5, 300, 60));
        	$this->addFrontSystem(8, new PlasmaWaveTorpedo(4, 7, 4, 300, 60));      	
		$this->addFrontSystem(9, new EWPointPlasmaGun(2, 3, 2, 240, 90));
		$this->addFrontSystem(10, new EWPointPlasmaGun(2, 3, 2, 270, 120));


		$this->addAftSystem(11, new LtPlasmaProjector(2, 6, 3, 90, 270));
        	$this->addAftSystem(12, new EWPointPlasmaGun(2, 3, 2, 180, 360));
        	$this->addAftSystem(13, new EWPointPlasmaGun(2, 3, 2, 0, 180));
		$this->addAftSystem(14, new EWDualRocketLauncher(3, 6, 2, 210, 90));
		$this->addAftSystem(15, new EWDualRocketLauncher(3, 6, 2, 270, 150));
		$warpNacelle = new TrekWarpDrive(3, 16, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(16, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 16, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(17, $warpNacelle);


		$projection = new TrekShieldProjection(3, 12, 6, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(2, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(18, $projector);
			$projector = new TrekShieldProjector(2, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(19, $projector);
		$this->addAftSystem(20, $projection);

		
		//technical thrusters - unlimited, like for LCVs		
		$this->addFrontSystem(21, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(22, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance   
		$this->addPrimarySystem(23, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(24, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance
        $this->addPrimarySystem(25, $impulseDrive);

        $this->addPrimarySystem(27, new Structure(3, 40));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			4 => "2:Nacelle",
			10 => "Structure",
			12 => "Hangar",			
			14 => "Scanner",
			16 => "Engine",
			18 => "Reactor",
			20 => "C&C",
		),

		1=> array(
		    2 => "Shield Projector",
			4 => "Point Plasma Gun",
			6 => "Plasma Projector",
			7 => "Plasma Wave",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			2 => "Shield Projector",
			7 => "Nacelle",
			9 => "Dual Rocket Launcher",
			11 => "Point Plasma Gun",
			12 => "Light Plasma Projector",
			18 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>