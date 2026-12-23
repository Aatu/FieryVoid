<?php declare(strict_types=1);
class KlingonDaSpu extends HeavyCombatVessel{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 450;
	$this->faction = "StarTrek Klingon";
    $this->phpclass = "KlingonDaSpu";
    $this->imagePath = "img/ships/StarTrek/KlingonDaSpu.png";
    $this->shipClass = "Klingon Da'Spu Escort";

	$this->unofficial = true;
	$this->isd = '2250';

	$this->fighters = array("Shuttlecraft"=>2);
	$this->customFighter = array("Klingon small craft"=>2); //can deploy small craft with Klingon crew
        
    $this->forwardDefense = 13;
    $this->sideDefense = 17;
 
    $this->gravitic = true;       
    $this->turncost = 0.5;
    $this->turndelaycost = 0.66;
    $this->accelcost = 2;
    $this->rollcost = 0;
    $this->pivotcost = 3;
	$this->iniativebonus = 7 *5;

	$this->trueStealth = true;
	$this->canPreOrder = true;

 	$this->addPrimarySystem(0, new CloakingDevice(4, 16, 4, 0)); 
	$this->addPrimarySystem(1, new MicroJumpSystem(4, 10, 0, 270, 90, 6, 4));   // Armor, health, power, start arc, end arc, distance, reload time                    
	$this->addPrimarySystem(2, new CnC(4, 12, 0, 0));
    $this->addPrimarySystem(3, new Reactor(4, 18, 0, 0));
    $this->addPrimarySystem(4, new Scanner(4, 12, 5, 4));
	$this->addPrimarySystem(5, new Hangar(3, 2, 2));

	$impulseDrive = new TrekImpulseDrive(4,16,0,2,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
  
	$projection = new TrekShieldProjection(2, 22, 6, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(6, $projector);
		$projector = new TrekShieldProjector(2, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(7, $projector);
	$this->addFrontSystem(8, $projection);
	$this->addFrontSystem(9, new TrekDisruptorCannon(4, 8, 6, 240, 360));
	$this->addFrontSystem(10, new TrekDisruptorCannon(4, 8, 6, 0, 120));
	$this->addFrontSystem(11, new TrekLightDisruptor(3, 0, 0, 210, 360));
	$this->addFrontSystem(12, new TrekLightDisruptor(3, 0, 0, 0, 150));

	$warpNacelle = new TrekWarpDrive(3, 33, 0, 6); //armor, structure, power usage, impulse output
		$impulseDrive->addThruster($warpNacelle);
		$this->addAftSystem(13, $warpNacelle);
		
	$projection = new TrekShieldProjection(2, 16, 6, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(14, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(15, $projector);
	$this->addAftSystem(16, $projection);

	$this->addAftSystem(17, new TrekLightDisruptorArray(3, 6, 3, 0, 180));
	$this->addAftSystem(18, new TrekLightDisruptorArray(3, 6, 3, 180, 360));
	$this->addAftSystem(19, new TrekLightDisruptor(3, 0, 0, 180, 330));
	$this->addAftSystem(20, new TrekLightDisruptor(3, 0, 0, 30, 180));
		
	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(21, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(22, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(23, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(24, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
    $this->addPrimarySystem(25, $impulseDrive);
        
    //0:primary, 1:front, 2:rear, 3:left, 4:right;
    $this->addFrontSystem(26, new Structure( 4, 40));
    $this->addPrimarySystem(28, new Structure( 4, 36));
    $this->addAftSystem(29, new Structure( 4, 36));  
	    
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
				6 => "Disruptor Cannon",
				9 => "Light Disruptor",
				18 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				7 => "Nacelle",
				9 => "Light Disruptor Array",
				11 => "Light Disruptor",
				17 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>