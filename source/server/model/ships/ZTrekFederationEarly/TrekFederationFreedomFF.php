<?php declare(strict_types=1);
class TrekFederationFreedomFF extends MediumShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 150;
        $this->faction = "StarTrek (early) Federation";
        $this->phpclass = "TrekFederationFreedomFF";
        $this->imagePath = "img/ships/StarTrek/FederationFreedomFF.png";
        $this->shipClass = "Freedom Frigate (Early)";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2148;

	$this->fighters = array("Shuttlecraft"=>1);
		$this->customFighter = array("Human small craft"=>1); //can deploy small craft with Human crew
        
        $this->forwardDefense = 11;
        $this->sideDefense = 12;

        $this->gravitic = true;    
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 12 *5; //would be higher on modern vessel

        $this->addPrimarySystem(0, new Reactor(3, 6, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 7, 3, 2));
	$impulseDrive = new TrekImpulseDrive(3,14,0,2,2);
        $this->addPrimarySystem(3, new Hangar(2, 1));

		$projection = new TrekShieldProjection(1, 4, 3, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->displayName = "Polarized Hull Plating";
		$this->addFrontSystem(4, $projection);
		
		$pulsecannon = new ScatterPulsar(1, 4, 2, 180, 60);//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		//$pulsecannon->displayName = "Pulse Cannon";
		$this->addFrontSystem(5, $pulsecannon);
		$pulsecannon = new ScatterPulsar(1, 4, 2, 240, 120);//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		//$pulsecannon->displayName = "Pulse Cannon";
		$this->addFrontSystem(6, $pulsecannon);
		$pulsecannon = new ScatterPulsar(1, 4, 2, 300, 180);//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		//$pulsecannon->displayName = "Pulse Cannon";
		$this->addFrontSystem(7, $pulsecannon);
      		$this->addFrontSystem(8, new TrekSpatialTorp(2, 6, 1, 300, 60));

	    
		$warpNacelle = new TrekWarpDrive(3, 16, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(9, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 16, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(10, $warpNacelle);
	
		$projection = new TrekShieldProjection(1, 4, 3, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->displayName = "Polarized Hull Plating";
		$this->addAftSystem(11, $projection);


		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(12, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(13, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(14, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(15, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance   
        $this->addPrimarySystem(16, $impulseDrive);

        $this->addPrimarySystem(18, new Structure(3, 30));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			2 => "2:Nacelle",
			9 => "Structure",
			12 => "Hangar",			
			14 => "Scanner",
			16 => "Engine",
			18 => "Reactor",
			20 => "C&C",
		),


		1=> array(
		    4 => "Scatter Pulsar",
		    6 => "Spatial Torpedo",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
		    6 => "Nacelle",
			17 => "Structure",
			20 => "Primary",
		),
	);

        
        }
    }
?>