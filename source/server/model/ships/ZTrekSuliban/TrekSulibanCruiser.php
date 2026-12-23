<?php declare(strict_types=1);
class TrekSulibanCruiser extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 425;
        $this->faction = "StarTrek (early) Suliban";
        $this->phpclass = "TrekSulibanCruiser";
        $this->imagePath = "img/ships/StarTrek/SulibanCruiser.png";
        $this->shipClass = "Suliban Cruiser";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2145;
        $this->fighters = array("normal"=>6);
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->gravitic = true;  
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus =  10 *5; 

        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 2));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 4, 5));
        $this->addPrimarySystem(3, new Hangar(3, 6));
	$impulseDrive = new TrekImpulseDrive(4,20,0,2,2); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency

        $this->addFrontSystem(4, new ParticleCutter(4, 8, 3, 300, 60));
        $this->addFrontSystem(5, new ParticleCutter(4, 8, 3, 300, 60));
	$lightgun = new SWMediumLaser(2, 240, 120, 4);
	$lightgun->displayName = "Defense Guns";
	$this->addFrontSystem(6, $lightgun);


		$warpNacelle = new TrekWarpDrive(3, 14, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(7, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 14, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(8, $warpNacelle);

	$lightgun = new SWMediumLaser(2, 120, 360, 4);
	$lightgun->displayName = "Defense Guns";
	$this->addAftSystem(9, $lightgun);
	$lightgun = new SWMediumLaser(2, 0, 240, 4);
	$lightgun->displayName = "Defense Guns";
	$this->addAftSystem(10, $lightgun);

		$projection = new TrekShieldProjection(0, 20, 6, 0, 360, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 8, 2, 4, 0, 360, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(11, $projector);
			$projector = new TrekShieldProjector(1, 8, 2, 4, 0, 360, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(12, $projector);
		$this->addAftSystem(13, $projection);

		
		//technical thrusters - unlimited, like for LCVs		
		$this->addFrontSystem(14, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(15, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance   
		$this->addPrimarySystem(16, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(17, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
        $this->addPrimarySystem(18, $impulseDrive);

        $this->addPrimarySystem(20, new Structure(4, 44));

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
			3 => "Particle Cutter",
			5 => "Defense Guns",
			6 => "2:Shield Projector",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
		    2 => "Shield Projector",
			5 => "Defense Guns",
			10 => "Nacelle",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>