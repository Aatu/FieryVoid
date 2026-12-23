<?php declare(strict_types=1);
class AndorianKumari extends HeavyCombatVesselLeftRight{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 465;
	$this->faction = "StarTrek (early) Federation";
        $this->phpclass = "AndorianKumari";
        $this->imagePath = "img/ships/StarTrek/AndorianCruiser.png";
        $this->shipClass = "Andorian Kumari Cruiser";

	$this->unofficial = true;
	    $this->isd = '2145';

	$this->fighters = array("Shuttlecraft"=>3);
		$this->customFighter = array("Andorian small craft"=>3); //can deploy small craft with Andorian crew

        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->gravitic = true;    
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 35;

	$this->addPrimarySystem(0, new CnC(4, 15, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 14, 6, 5));
	$this->addPrimarySystem(3, new Hangar(3, 3, 3));
	$this->addPrimarySystem(4, new SWTractorBeam(2,0,360,1));
	$impulseDrive = new TrekImpulseDrive(4,20,0,2,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		

	$projection = new TrekShieldProjection(2, 15, 5, 180, 360, 'L');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 180, 360, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(5, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 180, 360, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(6, $projector);
	$this->addLeftSystem(7, $projection); 
        $this->addLeftSystem(8, new ParticleCannon(4, 8, 6, 240, 60));
        $this->addLeftSystem(9, new LightParticleCannon(2, 6, 4, 180, 360));
        $this->addLeftSystem(10, new StdParticleBeam(3, 4, 2, 120, 360));
	$warpNacelle = new TrekWarpDrive(3, 20, 0, 4); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addLeftSystem(11, $warpNacelle);

	$projection = new TrekShieldProjection(2, 15, 5, 0, 180, 'R');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 0, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(12, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 0, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(13, $projector);
	$this->addRightSystem(14, $projection);
        $this->addRightSystem(15, new ParticleCannon(4, 8, 6, 300, 120));
        $this->addRightSystem(16, new LightParticleCannon(2, 6, 4, 0, 180));
        $this->addRightSystem(17, new StdParticleBeam(3, 4, 2, 0, 240));
	$warpNacelle = new TrekWarpDrive(3, 20, 0, 4); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addRightSystem(18, $warpNacelle);

	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(19, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(20, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(21, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(22, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(23, $impulseDrive);

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(25, new Structure(4, 36));
        $this->addLeftSystem(26, new Structure(4, 40));
        $this->addRightSystem(27, new Structure(4, 40));
    
            $this->hitChart = array(
            0=> array(
				1 => "3:Nacelle",	
				2 => "4:Nacelle",	
				9 => "Structure",
				11 => "Tractor Beam",
				13 => "Hangar",
				15 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
            ),
            3=> array(
				2 => "Shield Projector",
				5 => "Nacelle",
				7 => "Particle Cannon",
				9 => "Light Particle Cannon",
				10 => "Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
            ),
            4=> array(
				2 => "Shield Projector",
				5 => "Nacelle",
				7 => "Particle Cannon",
				9 => "Light Particle Cannon",
				10 => "Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
        		),
        );
    
    }
}
?>