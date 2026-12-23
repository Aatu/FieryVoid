<?php declare(strict_types=1);
class KlingonD7Early extends HeavyCombatVessel{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 525;
	$this->faction = "StarTrek Klingon";
    $this->phpclass = "KlingonD7Early";
    $this->imagePath = "img/ships/StarTrek/KlingonD7.png";
    $this->shipClass = "Klingon D7 Cruiser (Early)";
		$this->occurence = "common";
		$this->variantOf = "Klingon D7 Cruiser";

	$this->unofficial = true;
	$this->isd = '2150';

	$this->fighters = array("Shuttlecraft"=>2);
	$this->customFighter = array("Klingon small craft"=>2); //can deploy small craft with Klingon crew
        
    $this->forwardDefense = 13;
    $this->sideDefense = 16;
 
    $this->gravitic = true;       
    $this->turncost = 0.5;
    $this->turndelaycost = 0.5;
    $this->accelcost = 2;
    $this->rollcost = 2;
    $this->pivotcost = 2;
	$this->iniativebonus = 7 *5;

	$this->trueStealth = true;
	$this->canPreOrder = true; 
		
 	$this->addPrimarySystem(0, new CloakingDevice(3, 10, 4, 0));
	$this->addPrimarySystem(1, new MicroJumpSystem(3, 8, 0, 330, 30, 6, 4));   // Armor, health, power, start arc, end arc, distance, reload time 
	$this->addPrimarySystem(2, new CnC(4, 10, 0, 0));
    $this->addPrimarySystem(3, new Reactor(4, 20, 0, 0));
    $this->addPrimarySystem(4, new Scanner(4, 12, 6, 5));
	$this->addPrimarySystem(5, new Hangar(3, 2, 2));

	$impulseDrive = new TrekImpulseDrive(4,24,0,2,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
  
	$projection = new TrekShieldProjection(2, 24, 6, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(6, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(7, $projector);
	$this->addFrontSystem(8, $projection);
	$this->addFrontSystem(9, new TrekKlingonLauncher(3, 0, 0, 270, 90));
	$this->addFrontSystem(10, new TrekLightDisruptor(3, 0, 0, 240, 60));
	$this->addFrontSystem(11, new TrekLightDisruptor(3, 0, 0, 300, 120));

	$warpNacelle = new TrekWarpDrive(4, 24, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(12, $warpNacelle);
		
	$warpNacelle = new TrekWarpDrive(4, 24, 0, 4); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(13, $warpNacelle);
		
	$projection = new TrekShieldProjection(2, 18, 6, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(14, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(15, $projector);
	$this->addAftSystem(16, $projection);
	$this->addAftSystem(17, new TrekEarlyDisruptor(3, 0, 0, 240, 30));
	$this->addAftSystem(18, new TrekEarlyDisruptor(3, 0, 0, 330, 120));
	$this->addAftSystem(19, new TrekLightDisruptor(3, 0, 0, 180, 360));
	$this->addAftSystem(20, new TrekLightDisruptor(3, 0, 0, 0, 180));
		
	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(21, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(22, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(23, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(24, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
    $this->addPrimarySystem(25, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 4, 38));
        $this->addPrimarySystem(28, new Structure( 4, 36));
       $this->addAftSystem(29, new Structure( 3, 36));  
	    
        $this->hitChart = array(
            0=> array(
                8 => "Structure",
                11 => "Scanner",
                13 => "Engine",
                15 => "Hangar",
                16 => "Warp Drive",
                17 => "Cloaking Device",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
				2 => "Shield Projector",
				5 => "Klingon Launcher",
				8 => "Light Disruptor",
				17 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				8 => "Nacelle",
				11 => "Early Disruptor",
				13 => "Light Disruptor",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}

?>