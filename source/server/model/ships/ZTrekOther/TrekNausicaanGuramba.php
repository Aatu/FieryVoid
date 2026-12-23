<?php declare(strict_types=1);
class TrekNausicaanGuramba extends BaseShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 900;
        $this->faction = "Trek Playtest Other Factions";
        $this->phpclass = "TrekNausicaanGuramba";
        $this->imagePath = "img/ships/StarTrek/NausicaanGuramba.png";
        $this->shipClass = "Nausicaan Guramba Siege Ship";

	$this->limited = 33;
	$this->unofficial = true;
	    $this->isd = '2272';

	$this->fighters = array("Shuttlecraft"=>4);
	$this->customFighter = array("Nausicaan small craft"=>4); //can deploy small craft with Nausicaan crew, including assault craft
        
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
 
        $this->gravitic = true;       
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 5;
	$this->iniativebonus = -1 *5; 
		
	$this->addPrimarySystem(0, new CnC(4, 24, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 38, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 24, 5, 7));
	$this->addPrimarySystem(3, new Hangar(3, 4, 2));

	$impulseDrive = new TrekImpulseDrive(4,30,0,2,4); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		
	$projection = new TrekShieldProjection(3, 40, 7, 300, 60, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 2, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(4, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 2, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(5, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 2, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(6, $projector);
	$this->addFrontSystem(7, $projection);
	$this->addFrontSystem(8, new PlasmaSiegeCannon(3, 0, 0, 300, 60));
	$this->addFrontSystem(9, new PlasmaSiegeCannon(3, 0, 0, 300, 60));
	$this->addFrontSystem(10, new EWPointPlasmaGun(2, 3, 2, 240, 90));
	$this->addFrontSystem(11, new EWPointPlasmaGun(2, 3, 2, 270, 120));

	$projection = new TrekShieldProjection(3, 24, 7, 210, 330, 'L');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 2, 210, 330, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(12, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 2, 210, 330, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(13, $projector);
	$this->addLeftSystem(14, $projection);
	$this->addLeftSystem(15, new PlasmaProjector(4, 8, 5, 240, 360));
	$this->addLeftSystem(16, new EWDualRocketLauncher(3, 6, 2, 210, 30));

	$projection = new TrekShieldProjection(3, 24, 7, 30, 150, 'R');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 2, 30, 150, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(17, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 2, 30, 150, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(18, $projector);
	$this->addRightSystem(19, $projection);
	$this->addRightSystem(20, new PlasmaProjector(4, 8, 5, 0, 120));
	$this->addRightSystem(21, new EWDualRocketLauncher(3, 6, 2, 330, 150));

	$warpNacelle = new TrekWarpDrive(4, 24, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(22, $warpNacelle);
	$warpNacelle = new TrekWarpDrive(4, 24, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(23, $warpNacelle);
	$warpNacelle = new TrekWarpDrive(4, 24, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(24, $warpNacelle);
		
	$projection = new TrekShieldProjection(2, 18, 6, 120, 240, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 120, 240, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(25, $projector);
		$projector = new TrekShieldProjector(2, 6, 2, 2, 120, 240, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(26, $projector);
	$this->addAftSystem(27, $projection);
        	$this->addAftSystem(28, new EWPointPlasmaGun(2, 3, 2, 90, 270));
        	$this->addAftSystem(29, new EWPointPlasmaGun(2, 3, 2, 90, 270));
		
	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(30, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(31, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(32, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(33, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(34, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(35, new Structure( 4, 50));
        $this->addAftSystem(36, new Structure( 3, 36));
        $this->addLeftSystem(37, new Structure( 4, 40));
        $this->addRightSystem(38, new Structure( 4, 40));
        $this->addPrimarySystem(40, new Structure( 4, 50));

	    
        $this->hitChart = array(
            0=> array(
				8 => "Structure",
				9 => "Hangar",
				11 => "2:Nacelle",
				14 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
            ),
            1=> array(
				3 => "Shield Projector",
				8 => "Plasma Siege Cannon",
				10 => "Point Plasma Gun",
				18 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				9 => "Nacelle",
				11 => "Point Plasma Gun",
				18 => "Structure",
				20 => "Primary",
            ),
            3=> array(
				2 => "Shield Projector",
				4 => "2:Nacelle",
				7 => "Plasma Projector",
				10 => "Dual Rocket Launcher",
				18 => "Structure",
				20 => "Primary",
            ),
            4=> array(
				2 => "Shield Projector",
				4 => "2:Nacelle",
				7 => "Plasma Projector",
				10 => "Dual Rocket Launcher",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>