<?php declare(strict_types=1);
class AndorianKumariCommand extends HeavyCombatVesselLeftRight{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 525;
	$this->faction = "StarTrek (early) Federation";
        $this->phpclass = "AndorianKumariCommand";
        $this->imagePath = "img/ships/StarTrek/AndorianCruiser.png";
        $this->shipClass = "Andorian Kumari Command Cruiser";

	$this->unofficial = true;
	    $this->isd = '2152';

	$this->fighters = array("medium"=>12, "Shuttlecraft"=>2);
	$this->customFighter = array("Andorian small craft"=>14); //can deploy small craft with Andorian crew

        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->occurence = "uncommon";
        $this->variantOf = "Andorian Kumari Cruiser";

        $this->gravitic = true;    
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

	$this->addPrimarySystem(0, new CnC(5, 18, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 22, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 15, 6, 6));
	$this->addAftSystem(3, new StdParticleBeam(2, 4, 2, 60, 300));
	$this->addFrontSystem(4, new ParticleCannon(4, 8, 6, 300, 60));
	$impulseDrive = new TrekImpulseDrive(4,20,0,2,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		

	$projection = new TrekShieldProjection(2, 15, 5, 180, 30, 'L');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 180, 30, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(5, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 180, 30, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(6, $projector);
	$this->addLeftSystem(7, $projection); 
        $this->addLeftSystem(8, new ParticleCannon(4, 8, 6, 240, 60));
        $this->addLeftSystem(9, new StdParticleBeam(2, 4, 2, 180, 30));
        $this->addLeftSystem(10, new StdParticleBeam(2, 4, 2, 150, 360));
	$this->addLeftSystem(11, new Hangar(3, 7)); //6 fighters and 1 shuttle
	$warpNacelle = new TrekWarpDrive(3, 20, 0, 4); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addLeftSystem(12, $warpNacelle);

	$projection = new TrekShieldProjection(2, 15, 5, 330, 180, 'R');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 330, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(13, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 330, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(14, $projector);
	$this->addRightSystem(15, $projection);
        $this->addRightSystem(16, new ParticleCannon(4, 8, 6, 300, 120));
        $this->addRightSystem(17, new StdParticleBeam(2, 4, 2, 330, 180));
        $this->addRightSystem(18, new StdParticleBeam(2, 4, 2, 0, 210));
        $this->addRightSystem(19, new Hangar(3, 7));//6 fighters and 1 shuttle
	$warpNacelle = new TrekWarpDrive(3, 20, 0, 4); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addRightSystem(20, $warpNacelle);

	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(21, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(22, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(23, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(24, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(25, $impulseDrive);

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(27, new Structure(4, 36));
        $this->addLeftSystem(28, new Structure(4, 40));
        $this->addRightSystem(29, new Structure(4, 40));
    
            $this->hitChart = array(
            0=> array(
				1 => "3:Nacelle",	
				2 => "4:Nacelle",	
				9 => "Structure",
				11 => "1:Particle Cannon",
				13 => "2:Standard Particle Beam",	
				15 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
            ),
            3=> array(
				2 => "Shield Projector",
				5 => "Nacelle",
				7 => "Particle Cannon",
				9 => "Standard Particle Beam",
				12 => "Hangar",
				18 => "Structure",
				20 => "Primary",
            ),
            4=> array(
				2 => "Shield Projector",
				5 => "Nacelle",
				7 => "Particle Cannon",
				9 => "Standard Particle Beam",
				12 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
        );
    
    }
}
?>