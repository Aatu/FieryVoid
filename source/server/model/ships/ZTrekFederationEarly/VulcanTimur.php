<?php declare(strict_types=1);
class VulcanTimur extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 380;
        $this->faction = "StarTrek (early) Federation";
        $this->phpclass = "VulcanTimur";
        $this->imagePath = "img/ships/StarTrek/VulcanSurak.png";
        $this->shipClass = "Vulcan Ti'Mur Science Vessel";
		$this->occurence = "uncommon";
		$this->variantOf = "Vulcan Surak Light Cruiser";

	$this->unofficial = true;
        $this->canvasSize = 200;
	$this->isd = 2142;

	$this->fighters = array("Shuttlecraft"=>3);
		$this->customFighter = array("Vulcan small craft"=>3); //can deploy small craft with Vulcan crew
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->gravitic = true;  
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus =  10 *5; //deliberately lowered compared to standard MCV

        $this->addPrimarySystem(0, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(3, 10, 7, 7));
        $this->addPrimarySystem(3, new Hangar(3, 3, 3));
	$this->addPrimarySystem(4, new SWTractorBeam(2,0,360,1));
	$impulseDrive = new TrekImpulseDrive(3,20,0,1,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency


		$projection = new TrekShieldProjection(2, 12, 5, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(0, 4, 1, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(5, $projector);
			$projector = new TrekShieldProjector(0, 4, 1, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(6, $projector);
		$this->addFrontSystem(7, $projection);
		$this->addFrontSystem(8, new TrekPhaseCannon(3, 6, 4, 270, 90));
		$this->addFrontSystem(9, new CargoBay(2, 12));
		$this->addFrontSystem(10, new CargoBay(2, 12));
	    
		$warpNacelle = new TrekWarpDrive(3, 12, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(11, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 12, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(12, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 12, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(13, $warpNacelle);
		$this->addAftSystem(14, new TrekPhaseCannon(2, 6, 4, 90, 270));


		$projection = new TrekShieldProjection(2, 12, 5, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(0, 4, 1, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(15, $projector);
			$projector = new TrekShieldProjector(0, 4, 1, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(16, $projector);
		$this->addAftSystem(17, $projection);
		
		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(18, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(19, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(20, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(21, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance   
        $this->addPrimarySystem(22, $impulseDrive);

        $this->addPrimarySystem(24, new Structure(3, 60));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			2 => "2:Nacelle",
			7 => "Structure",
			9 => "Tractor Beam",
			12 => "Hangar",			
			14 => "ELINT Scanner",
			16 => "Engine",
			18 => "Reactor",
			20 => "C&C",
		),

		1=> array(
		    2 => "Shield Projector",
			5 => "Phase Cannon",
			9 => "Cargo Bay",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
		    2 => "Shield Projector",
			8 => "Nacelle",
			10 => "Phase Cannon",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
