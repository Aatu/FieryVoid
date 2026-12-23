<?php declare(strict_types=1);
class TrekSulibanCarrier extends HeavyCombatVessel{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "StarTrek (early) Suliban";
        $this->phpclass = "TrekSulibanCarrier";
        $this->imagePath = "img/ships/StarTrek/SulibanCarrier.png";
        $this->shipClass = "Suliban Carrier";

	$this->unofficial = true;
	$this->isd = 2145;
        $this->fighters = array("normal"=>24);
        
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->gravitic = true;  
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 3;
        $this->iniativebonus =  5 *5; 

        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 2));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 5));
	$lightgun = new SWMediumLaser(2, 180, 60, 4);
	$lightgun->displayName = "Defense Guns";
	$this->addPrimarySystem(3, $lightgun);
	$lightgun = new SWMediumLaser(2, 300, 180, 4);
	$lightgun->displayName = "Defense Guns";
	$this->addPrimarySystem(4, $lightgun);
	$impulseDrive = new TrekImpulseDrive(4,20,0,2,2); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency

        $this->addFrontSystem(5, new ParticleCutter(4, 8, 3, 300, 60));
	$lightgun = new SWMediumLaser(2, 180, 60, 4);
	$lightgun->displayName = "Defense Guns";
	$this->addFrontSystem(6, $lightgun);
	$lightgun = new SWMediumLaser(2, 300, 180, 4);
	$lightgun->displayName = "Defense Guns";
	$this->addFrontSystem(7, $lightgun);
        $this->addFrontSystem(8, new Hangar(3, 6));
        $this->addFrontSystem(9, new Hangar(3, 6));

		$projection = new TrekShieldProjection(0, 20, 6, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 8, 2, 4, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(10, $projector);
			$projector = new TrekShieldProjector(1, 8, 2, 4, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(11, $projector);
		$this->addFrontSystem(12, $projection);

		$warpNacelle = new TrekWarpDrive(3, 30, 0, 6); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(13, $warpNacelle);


	$lightgun = new SWMediumLaser(2, 120, 360, 4);
	$lightgun->displayName = "Defense Guns";
	$this->addAftSystem(14, $lightgun);
	$lightgun = new SWMediumLaser(2, 0, 240, 4);
	$lightgun->displayName = "Defense Guns";
	$this->addAftSystem(15, $lightgun);
        $this->addAftSystem(16, new Hangar(3, 6));
        $this->addAftSystem(17, new Hangar(3, 6));

		$projection = new TrekShieldProjection(0, 18, 6, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 8, 2, 4, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(18, $projector);
			$projector = new TrekShieldProjector(1, 8, 2, 4, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(19, $projector);
		$this->addAftSystem(20, $projection);

		
		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(21, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(22, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance   
		$this->addPrimarySystem(23, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(24, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
        $this->addPrimarySystem(25, $impulseDrive);

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 4, 40));
        $this->addAftSystem(27, new Structure( 4, 40));
        $this->addPrimarySystem(29, new Structure( 4, 40));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			2 => "2:Nacelle",
			8 => "Structure",
			11 => "Defense Guns",			
			14 => "Scanner",
			17 => "Engine",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
		    2 => "Shield Projector",
			4 => "Particle Cutter",
			6 => "Defense Guns",
			9 => "Hangar",	
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			2 => "Shield Projector",
			5 => "Nacelle",
			7 => "Defense Guns",
			10 => "Hangar",	
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>