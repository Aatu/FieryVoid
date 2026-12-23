<?php declare(strict_types=1);
class TrekVulcanDkyrTOS extends BaseShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 840;
	$this->faction = "StarTrek (TOS) Federation";
        $this->phpclass = "TrekVulcanDkyrTOS";
        $this->imagePath = "img/ships/StarTrek/VulcanDKyr.png";
        $this->shipClass = "Vulcan D'Kyr Cruiser (TOS era)";

	$this->unofficial = true;
	    $this->isd = '2250';


	$this->fighters = array("Shuttlecraft"=>4);
		$this->customFighter = array("Vulcan small craft"=>4); //can deploy small craft with Vulcan crew
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
 
        $this->gravitic = true;       
        $this->turncost = 0.75;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	$this->iniativebonus = 0; 
		
	$this->addPrimarySystem(0, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 6, 8));
	$this->addPrimarySystem(3, new Hangar(4, 4, 4));
	$this->addPrimarySystem(4, new SWTractorBeam(3,0,360,2)); 

	$impulseDrive = new TrekImpulseDrive(4,30,0,3,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		
  
	$projection = new TrekShieldProjection(3, 24, 8, 300, 60, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 3, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(5, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 3, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(6, $projector);
	$this->addFrontSystem(7, $projection);
	$this->addFrontSystem(8, new TrekPhaserLance(4, 0, 0, 270, 30));
	$this->addFrontSystem(9, new TrekPhaserLance(4, 0, 0, 330, 90));
	$this->addFrontSystem(10, new TrekPhaser(4, 0, 0, 240, 0));
	$this->addFrontSystem(11, new TrekPhaser(4, 0, 0, 0, 120));

	$projection = new TrekShieldProjection(3, 24, 8, 210, 330, 'L');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 3, 210, 330, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(12, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 3, 210, 330, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(13, $projector);
	$this->addLeftSystem(14, $projection);
	$this->addLeftSystem(15, new TrekPhotonTorp(4, 0, 0, 240, 0));
	$this->addLeftSystem(16, new TrekPhotonTorp(4, 0, 0, 240, 0));
	$this->addLeftSystem(17, new TrekLightPhaserLance(3, 0, 0, 180, 60));

	$projection = new TrekShieldProjection(3, 24, 8, 30, 150, 'R');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 3, 30, 150, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(18, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 3, 30, 150, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(19, $projector);
	$this->addRightSystem(20, $projection);
	$this->addRightSystem(21, new TrekPhotonTorp(4, 0, 0, 0, 120));
	$this->addRightSystem(22, new TrekPhotonTorp(4, 0, 0, 0, 120));
	$this->addRightSystem(23, new TrekLightPhaserLance(3, 0, 0, 300, 180));

	$warpNacelle = new TrekWarpDrive(4, 16, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(24, $warpNacelle);
	$warpNacelle = new TrekWarpDrive(4, 16, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(25, $warpNacelle);
	$warpNacelle = new TrekWarpDrive(4, 16, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(26, $warpNacelle);
	$warpNacelle = new TrekWarpDrive(4, 16, 0, 2); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(27, $warpNacelle);		

		
	$projection = new TrekShieldProjection(3, 24, 8, 120, 240, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 3, 120, 240, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(28, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 3, 120, 240, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(29, $projector);
	$this->addAftSystem(30, $projection);
	$this->addAftSystem(31, new TrekLightPhaserLance(3, 0, 0, 90, 270));
	$this->addAftSystem(32, new TrekLightPhaserLance(3, 0, 0, 90, 270));

		
	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(33, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(34, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(35, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(36, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(37, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(38, new Structure( 4, 40));
        $this->addAftSystem(39, new Structure( 4, 36));
        $this->addLeftSystem(40, new Structure( 4, 44));
        $this->addRightSystem(41, new Structure( 4, 44));
        $this->addPrimarySystem(43, new Structure( 5, 40));

	    
        $this->hitChart = array(
            0=> array(
				2 => "2:Nacelle",
				4 => "Tractor Beam",
				11 => "Structure",
				13 => "Hangar",
				15 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
            ),
            1=> array(
				2 => "Shield Projector",
				5 => "Phaser Lance",
				7 => "Phaser",
				18 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				7 => "Nacelle",
				9 => "Light Phaser Lance",
				18 => "Structure",
				20 => "Primary",
            ),
            3=> array(
				2 => "Shield Projector",
				5 => "Photon Torpedo",
				7 => "Light Phaser Lance",
				18 => "Structure",
				20 => "Primary",
            ),
            4=> array(
				2 => "Shield Projector",
				5 => "Photon Torpedo",
				7 => "Light Phaser Lance",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>