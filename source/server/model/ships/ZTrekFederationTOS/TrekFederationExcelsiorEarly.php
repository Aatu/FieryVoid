<?php declare(strict_types=1);
class TrekFederationExcelsiorEarly extends BaseShipNoAft{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 865;
	$this->faction = "StarTrek (TOS) Federation";
        $this->phpclass = "TrekFederationExcelsiorEarly";
        $this->imagePath = "img/ships/StarTrek/FederationExcelsior.png";
        $this->shipClass = "Excelsior Early Cruiser";

	$this->unofficial = true;
	    $this->isd = '2285';

	$this->fighters = array("Shuttlecraft"=>6);
		$this->customFighter = array("Human small craft"=>6); //can deploy small craft with Human crew
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
 
        $this->gravitic = true;       
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 4;
	$this->iniativebonus = 1 *5; //a bonus as Excelsior is smaller than a regular Capital
		
	$this->addPrimarySystem(0, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 30, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 18, 7, 7));
	$this->addPrimarySystem(3, new Hangar(4, 6, 6));
	$this->addAftSystem(4, new TrekPhotonTorp(3, 0, 0, 120, 240));
	$this->addAftSystem(5, new TrekPhaserLance(3, 0, 0, 120, 240)); 

  
	$impulseDrive = new TrekImpulseDrive(5,30,0,3,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
	
	$projection = new TrekShieldProjection(3, 30, 7, 300, 60, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 3, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(6, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 3, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(7, $projector);
	$this->addFrontSystem(8, $projection);
	$this->addFrontSystem(9, new TrekPhotonTorp(3, 0, 0, 270, 90));
        $this->addFrontSystem(10, new TrekPhotonTorp(3, 0, 0, 270, 90));
	$this->addFrontSystem(11, new TrekPhaserLance(3, 0, 0, 270, 30));
	$this->addFrontSystem(12, new TrekPhaserLance(3, 0, 0, 330, 90));
	$this->addFrontSystem(13, new SWTractorBeam(4,0,360,2)); 


	$projection = new TrekShieldProjection(2, 30, 6, 180, 300, 'L');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 3, 180, 300, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(14, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 3, 180, 300, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addLeftSystem(15, $projector);
	$this->addLeftSystem(16, $projection);
	$this->addLeftSystem(17, new TrekPhaser(3, 0, 0, 240, 360));
	$this->addLeftSystem(18, new TrekPhaser(3, 0, 0, 210, 330));
	$warpNacelle = new TrekWarpDrive(4, 25, 0, 4); //armor, structure, power usage, impulse output
		$warpNacelle->startArc = 0;
		$warpNacelle->endArc = 180;
	$impulseDrive->addThruster($warpNacelle);
	$this->addLeftSystem(19, $warpNacelle);


	$projection = new TrekShieldProjection(2, 30, 6, 60, 180, 'R');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(2, 8, 2, 3, 60, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(20, $projector);
		$projector = new TrekShieldProjector(2, 8, 2, 3, 60, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addRightSystem(21, $projector);
	$this->addRightSystem(22, $projection);
	$this->addRightSystem(23, new TrekPhaser(3, 0, 0, 0, 120));
	$this->addRightSystem(24, new TrekPhaser(3, 0, 0, 30, 150));
	$warpNacelle = new TrekWarpDrive(4, 25, 0, 4); //armor, structure, power usage, impulse output
		$warpNacelle->startArc = 180;
		$warpNacelle->endArc = 360;
	$impulseDrive->addThruster($warpNacelle);
	$this->addRightSystem(25, $warpNacelle);



		
	//drive system - Impulse Drive and technical Thrusters	
	$this->addPrimarySystem(26, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(27, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(28, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(29, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(30, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure( 4, 45));
        $this->addLeftSystem(32, new Structure( 4, 45));
        $this->addRightSystem(33, new Structure( 4, 45));
        $this->addPrimarySystem(35, new Structure( 4, 40));

	    
        $this->hitChart = array(
            0=> array(
				2 => "TAG:Nacelle",
				4 => "2:Phaser Lance",
				6 => "2:Photon Torpedo",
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
				7 => "Photon Torpedo",
				8 => "Tractor Beam",
				18 => "Structure",
				20 => "Primary",
            ),
            3=> array(
				2 => "Shield Projector",
				7 => "Nacelle",
				9 => "Phaser",
				10 => "2:Phaser Lance",
				11 => "2:Photon Torpedo",
				18 => "Structure",
				20 => "Primary",
            ),
            4=> array(
				2 => "Shield Projector",
				7 => "Nacelle",
				9 => "Phaser",
				10 => "2:Phaser Lance",
				11 => "2:Photon Torpedo",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>
