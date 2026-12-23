<?php declare(strict_types=1);
class TrekNausicaanScourge extends HeavyCombatVessel{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 575;
	$this->faction = "Trek Playtest Other Factions";
        $this->phpclass = "TrekNausicaanScourge";
        $this->imagePath = "img/ships/StarTrek/NausicaanScourge.png";
        $this->shipClass = "Nausicaan Scourge Cruiser";

        $this->limited = 33;	
	$this->unofficial = true;
	    $this->isd = '2262';

	$this->fighters = array("heavy"=>12,"Shuttlecraft"=>2);
		$this->customFighter = array("Nausicaan small craft"=>14); //can deploy small craft with Nausicaan crew
        
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
 
        $this->gravitic = true;       
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 3;
	$this->iniativebonus = 6 *5; 
		
	$this->addPrimarySystem(0, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 22, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 18, 5, 5));
	$this->addPrimarySystem(3, new Hangar(3, 14, 6));

	$impulseDrive = new TrekImpulseDrive(3,24,0,3,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		
  
	$projection = new TrekShieldProjection(3, 24, 7, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(4, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(5, $projector);
	$this->addFrontSystem(6, $projection);
		$this->addFrontSystem(7, new PlasmaProjector(4, 8, 5, 300, 60));
		$this->addFrontSystem(8, new PlasmaProjector(4, 8, 5, 300, 60));
		$this->addFrontSystem(9, new LtPlasmaProjector(2, 6, 3, 270, 90));
		$this->addFrontSystem(10, new EWPointPlasmaGun(2, 3, 2, 240, 90));
		$this->addFrontSystem(11, new EWPointPlasmaGun(2, 3, 2, 270, 120));

	$warpNacelle = new TrekWarpDrive(3, 20, 0, 3); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(12, $warpNacelle);
		
	$warpNacelle = new TrekWarpDrive(3, 20, 0, 3); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(13, $warpNacelle);
		
	$projection = new TrekShieldProjection(3, 18, 7, 270, 90, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(14, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(15, $projector);
	$this->addAftSystem(16, $projection);
	
		$this->addAftSystem(17, new LtPlasmaProjector(2, 6, 3, 90, 270));
        	$this->addAftSystem(18, new EWPointPlasmaGun(2, 3, 2, 90, 270));
        	$this->addAftSystem(19, new EWPointPlasmaGun(2, 3, 2, 90, 270));
		$this->addAftSystem(20, new EWDualRocketLauncher(3, 6, 2, 210, 30));
		$this->addAftSystem(21, new EWDualRocketLauncher(3, 6, 2, 330, 150));
        	$this->addAftSystem(22, new PlasmaWaveTorpedo(4, 7, 4, 240, 360)); 
        	$this->addAftSystem(23, new PlasmaWaveTorpedo(4, 7, 4, 0, 120)); 

	//$this->addAftSystem(new SWTractorBeam(2,120,240,1));

		
	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(24, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(25, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(26, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(27, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(28, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure( 4, 40));
        $this->addPrimarySystem(31, new Structure( 4, 40));
        $this->addAftSystem(32, new Structure( 3, 40));
	    
        $this->hitChart = array(
            0=> array(
				4 => "2:Nacelle",
				10 => "Structure",
				12 => "Hangar",			
				14 => "Scanner",
				16 => "Engine",
				18 => "Reactor",
				20 => "C&C",
            ),
            1=> array(
		    	2 => "Shield Projector",
				4 => "Point Plasma Gun",
				6 => "Plasma Projector",
				7 => "Light Plasma Projector",
				17 => "Structure",
				20 => "Primary",
            ),
            2=> array(
		    	2 => "Shield Projector",
				6 => "Nacelle",
				8 => "Plasma Wave",
				10 => "Dual Rocket Launcher",
				11 => "Point Plasma Gun",
				12 => "Light Plasma Projector",
				17 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>