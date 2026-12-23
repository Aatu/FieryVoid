<?php declare(strict_types=1);
class TrekFederationDeltaFFBeta extends LCV{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 170;
        $this->faction = "StarTrek (early) Federation";
        $this->phpclass = "TrekFederationDeltaFFBeta";
        $this->imagePath = "img/ships/StarTrek/DeltaClass.png";
        $this->shipClass = "Delta Frigate Beta";
	$this->variantOf = "Delta Frigate Alpha";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2150;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;

		$this->notes = "Does not require hangar.";

        $this->gravitic = true;    
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 12 *5; //deliberately lowered compared to standard LCV
		$this->hangarRequired = ''; //no hangar required!



	$this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
	$this->addPrimarySystem(1, new CnC(99, 1, 0, 0)); //C&C should be unhittable anyway
	    	$sensors = new Scanner(3, 12, 4, 3);
		//$sensors->markLCV();//let's give Beta regular Sensors...
		$this->addPrimarySystem(2, $sensors);
	$impulseDrive = new TrekImpulseDrive(3,10,0,0,2);

/*
		$polarizedhullplating = new AbsorbtionShield(2,4,2,1,0,360);  //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$polarizedhullplating->displayName = "Polarized Hull Plating";
		$this->addPrimarySystem($polarizedhullplating);
	*/		
		$projection = new TrekShieldProjection(1, 6, 3, 0, 360, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->displayName = "Polarized Hull Plating";
		$this->addPrimarySystem(3, $projection);
		
		$this->addFrontSystem(4, new TrekPhaseCannon(3, 6, 4, 180, 30));
		$this->addFrontSystem(5, new TrekPhaseCannon(3, 6, 4, 330, 180));

		$warpNacelle = new TrekWarpDrive(2, 10, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(6, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(2, 10, 0, 3); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(7, $warpNacelle);


	$this->addFrontSystem(8, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(9, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(10, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(11, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
        $this->addPrimarySystem(12, $impulseDrive);

        $this->addPrimarySystem(14, new Structure(3, 30));

	//d20 hit chart
	$this->hitChart = array( //differences are deliberate
		
		0=> array(
			13 => "Structure",
			15 => "1:Phase Cannon",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:Scanner",
		),

		1=> array(
			13 => "Structure",
			16 => "1:Phase Cannon",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:Scanner",
		),

		2=> array(
			12 => "Structure",
			14 => "1:Phase Cannon",
			17 => "2:Nacelle",
			18 => "0:Engine",
			19 => "0:Reactor",
			20 => "0:Scanner",
		),

	);

        
        }
    }
?>