<?php declare(strict_types=1);
class TrekFederationIntrepid extends MediumShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 180;
        $this->faction = "StarTrek (early) Federation";
        $this->phpclass = "TrekFederationIntrepid";
        $this->imagePath = "img/ships/StarTrek/Intrepid.png";
        $this->shipClass = "Intrepid";

	$this->unofficial = true;
        $this->canvasSize = 100;
	$this->isd = 2150;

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
        $this->iniativebonus = 11 *5; //deliberately lowered compared to standard MCV

        $this->addPrimarySystem(0, new Reactor(3, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 3, 3));
	$impulseDrive = new TrekImpulseDrive(3,15,0,1,3);
        $this->addPrimarySystem(3, new Hangar(3, 2));
/*
		$polarizedhullplating = new AbsorbtionShield(2,4,3,1,270,90);  //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$polarizedhullplating->displayName = "Polarized Hull Plating";
		$this->addFrontSystem($polarizedhullplating);
	*/	
		$projection = new TrekShieldProjection(1, 6, 3, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->displayName = "Polarized Hull Plating";
		$this->addFrontSystem(4, $projection);
		
		$this->addFrontSystem(5, new TrekPhaseCannon(3, 0, 0, 300, 60));
      		$this->addFrontSystem(6, new TrekSpatialTorp(2, 0, 0, 300, 60));
        	$this->addFrontSystem(7, new TrekSpatialTorp(2, 0, 0, 300, 60));
	    
		$warpNacelle = new TrekWarpDrive(3, 12, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(8, $warpNacelle);
		$warpNacelle = new TrekWarpDrive(3, 12, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(9, $warpNacelle);
		/*
		$polarizedhullplating = new AbsorbtionShield(2,4,3,1,90,270);  //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
			$polarizedhullplating->displayName = "Polarized Hull Plating";
			$this->addAftSystem($polarizedhullplating);
			*/			
		$projection = new TrekShieldProjection(1, 6, 3, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->displayName = "Polarized Hull Plating";
		$this->addAftSystem(10, $projection);
		
        	$this->addAftSystem(11, new TrekSpatialTorp(2, 0, 0, 120, 240));

		//technical thrusters - unlimited, like for LCVs		
		$this->addPrimarySystem(12, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(13, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(14, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addPrimarySystem(15, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance   
        $this->addPrimarySystem(16, $impulseDrive);

        $this->addPrimarySystem(18, new Structure(3, 45));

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
		    3 => "Phase Cannon",
			6 => "Spatial Torpedo",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
		    6 => "Nacelle",
			8 => "Spatial Torpedo",
			17 => "Structure",
			20 => "Primary",
		),
	);

        
        }
    }
?>