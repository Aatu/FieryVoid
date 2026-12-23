<?php declare(strict_types=1);
class TrekFederationConstitutionAltCL extends HeavyCombatVessel{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 515;
	$this->faction = "StarTrek (TOS) Federation";
        $this->phpclass = "TrekFederationConstitutionAltCL";
        $this->imagePath = "img/ships/StarTrek/FederationConstitutionAlternate.png";
        $this->shipClass = "Constitution Light Cruiser (Alternate)";

	$this->unofficial = true;
	$this->variantOf = "Constitution Light Cruiser";
	    $this->isd = 2255;

	    $this->notes = 'Alternate reality variant.';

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
        $this->addPrimarySystem(2, new Scanner(4, 12, 6, 6));
	$this->addPrimarySystem(3, new Hangar(3, 6, 6));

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
	$this->addFrontSystem(9, new TrekPhasedPulseAccelerator(3, 0, 0, 240, 60));
	$this->addFrontSystem(10, new TrekPhasedPulseAccelerator(3, 0, 0, 270, 90));
	$this->addFrontSystem(11, new TrekPhasedPulseAccelerator(3, 0, 0, 300, 120));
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
	$this->addAftSystem(18, new TrekPhasedPulseAccelerator(3, 0, 0, 120, 240));
	//$this->addAftSystem(new SWTractorBeam(2,120,240,1));

		
	//technical thrusters - unlimited, like for LCVs		
	$this->addAftSystem(19, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(20, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(21, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(22, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(23, $impulseDrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 4, 45));
        $this->addPrimarySystem(26, new Structure( 4, 45));
        // no aft structure, can't fall off and should be safe therefore    
	    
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
				4 => "Photon Torpedo",
				7 => "Phased Pulse Accelerator",
				8 => "Tractor Beam",
				18 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				7 => "Nacelle",
				9 => "Phased Pulse Accelerator",
				18 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>
