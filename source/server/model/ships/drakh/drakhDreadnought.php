<?php declare(strict_types=1);
class DrakhDreadnought extends BaseShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 2200;
	$this->faction = "Drakh";
	$this->factionAge = 2; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->phpclass = "DrakhDreadnought";
        $this->imagePath = "img/ships/DrakhHeavyTender.png";
        $this->shipClass = "Dreadnought";
        $this->shipSizeClass = 3;
        $this->fighters = array("Shuttles" => 6, "Raiders" => 10);
        $this->gravitic = true;	    
	$this->unofficial = true;
	$this->advancedArmor = true;   
        $this->limited = 33; //Limited Deployment
       
	$this->isd = 2234;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 19;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.33;
        $this->accelcost = 6;
        $this->rollcost = 4;
        $this->pivotcost = 6;
	$this->iniativebonus = 0; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(7, 25, 0, 0));
        $this->addPrimarySystem(1, new Reactor(6, 35, 0, 12));
		$sensors = new Scanner(6, 24, 7, 11);
		$sensors->markImproved();
		$this->addPrimarySystem(2, $sensors);
        $this->addPrimarySystem(3, new Engine(6, 25, 0, 12, 3));
        $this->addPrimarySystem(4, new SWTractorBeam(5, 0, 360, 1));
        $this->addPrimarySystem(5, new JumpEngine(6, 20, 5, 36));
	$this->addPrimarySystem(6, new Hangar(5, 6, 6)); //6 shuttles
 		
        $this->addFrontSystem(7, new GraviticThruster(4, 16, 0, 4, 1));
        $this->addFrontSystem(8, new GraviticThruster(4, 16, 0, 4, 1));
	$this->addFrontSystem(9, new AbsorbtionShield(3,8,8,3,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(10, new customHeavyPolarityPulsar(4, 0, 0, 300, 60));
	$this->addFrontSystem(11, new customHeavyPolarityPulsar(4, 0, 0, 300, 60));
	$this->addFrontSystem(12, new customMphasedBeamAcc(5, 0, 0, 300, 60)); 
	$this->addFrontSystem(13, new customMphasedBeamAcc(5, 0, 0, 300, 60));   		    
	    
        $this->addAftSystem(14, new GraviticThruster(5, 35, 0, 7, 2));
	$this->addAftSystem(15, new GraviticThruster(5, 35, 0, 7, 2));
	$this->addAftSystem(16, new AbsorbtionShield(3,6,6,2,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(17, new customHeavyPolarityPulsar(4, 0, 0, 120, 240));
	$this->addAftSystem(18, new customHeavyPolarityPulsar(4, 0, 0, 120, 240)); 
  
	    
        $this->addLeftSystem(19, new Catapult(4, 4, 1));
        $this->addLeftSystem(20, new Catapult(4, 4, 1));
        $this->addLeftSystem(21, new Catapult(4, 4, 1));
        $this->addLeftSystem(22, new Catapult(4, 4, 1));
        $this->addLeftSystem(23, new Catapult(4, 4, 1));			
	$this->addLeftSystem(24, new GraviticThruster(4, 25, 0, 6, 3));
	$this->addLeftSystem(25, new AbsorbtionShield(3,8,8,3,180,0)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addLeftSystem(26, new customLtPolarityPulsar(3, 0, 0, 240, 60)); 
	$this->addLeftSystem(27, new customLtPolarityPulsar(3, 0, 0, 120, 300)); 
	$this->addLeftSystem(28, new customPhaseDisruptor(4, 0, 0, 180, 0));
	    
		
        $this->addRightSystem(29, new Catapult(4, 4, 1));
        $this->addRightSystem(30, new Catapult(4, 4, 1));	
        $this->addRightSystem(31, new Catapult(4, 4, 1));
        $this->addRightSystem(32, new Catapult(4, 4, 1));	
        $this->addRightSystem(33, new Catapult(4, 4, 1));	  
	$this->addRightSystem(34, new GraviticThruster(4, 25, 0, 6, 4));
	$this->addRightSystem(35, new AbsorbtionShield(3,8,8,3,0,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addRightSystem(36, new customLtPolarityPulsar(3, 0, 0, 300, 120)); 
	$this->addRightSystem(37, new customLtPolarityPulsar(3, 0, 0, 60, 240)); 
	$this->addRightSystem(38, new customPhaseDisruptor(4, 0, 0, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(39, new Structure( 6, 80));
        $this->addAftSystem(40, new Structure( 6, 80));
        $this->addLeftSystem(41, new Structure( 6, 108));
        $this->addRightSystem(42, new Structure( 6, 108));
        $this->addPrimarySystem(44, new Structure( 7, 96));
	    
	    
        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
                    9 => "Engine",
                    11 => "Jump Engine",
                    13 => "Tractor Beam",
                    15 => "Scanner",
                    17 => "Hangar",   
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    7 => "Multiphased Beam Accelerator",
                    9 => "Heavy Polarity Pulsar",
					11 => "Absorption Shield",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Heavy Polarity Pulsar",
					10 => "Absorption Shield",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
                    6 => "Light Polarity Pulsar",
                    7 => "Phase Disruptor",
					9 => "Absorption Shield",
                    12 => "Catapult",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    5 => "Thruster",
                    6 => "Light Polarity Pulsar",
                    7 => "Phase Disruptor",
					9 => "Absorption Shield",
                    12 => "Catapult",
                    18 => "Structure",
                    20 => "Primary",
            ),
       );
	    
	    
    }
}

?>
