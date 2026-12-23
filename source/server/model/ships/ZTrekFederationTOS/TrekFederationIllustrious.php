<?php declare(strict_types=1);
class TrekFederationIllustrious extends HeavyCombatVessel{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "StarTrek (TOS) Federation";
        $this->phpclass = "TrekFederationIllustrious";
        $this->imagePath = "img/ships/StarTrek/Constitution.png";
        $this->shipClass = "Illustrious Battle Carrier";

			$this->occurence = "uncommon";
			$this->variantOf = "Constitution Light Cruiser";
			
	$this->unofficial = true;
	    $this->isd = '2276';


        $this->fighters = array("heavy"=>12, "Shuttlecraft"=>2);
		$this->customFighter = array("Human small craft"=>14); //can deploy small craft with Human crew
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
 
        $this->gravitic = true;       
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
	$this->iniativebonus = 6 *5; 
		
	$this->addPrimarySystem(0, new CnC(4, 10, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 6, 6));
	$this->addPrimarySystem(3, new Hangar(3, 14, 14));

	$impulseDrive = new TrekImpulseDrive(4,24,0,0,3); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		
  
	$projection = new TrekShieldProjection(2, 24, 6, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(4, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addFrontSystem(5, $projector);
	$this->addFrontSystem(6, $projection);
	$this->addFrontSystem(7, new TrekPhotonTorp(3, 0, 0, 270, 90));
        $this->addFrontSystem(8, new TrekPhotonTorp(3, 0, 0, 270, 90));
	$this->addFrontSystem(9, new TrekPhaser(3, 0, 0, 270, 30));
	$this->addFrontSystem(10, new TrekPhaser(3, 0, 0, 330, 90));
	$this->addFrontSystem(11, new TrekLightPhaser(3, 0, 0, 240, 120));
	$this->addFrontSystem(12, new SWTractorBeam(2,0,360,1));

	$warpNacelle = new TrekWarpDrive(4, 24, 0, 4); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(13, $warpNacelle);
		
	$warpNacelle = new TrekWarpDrive(4, 24, 0, 4); //armor, structure, power usage, impulse output
	$impulseDrive->addThruster($warpNacelle);
	$this->addAftSystem(14, $warpNacelle);
		
	$projection = new TrekShieldProjection(2, 24, 6, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(15, $projector);
		$projector = new TrekShieldProjector(1, 6, 2, 2, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(16, $projector);
	$this->addAftSystem(17, $projection);
	$this->addAftSystem(18, new TrekLightPhaser(3, 0, 0, 0, 240));
	$this->addAftSystem(19, new TrekLightPhaser(3, 0, 0, 120, 360));

		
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
	    
        $this->hitChart = array(
            0=> array(
				2 => "2:Nacelle",
				9 => "Structure",
				13 => "Hangar",
				15 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
            ),
            1=> array(
				2 => "Shield Projector",
				4 => "Photon Torpedo",
				6 => "Phaser",
				7 => "Light Phaser",
				8 => "Tractor Beam",
				18 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				6 => "Nacelle",
				8 => "0:Hangar",
				10 => "Light Phaser",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>