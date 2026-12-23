<?php declare(strict_types=1);
class TrekNausicaanHeavyGliderEarly extends LCV{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 110;
        $this->faction = "Trek Playtest Other Factions";
        $this->phpclass = "TrekNausicaanHeavyGliderEarly";
        $this->imagePath = "img/ships/StarTrek/NausicaanHeavyGlider.png";
        $this->shipClass = "Nausicaan Heavy Glider (Early)";
		
	$this->variantOf = "Nausicaan Heavy Glider";
	$this->notes = "Does not require hangar.";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2140;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;

        $this->gravitic = true;    
        $this->turncost = 0.25;
        $this->turndelaycost = 0.25;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14 *5;
		$this->hangarRequired = ''; //no hangar required!

   		$this->enhancementOptionsEnabled[] = 'ELT_MRN'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MRN'; //To enable extra Marines enhancement

		$this->addFrontSystem(0, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(1, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(2, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(3, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance

		$this->addPrimarySystem(4, new Reactor(3, 10, 0, 2));
		$this->addPrimarySystem(5, new CnC(99, 1, 0, 0)); //C&C should be unhittable anyway
    	$sensors = new Scanner(3, 12, 4, 2);
			//$sensors->markLCV();
			$this->addPrimarySystem(6, $sensors);
	$impulseDrive = new TrekImpulseDrive(3,12,0,0,2);

	$projection = new TrekShieldProjection(1, 6, 3, 0, 360, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 1, 0, 360, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addPrimarySystem(7, $projector);
	$this->addPrimarySystem(8, $projection);
		$this->addFrontSystem(9, new TrekPlasmaBurst(2, 4, 2, 240, 360));
		$this->addFrontSystem(10, new LtPlasmaProjector(2, 6, 3, 240, 120));
		$this->addFrontSystem(11, new TrekPlasmaBurst(2, 4, 2, 0, 120));
		
        $this->addFrontSystem(12, new GrapplingClaw(5, 0, 0, 300, 60, 8, false));
	

		$warpNacelle = new TrekWarpDrive(2, 10, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(13, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(2, 10, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(14, $warpNacelle);
        $this->addPrimarySystem(15, $impulseDrive);

        $this->addPrimarySystem(17, new Structure(3, 30));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Structure",
			10 => "1:Grappling Claw",
			12 => "1:Light Plasma Projector",
			14 => "1:Plasma Burst",
			15 => "0:Shield Projector",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:Scanner",
		),

		1=> array(
			9 => "Structure",
			10 => "1:Grappling Claw",
			12 => "1:Light Plasma Projector",
			14 => "1:Plasma Burst",
			15 => "0:Shield Projector",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:Scanner",
		),

		2=> array(
			9 => "Structure",
			10 => "1:Grappling Claw",
			12 => "1:Light Plasma Projector",
			14 => "1:Plasma Burst",
			15 => "0:Shield Projector",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:Scanner",
		),		

	);

        
        }
    }
?>