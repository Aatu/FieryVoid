<?php declare(strict_types=1);
class TrekNausicaanHeavyGlider extends LCV{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 250;
        $this->faction = "Trek Playtest Other Factions";
        $this->phpclass = "TrekNausicaanHeavyGlider";
        $this->imagePath = "img/ships/StarTrek/NausicaanHeavyGlider.png";
        $this->shipClass = "Nausicaan Heavy Glider";
		
	$this->notes = "Does not require hangar.";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2177;
        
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

		$this->addPrimarySystem(4, new Reactor(4, 16, 0, 2));
		$this->addPrimarySystem(5, new CnC(99, 1, 0, 0)); //C&C should be unhittable anyway
    	$sensors = new Scanner(3, 12, 4, 3);
			//$sensors->markLCV();
			$this->addPrimarySystem(6, $sensors);
	$impulseDrive = new TrekImpulseDrive(4,14,0,0,2);

	$projection = new TrekShieldProjection(2, 12, 4, 0, 360, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 1, 0, 360, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addPrimarySystem(7, $projector);
	$this->addPrimarySystem(8, $projection);

		$this->addFrontSystem(9, new EWPointPlasmaGun(3, 5, 2, 180, 30));
		$this->addFrontSystem(10, new EWPointPlasmaGun(3, 5, 2, 330, 180));

		$this->addFrontSystem(11, new TrekLightDisabler(3, 240, 120, 2));
		$this->addFrontSystem(12, new TrekLightDisabler(3, 240, 120, 2));

		$this->addFrontSystem(13, new TrekMediumDisabler(3, 300, 60, 2));
		
        $this->addFrontSystem(14, new GrapplingClaw(5, 0, 0, 300, 60, 8, false));


		$warpNacelle = new TrekWarpDrive(2, 10, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(15, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(2, 10, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(16, $warpNacelle);
        $this->addPrimarySystem(17, $impulseDrive);

        $this->addPrimarySystem(19, new Structure(4, 36));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Structure",
  			10 => "1:Grappling Claw",	
			12 => "1:Disabler",
			13 => "1:Light Disabler",
			15 => "1:Point Plasma Gun",
			16 => "0:Shield Projector",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:Scanner",
		),

		1=> array(
			9 => "Structure",
  			10 => "1:Grappling Claw",	
			12 => "1:Disabler",
			13 => "1:Light Disabler",
			15 => "1:Point Plasma Gun",
			16 => "0:Shield Projector",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:Scanner",
		),

		2=> array(
			9 => "Structure",
  			10 => "1:Grappling Claw",	
			12 => "1:Disabler",
			13 => "1:Light Disabler",
			15 => "1:Point Plasma Gun",
			16 => "0:Shield Projector",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:Scanner",
		),		

	);

        
        }
    }
?>