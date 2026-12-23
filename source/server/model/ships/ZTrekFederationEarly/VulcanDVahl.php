<?php declare(strict_types=1);
class VulcanDVahl extends LCV{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 240;
        $this->faction = "StarTrek (early) Federation";
        $this->phpclass = "VulcanDVahl";
        $this->imagePath = "img/ships/StarTrek/VulcanDVahl.png";
        $this->shipClass = "Vulcan D'Vahl Light Explorer";
        $this->limited = 33;
		
		$this->notes = "Does not require hangar.";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 1900;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 13;

        $this->gravitic = true;    
        $this->turncost = 0.25;
        $this->turndelaycost = 0.25;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14 *5;
		$this->hangarRequired = ''; //no hangar required!


		$this->addFrontSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance

		$this->addPrimarySystem(4, new Reactor(3, 10, 0, 2));
		$this->addPrimarySystem(5, new CnC(99, 99, 0, 0)); //C&C should be unhittable anyway
    	$sensors = new ElintScanner(3, 12, 4, 4);
			//$sensors->markLCV();
			$this->addPrimarySystem(6, $sensors);
	$impulseDrive = new TrekImpulseDrive(3,20,0,2,2);

	$projection = new TrekShieldProjection(1, 12, 4, 0, 360, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 0, 360, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addPrimarySystem(7, $projector);
	$this->addPrimarySystem(8, $projection);
		$this->addFrontSystem(9, new TrekLtPhaseCannon(2, 4, 2, 180, 30));
		$this->addFrontSystem(10, new TrekLtPhaseCannon(2, 4, 2, 330, 180));
		$this->addAftSystem(11, new CargoBay(2, 20));

		$warpNacelle = new TrekWarpDrive(3, 12, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(12, $warpNacelle);
        $this->addPrimarySystem(13, $impulseDrive);

        $this->addPrimarySystem(15, new Structure(3, 25));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Structure",
			12 => "2:Cargo Bay",
			14 => "0:Shield Projector",
			16 => "1:Light Phase Cannon",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:ElInt Scanner",
		),

		1=> array(
			10 => "Structure",
			12 => "2:Cargo Bay",
			14 => "0:Shield Projector",
			16 => "1:Light Phase Cannon",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:ElInt Scanner",
		),

		2=> array(
			10 => "Structure",
			12 => "2:Cargo Bay",
			14 => "0:Shield Projector",
			15 => "1:Light Phase Cannon",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:ElInt Scanner",
		),

	);

        
        }
    }
?>
