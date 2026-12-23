<?php declare(strict_types=1);
class AndorianChimesh extends BaseShipNoAft{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 575;
	$this->faction = "StarTrek (early) Federation";
        $this->phpclass = "AndorianChimesh";
        $this->imagePath = "img/ships/StarTrek/AndorianChimesh.png";
        $this->shipClass = "Andorian Chimesh Battlecarrier";

	$this->unofficial = true;
	    $this->isd = '2155';


	$this->fighters = array("medium"=>24);
		$this->customFighter = array("Andorian small craft"=>24); //can deploy small craft with Andorian crew
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
 
        $this->gravitic = true;       
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 4;
	$this->iniativebonus = 0; 
		
	$this->addPrimarySystem(0, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 5, 5));
	$this->addPrimarySystem(3, new Hangar(3, 6));
	$this->addPrimarySystem(4, new SWTractorBeam(2,0,360,1));

	$impulseDrive = new TrekImpulseDrive(4,20,0,2,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		
  
	$projection = new TrekShieldProjection(2, 20, 6, 300, 60, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(5, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(6, $projector);
	$this->addFrontSystem(7, $projection);
	$this->addFrontSystem(8, new Hangar(3, 6));
	$this->addFrontSystem(9, new Hangar(3, 6));
        $this->addFrontSystem(10, new ParticleCannon(3, 8, 6, 270, 30));
        $this->addFrontSystem(11, new ParticleCannon(3, 8, 6, 330, 90));


	$projection = new TrekShieldProjection(2, 16, 6, 180, 300, 'L');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 1, 1, 180, 300, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(12, $projector);
		$projector = new TrekShieldProjector(1, 6, 1, 1, 180, 300, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(13, $projector);
	$this->addLeftSystem(14, $projection);
	$this->addLeftSystem(15, new Hangar(3, 6));
        $this->addLeftSystem(16, new LightParticleCannon(2, 6, 4, 240, 360));
        $this->addLeftSystem(17, new StdParticleBeam(2, 4, 2, 180, 360));
        $this->addLeftSystem(18, new StdParticleBeam(2, 4, 2, 180, 360));
	$warpNacelle = new TrekWarpDrive(3, 20, 0, 4); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addLeftSystem(19, $warpNacelle);



	$projection = new TrekShieldProjection(2, 16, 6, 60, 180, 'R');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 1, 1, 60, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(20, $projector);
		$projector = new TrekShieldProjector(1, 6, 1, 1, 60, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(21, $projector);
	$this->addRightSystem(22, $projection);
	$this->addRightSystem(23, new Hangar(3, 6));
        $this->addRightSystem(24, new LightParticleCannon(2, 6, 4, 0, 120));
        $this->addRightSystem(25, new StdParticleBeam(2, 4, 2, 0, 180));
        $this->addRightSystem(26, new StdParticleBeam(2, 4, 2, 0, 180));
	$warpNacelle = new TrekWarpDrive(3, 20, 0, 4); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addRightSystem(27, $warpNacelle);



		
	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(28, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(29, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(30, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(31, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(32, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(33, new Structure( 4, 40));
        $this->addLeftSystem(34, new Structure( 4, 40));
        $this->addRightSystem(35, new Structure( 4, 40));
        $this->addPrimarySystem(37, new Structure( 4, 40));

	    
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
            1=> array(
				2 => "Shield Projector",
				6 => "Hangar",
				9 => "Particle Cannon",
				18 => "Structure",
				20 => "Primary",
            ),
            3=> array(
				2 => "Shield Projector",
				6 => "Nacelle",
				8 => "Hangar",
				9 => "Light Particle Cannon",
				11 => "Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
            ),
            4=> array(
				2 => "Shield Projector",
				6 => "Nacelle",
				8 => "Hangar",
				9 => "Light Particle Cannon",
				11 => "Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>