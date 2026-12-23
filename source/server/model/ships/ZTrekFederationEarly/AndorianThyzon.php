<?php declare(strict_types=1);
class AndorianThyzon extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 340;
        $this->faction = "StarTrek (early) Federation";
        $this->phpclass = "AndorianThyzon";
        $this->imagePath = "img/ships/StarTrek/AndorianThyzon.png";
        $this->shipClass = "Andorian Thyzon Frigate";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2148;

	$this->fighters = array("Shuttlecraft"=>1);
		$this->customFighter = array("Andorian small craft"=>1); //can deploy small craft with Andorian crew
        
        $this->forwardDefense = 11;
        $this->sideDefense = 14;
        
        $this->agile = true;
        $this->gravitic = true;  
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus =  13 *5; 

        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 4));
        $this->addPrimarySystem(3, new Hangar(3, 1));
	$this->addPrimarySystem(4, new SWTractorBeam(2,0,360,1));
	$impulseDrive = new TrekImpulseDrive(3,16,0,1,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency


		$projection = new TrekShieldProjection(2, 12, 5, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(2, 6, 1, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(5, $projector);
			$projector = new TrekShieldProjector(2, 6, 1, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(6, $projector);
		$this->addFrontSystem(7, $projection);
        	$this->addFrontSystem(8, new ParticleCannon(3, 8, 6, 300, 60));

        	$this->addAftSystem(9, new LightParticleCannon(2, 6, 4, 240, 60));
        	$this->addAftSystem(10, new LightParticleCannon(2, 6, 4, 300, 120));
		$warpNacelle = new TrekWarpDrive(3, 9, 0, 2); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(11, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 9, 0, 2); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(12, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 9, 0, 2); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(13, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 9, 0, 2); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(14, $warpNacelle);

		$projection = new TrekShieldProjection(1, 9, 4, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 4, 1, 1, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(15, $projector);
			$projector = new TrekShieldProjector(1, 4, 1, 1, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(16, $projector);
		$this->addAftSystem(17, $projection);

		
		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(18, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(19, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(20, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(21, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance   
        $this->addPrimarySystem(22, $impulseDrive);

        $this->addPrimarySystem(24, new Structure(3, 40));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			2 => "2:Nacelle",
			7 => "Structure",
			9 => "Tractor Beam",
			12 => "Hangar",			
			14 => "Scanner",
			16 => "Engine",
			18 => "Reactor",
			20 => "C&C",
		),

		1=> array(
		    2 => "Shield Projector",
			6 => "Particle Cannon",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
		    2 => "Shield Projector",
			7 => "Nacelle",
			10 => "Light Particle Cannon",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>