<?php declare(strict_types=1);
class KellyTrekConstitution extends HeavyCombatVessel{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 700;
	$this->faction = "Star Trek (Kelly)";
    $this->phpclass = "KellyTrekConstitution";
    $this->imagePath = "img/ships/StarTrek/Constitution.png";
    $this->shipClass = "Constitution Light Cruiser";

	$this->unofficial = true;
    $this->isd = 2235;


	$this->fighters = array("Shuttlecraft"=>6);
	$this->customFighter = array("Human small craft"=>6); //can deploy small craft with Human crew
        
    $this->forwardDefense = 13;
    $this->sideDefense = 15;
 
    $this->gravitic = true;       
    $this->turncost = 0.66;
    $this->turndelaycost = 0.5;
    $this->accelcost = 2;
    $this->rollcost = 2;
    $this->pivotcost = 2;
	$this->iniativebonus = 7 *5; //deliberate +1 as Constitution is smaller than a typical HCV
		
	$this->addPrimarySystem(0, new CnC(4, 10, 0, 0));
    $this->addPrimarySystem(1, new Reactor(4, 20, 0, 0));
    $this->addPrimarySystem(2, new Scanner(4, 12, 6, 8));
	$this->addPrimarySystem(3, new Hangar(3, 6, 6));

	$impulseDrive = new TrekImpulseDriveKelly(4,24,0,8,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		
  
	$projection = new TrekShieldProjectionKelly(2, 60, 8, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(4, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(5, $projector);
	$this->addFrontSystem(6, $projection);
	$this->addFrontSystem(7, new TrekPhotonTorpMultiKelly(3, 0, 0, 315, 45));
    $this->addFrontSystem(8, new TrekPhotonTorpMultiKelly(3, 0, 0, 315, 45));
	$this->addFrontSystem(9, new TrekPhaserKelly(3, 0, 0, 240, 360));
	$this->addFrontSystem(10, new TrekPhaserKelly(3, 0, 0, 300, 60));
	$this->addFrontSystem(11, new TrekPhaserKellyType7(3, 0, 0, 300, 60));	
	$this->addFrontSystem(12, new TrekPhaserKelly(3, 0, 0, 0, 120));
	$this->addFrontSystem(13, new SWTractorBeam(2,0,360,1));

	$warpNacelle = new NacelleKelly(4, 24, 0, 4); //armor, structure, power usage, impulse output
	//$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(14, $warpNacelle);
		
	$warpNacelle = new NacelleKelly(4, 24, 0, 4); //armor, structure, power usage, impulse output
	//$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(15, $warpNacelle);
		
	$projection = new TrekShieldProjectionKelly(2, 60, 8, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(16, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(17, $projector);
	$this->addAftSystem(18, $projection);
	$this->addAftSystem(19, new TrekPhaserKelly(3, 0, 0, 120, 240, 1));
	//$this->addAftSystem(new SWTractorBeam(2,120,240,1));

		
	//technical thrusters - unlimited, like for LCVs		
	$this->addAftSystem(20, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(21, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(22, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(23, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(24, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 45));
        $this->addPrimarySystem(27, new Structure( 4, 45));
        // no aft structure, can't fall off and should be safe therefore  
		
	$this->addPrimarySystem(28, new microJumpSystemKelly(3, 8, 0, 330, 30, 30, 3));   //Add last to try and not break current games. 
			
	    
        $this->hitChart = array(
            0=> array(
				2 => "2:Nacelle",
				10 => "Structure",
				13 => "Hangar",
				15 => "Scanner",
				17 => "Impulse Drive",
				19 => "Reactor",
				20 => "C&C",
            ),
            1=> array(
				2 => "Shield Projector",
				4 => "Photon Launcher",
				7 => "Type 6 Phaser",
				8 => "Tractor Beam",
				18 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				7 => "Nacelle",
				9 => "Type 6 Phaser",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>
