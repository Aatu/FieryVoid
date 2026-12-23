<?php declare(strict_types=1);
class TrekFederationYamato extends BaseShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 760;
        $this->faction = "StarTrek (TOS) Federation";
        $this->phpclass = "TrekFederationYamato";
        $this->imagePath = "img/ships/StarTrek/FederationCarrierYamato.png";
        $this->shipClass = "Yamato Carrier";

	$this->limited = 10;
	$this->unofficial = true;
	    $this->isd = '2269';

        $this->fighters = array("heavy"=>36);
		$this->customFighter = array("Human small craft"=>36); //can deploy small craft with Human crew
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
 
        $this->gravitic = true;       
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 5;
	$this->iniativebonus = -2 *5; 
		
	$this->addPrimarySystem(0, new CnC(4, 24, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 30, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 24, 5, 7));

	$impulseDrive = new TrekImpulseDrive(4,30,0,1,4); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		
	$projection = new TrekShieldProjection(2, 30, 6, 300, 60, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(3, $projector);
		$projector = new TrekShieldProjector(2, 6, 2, 2, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(4, $projector);
	$this->addFrontSystem(5, $projection);
	$this->addFrontSystem(6, new SWTractorBeam(3,0,360,2)); 
	$this->addFrontSystem(7, new TrekLightPhaser(3, 0, 0, 270, 90));
        $this->addFrontSystem(8, new TrekLightPhaser(3, 0, 0, 270, 90));
	$this->addFrontSystem(9, new TrekPhaserLance(3, 0, 0, 270, 30));
	$this->addFrontSystem(10, new TrekPhaserLance(3, 0, 0, 330, 90));

	$projection = new TrekShieldProjection(2, 30, 6, 210, 330, 'L');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 210, 330, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(11, $projector);
		$projector = new TrekShieldProjector(2, 6, 2, 2, 210, 330, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(12, $projector);
	$this->addLeftSystem(13, $projection);
        $this->addLeftSystem(14, new TrekPhotonTorp(3, 0, 0, 240, 360));
	$this->addLeftSystem(15, new TrekLightPhaser(3, 0, 0, 210, 330));
	$this->addLeftSystem(16, new TrekLightPhaser(3, 0, 0, 210, 330));
	$this->addLeftSystem(17, new TrekPhaser(3, 0, 0, 210, 330));

	$projection = new TrekShieldProjection(2, 30, 6, 30, 150, 'R');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 30, 150, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(18, $projector);
		$projector = new TrekShieldProjector(2, 6, 2, 2, 30, 150, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(19, $projector);
	$this->addRightSystem(20, $projection);
	$this->addRightSystem(21, new TrekPhotonTorp(3, 0, 0, 0, 120));
	$this->addRightSystem(22, new TrekLightPhaser(3, 0, 0, 30, 150));
	$this->addRightSystem(23, new TrekLightPhaser(3, 0, 0, 30, 150));
	$this->addRightSystem(24, new TrekPhaser(3, 0, 0, 30, 150));

	$warpNacelle = new TrekWarpDrive(4, 24, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(25, $warpNacelle);
	$warpNacelle = new TrekWarpDrive(4, 24, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(26, $warpNacelle);
	$warpNacelle = new TrekWarpDrive(4, 24, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(27, $warpNacelle);
	$warpNacelle = new TrekWarpDrive(4, 24, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(28, $warpNacelle);		

		
	$projection = new TrekShieldProjection(2, 30, 6, 120, 240, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 6, 2, 2, 120, 240, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(29, $projector);
		$projector = new TrekShieldProjector(2, 6, 2, 2, 120, 240, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(30, $projector);
	$this->addAftSystem(31, $projection);
        $this->addAftSystem(32, new Hangar(4, 18));
        $this->addAftSystem(33, new Hangar(4, 18));
	$this->addAftSystem(34, new TrekLightPhaser(3, 0, 0, 90, 270));
	$this->addAftSystem(35, new TrekLightPhaser(3, 0, 0, 90, 270));
		
	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(36, new InvulnerableThruster(1, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(37, new InvulnerableThruster(1, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(38, new InvulnerableThruster(1, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(39, new InvulnerableThruster(1, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(40, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(41, new Structure( 4, 45));
        $this->addAftSystem(42, new Structure( 4, 40));
        $this->addLeftSystem(43, new Structure( 4, 40));
        $this->addRightSystem(44, new Structure( 4, 40));
        $this->addPrimarySystem(46, new Structure( 4, 55));

	    
        $this->hitChart = array(
            0=> array(
				2 => "2:Nacelle",
				11 => "Structure",
				14 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
            ),
            1=> array(
				2 => "Shield Projector",
				4 => "Light Phaser",
				5 => "Tractor Beam",
				8 => "Phaser Lance",
				18 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				6 => "Nacelle",
				9 => "Hangar",
				11 => "Light Phaser",
				18 => "Structure",
				20 => "Primary",
            ),
            3=> array(
				2 => "Shield Projector",
				4 => "2:Nacelle",
				6 => "Photon Torpedo",
				7 => "Light Phaser",
				9 => "Phaser",
				18 => "Structure",
				20 => "Primary",
            ),
            4=> array(
				2 => "Shield Projector",
				4 => "2:Nacelle",
				6 => "Photon Torpedo",
				7 => "Light Phaser",
				9 => "Phaser",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>