<?php declare(strict_types=1);
class TrekFederationIntrepidUpgr extends MediumShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 275;
        $this->faction = "StarTrek (early) Federation";
        $this->phpclass = "TrekFederationIntrepidUpgr";
        $this->imagePath = "img/ships/StarTrek/Intrepid.png";
        $this->shipClass = "Intrepid Upgraded";
		$this->variantOf = "Intrepid";

		$this->unofficial = true;
        $this->canvasSize = 100;
		$this->isd = 2167;

	$this->fighters = array("Shuttlecraft"=>2);
		$this->customFighter = array("Human small craft"=>2); //can deploy small craft with Human crew
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;

        $this->gravitic = true;    
        $this->turncost = 0.5;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 12 *5;


//Primary
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 4, 4));
	$impulseDrive = new TrekImpulseDrive(3,15,0,2,2);
        $this->addPrimarySystem(3, new Hangar(3, 2));

//Front
		$projection = new TrekShieldProjection(1, 10, 3, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(0, 4, 1, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(4, $projector);
		$this->addFrontSystem(5, $projection);
		
		$this->addFrontSystem(6, new TrekPhaseCannon(3, 0, 0, 300, 60));
		$this->addFrontSystem(7, new TrekPhotonicTorp(2, 0, 0, 300, 60));
		$this->addFrontSystem(8, new TrekPhotonicTorp(2, 0, 0, 300, 60));		
			
	    
//Aft		
		$warpNacelle = new TrekWarpDrive(3, 12, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(9, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 12, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(10, $warpNacelle);

		$projection = new TrekShieldProjection(1, 10, 3, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(0, 4, 1, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(11, $projector);
		$this->addAftSystem(12, $projection);
		
        	$this->addAftSystem(13, new TrekPhotonicTorp(2, 0, 0, 120, 240));
		$this->addAftSystem(14, new TrekLtPhaseCannon(2, 0, 0, 90, 270));

		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(15, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(16, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(17, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(18, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance   
        $this->addPrimarySystem(19, $impulseDrive);

        $this->addPrimarySystem(21, new Structure(3, 45));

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
			4 => "Phase Cannon",
			7 => "Photonic Torpedo",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Nacelle",
			7 => "Shield Projector",
			9 => "Photonic Torpedo",
			11 => "Light Phase Cannon",
			17 => "Structure",
			20 => "Primary",
		),
	);

        
        }
    }
?>