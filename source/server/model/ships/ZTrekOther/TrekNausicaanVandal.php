<?php declare(strict_types=1);
class TrekNausicaanVandal extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 375;
        $this->faction = "Trek Playtest Other Factions";
        $this->phpclass = "TrekNausicaanVandal";
        $this->imagePath = "img/ships/StarTrek/NausicaanVandal.png";
        $this->shipClass = "Nausicaan Vandal Destroyer";
	$this->variantOf = "Nausicaan Vandal Destroyer (Upgraded)";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2160;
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
        $this->iniativebonus =  11 *5; 

        $this->addPrimarySystem(0, new Reactor(3, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 4, 4));
        $this->addPrimarySystem(3, new Hangar(3, 7));
	$impulseDrive = new TrekImpulseDrive(3,16,0,1,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency


		$projection = new TrekShieldProjection(3, 12, 6, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(2, 6, 1, 1, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(4, $projector);
			$projector = new TrekShieldProjector(2, 6, 1, 1, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(5, $projector);
		$this->addFrontSystem(6, $projection);
		$this->addFrontSystem(7, new PlasmaProjector(4, 8, 5, 300, 60));
		$this->addFrontSystem(8, new EWDualRocketLauncher(3, 6, 2, 270, 90));
		$this->addFrontSystem(9, new LtPlasmaProjector(2, 6, 3, 240, 120));

		$this->addAftSystem(10, new LtPlasmaProjector(2, 6, 3, 180, 360));
		$this->addAftSystem(11, new LtPlasmaProjector(2, 6, 3, 0, 180));
		$this->addAftSystem(12, new EWDualRocketLauncher(3, 6, 2, 240, 60));
		$this->addAftSystem(13, new EWDualRocketLauncher(3, 6, 2, 300, 120));
		$warpNacelle = new TrekWarpDrive(3, 15, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(14, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 15, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(15, $warpNacelle);


		$projection = new TrekShieldProjection(2, 12, 5, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(2, 6, 1, 1, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(16, $projector);
			$projector = new TrekShieldProjector(2, 6, 1, 1, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(17, $projector);
		$this->addAftSystem(18, $projection);

		
		//technical thrusters - unlimited, like for LCVs		
		$this->addFrontSystem(19, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(20, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance   
		$this->addPrimarySystem(21, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(22, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance
        $this->addPrimarySystem(23, $impulseDrive);

        $this->addPrimarySystem(25, new Structure(3, 40));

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
			4 => "Plasma Projector",
			5 => "Light Plasma Projector",
			6 => "Dual Rocket Launcher",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
		    2 => "Shield Projector",
			7 => "Nacelle",
			9 => "Dual Rocket Launcher",
			11 => "Light Plasma Projector",
			18 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>