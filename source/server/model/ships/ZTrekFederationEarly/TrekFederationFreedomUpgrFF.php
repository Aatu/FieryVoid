<?php declare(strict_types=1);
class TrekFederationFreedomUpgrFF extends MediumShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 300;
        $this->faction = "StarTrek (early) Federation";
        $this->phpclass = "TrekFederationFreedomUpgrFF";
        $this->imagePath = "img/ships/StarTrek/FederationFreedomFF.png";
        $this->shipClass = "Freedom Frigate Upgraded";
        $this->variantOf = "Freedom Frigate (Early)";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2168;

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

        $this->addPrimarySystem(0, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 9, 4, 4));
	$impulseDrive = new TrekImpulseDrive(3,14,0,3,2);
        $this->addPrimarySystem(3, new Hangar(2, 1));

		$projection = new TrekShieldProjection(1, 9, 3, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(0, 4, 1, 1, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(4, $projector);
			$projector = new TrekShieldProjector(0, 4, 1, 1, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(5, $projector);
		$this->addFrontSystem(6, $projection);
		
		$this->addFrontSystem(7, new TrekPhotonicTorp(2, 0, 0, 270, 90));	
		$this->addFrontSystem(8, new TrekPhasedPulseCannon(2, 0, 0, 240, 60));
		$this->addFrontSystem(9, new TrekPhasedPulseCannon(3, 0, 0, 270, 90));
		$this->addFrontSystem(10, new TrekPhasedPulseCannon(2, 0, 0, 300, 120));

	    
		$warpNacelle = new TrekWarpDrive(3, 16, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(11, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 16, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(12, $warpNacelle);
	
		$projection = new TrekShieldProjection(1, 9, 3, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(0, 4, 1, 1, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(13, $projector);
		$this->addAftSystem(14, $projection);


		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(15, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(16, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(17, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(18, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance   
        $this->addPrimarySystem(19, $impulseDrive);

        $this->addPrimarySystem(21, new Structure(3, 33));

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
			2 => "Shield Projector",
			6 => "Phased Pulse Cannon",
			8 => "Photonic Torpedo",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			2 => "Shield Projector",
			8 => "Nacelle",
			17 => "Structure",
			20 => "Primary",
		),
	);

        
        }
    }
?>