<?php declare(strict_types=1);
class TellariteCruiser extends HeavyCombatVessel{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 325;
	$this->faction = "StarTrek (early) Federation";
        $this->phpclass = "TellariteCruiser";
        $this->imagePath = "img/ships/StarTrek/TellariteCruiser.png";
        $this->shipClass = "Tellarite Cruiser";

	$this->unofficial = true;
	$this->isd = 2145;


	$this->fighters = array("Shuttlecraft"=>3);
		$this->customFighter = array("Tellarite small craft"=>3); //can deploy small craft with Tellarite crew
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
 
        $this->gravitic = true;       
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
	$this->iniativebonus = 7 *5; 
			
		$this->addPrimarySystem(0, new CnC(4, 10, 0, 0));
			$this->addPrimarySystem(1, new Reactor(4, 16, 0, 2));
			$this->addPrimarySystem(2, new Scanner(3, 12, 6, 4));
		$this->addPrimarySystem(3, new Hangar(3, 6, 3));

  
		$projection = new TrekShieldProjection(1, 12, 5, 270, 90, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 6, 1, 1, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(4, $projector);
			$projector = new TrekShieldProjector(1, 6, 1, 1, 270, 90, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(5, $projector);
		$this->addFrontSystem(6, $projection);
        $this->addFrontSystem(7, new ParticleCutter(4, 8, 3, 300, 60));
		$this->addFrontSystem(8, new CustomEarlyLtParticleCutter(2, 0, 0, 240, 60));
		$this->addFrontSystem(9, new CustomEarlyLtParticleCutter(2, 0, 0, 270, 90));
		$this->addFrontSystem(10, new CustomEarlyLtParticleCutter(2, 0, 0, 300, 120));


		$impulseDrive = new TrekImpulseDrive(3,20,0,0,2); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
			$warpNacelle = new TrekWarpDrive(2, 10, 0, 2); //armor, structure, power usage, impulse output
			$impulseDrive->addThruster($warpNacelle);
			$this->addAftSystem(11, $warpNacelle);
			$warpNacelle = new TrekWarpDrive(2, 10, 0, 2); //armor, structure, power usage, impulse output
			$impulseDrive->addThruster($warpNacelle);
			$this->addAftSystem(12, $warpNacelle);
			$warpNacelle = new TrekWarpDrive(2, 10, 0, 2); //armor, structure, power usage, impulse output
			$impulseDrive->addThruster($warpNacelle);
			$this->addAftSystem(13, $warpNacelle);
			$warpNacelle = new TrekWarpDrive(2, 10, 0, 2); //armor, structure, power usage, impulse output
			$impulseDrive->addThruster($warpNacelle);
			$this->addAftSystem(14, $warpNacelle); 
        $this->addPrimarySystem(15, $impulseDrive);

		
	$projection = new TrekShieldProjection(1, 12, 5, 90, 270, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projector = new TrekShieldProjector(1, 6, 1, 1, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(16, $projector);
		$projector = new TrekShieldProjector(1, 6, 1, 1, 90, 270, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
		$projection->addProjector($projector);
		$this->addAftSystem(17, $projector);
	$this->addAftSystem(18, $projection);
	$this->addAftSystem(19, new CustomEarlyLtParticleCutter(2, 0, 0, 0, 240));
	$this->addAftSystem(20, new CustomEarlyLtParticleCutter(2, 0, 0, 120, 360));

		
		//technical thrusters - unlimited, like for LCVs	
		$this->addAftSystem(21, new InvulnerableThruster(99, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(22, new InvulnerableThruster(99, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(23, new InvulnerableThruster(99, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(24, new InvulnerableThruster(99, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance 
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 3, 40));
        $this->addPrimarySystem(27, new Structure( 4, 36));
        // no aft structure, can't fall off and should be safe therefore    
	    
        $this->hitChart = array(
            0=> array(
				2 => "2:Nacelle",
				10 => "Structure",
				12 => "Hangar",
				14 => "Scanner",
				16 => "Engine",
				18 => "Reactor",
				20 => "C&C",
            ),
            1=> array(
				2 => "Shield Projector",
				4 => "Particle Cutter",
				7 => "Early Light Particle Cutter",
				17 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				2 => "Shield Projector",
				8 => "Nacelle",
				11 => "Early Light Particle Cutter",
				17 => "Structure",
				20 => "Primary",
            ),
       );
	    
	    
    }
}
?>