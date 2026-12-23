<?php declare(strict_types=1);
class TrekFederationDreadnought extends HeavyCombatVessel{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 730;
	$this->faction = "StarTrek (TOS) Federation";
        $this->phpclass = "TrekFederationDreadnought";
        $this->imagePath = "img/ships/StarTrek/FederationDN.png";
        $this->shipClass = "Dreadnought";

        $this->limited = 33;	
	$this->unofficial = true;
	    $this->isd = '2260';


	$this->fighters = array("Shuttlecraft"=>6);
		$this->customFighter = array("Human small craft"=>6); //can deploy small craft with Human crew
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
 
        $this->gravitic = true;       
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	$this->iniativebonus = 6 *5; 
		
	$this->addPrimarySystem(0, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 28, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 18, 6, 6));
	$this->addPrimarySystem(3, new Hangar(3, 6, 6));

	$impulseDrive = new TrekImpulseDrive(4,26,0,1,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		
  
	$projection = new TrekShieldProjection(2, 28, 6, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 3, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(4, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 3, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(5, $projector);
	$this->addFrontSystem(6, $projection);
	$this->addFrontSystem(7, new TrekPhotonTorp(3, 0, 0, 270, 90));
        $this->addFrontSystem(8, new TrekPhotonTorp(3, 0, 0, 270, 90));
	$this->addFrontSystem(9, new TrekPhaserLance(3, 0, 0, 270, 30));
	$this->addFrontSystem(10, new TrekPhaserLance(3, 0, 0, 300, 60));
	$this->addFrontSystem(11, new TrekPhaserLance(3, 0, 0, 330, 90));
	$this->addFrontSystem(12, new SWTractorBeam(3,0,360,2));

	$warpNacelle = new TrekWarpDrive(4, 24, 0, 3); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(13, $warpNacelle);
		
	$warpNacelle = new TrekWarpDrive(4, 24, 0, 3); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(14, $warpNacelle);

	$warpNacelle = new TrekWarpDrive(4, 24, 0, 3); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(15, $warpNacelle);
		
	$projection = new TrekShieldProjection(2, 24, 6, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(16, $projector);
		$projector = new TrekShieldProjector(2, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(17, $projector);
	$this->addAftSystem(18, $projection);
	
        $this->addAftSystem(19, new Scanner(4, 10, 2, 2));
        $this->addAftSystem(20, new TrekPhotonTorp(3, 0, 0, 120, 240));
        $this->addAftSystem(21, new TrekPhotonTorp(3, 0, 0, 120, 240));
	$this->addAftSystem(22, new TrekPhaserLance(3, 0, 0, 120, 240));

	//$this->addAftSystem(new SWTractorBeam(2,120,240,1));

		
	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(23, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(24, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(25, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(26, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(27, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure( 4, 45));
        $this->addPrimarySystem(30, new Structure( 4, 45));
        $this->addAftSystem(31, new Structure( 4, 45));
	    
        $this->hitChart = array(
            0=> array(
				2 => "2:Nacelle",
				10 => "Structure",
				13 => "Hangar",
				15 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
            ),
            1=> array(
				2 => "Shield Projector",
				6 => "Phaser Lance",
				8 => "Photon Torpedo",
				9 => "Tractor Beam",
				18 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				7 => "Nacelle",
				9 => "Scanner",
				11 => "Phaser Lance",
				13 => "Photon Torpedo",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>
