<?php declare(strict_types=1);
class DrakhMothership extends BaseShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 5000;
	$this->faction = "Drakh";
	$this->factionAge = 2; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->phpclass = "DrakhMothership";
        $this->imagePath = "img/ships/DrakhMothership.png";
        $this->shipClass = "Mothership";
        $this->shipSizeClass = 3;
        $this->fighters = array("Shuttles" => 24, "Raiders" => 48, "Weapon Platforms" => 12); //12 Weapon Platforms take 24 Raider slots
        $this->gravitic = true;
	$this->unofficial = true;
	$this->advancedArmor = true;   
        $this->Enormous = true;
        $this->limited = 10;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		
		$this->notes = "Not a military ship - more akin to a craftworld."; //more akin to worldship
       
	$this->isd = 2200;
        
        $this->forwardDefense = 24;
        $this->sideDefense = 25;
        
        $this->turncost = 3;
        $this->turndelaycost = 3;
        $this->accelcost = 12;
        $this->rollcost = 12;
        $this->pivotcost = 12;
	$this->iniativebonus = -30; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(6, 40, 0, 0));
        $this->addPrimarySystem(1, new Reactor(6, 60, 0, 12));
	$sensors = new ElintScanner(5, 24, 6, 10);
	$sensors->markImproved();
	$this->addPrimarySystem(2, $sensors);
	$this->addPrimarySystem(3, new DrakhRaiderController(5, 10, 5, 1));
        $this->addPrimarySystem(4, new Engine(5, 33, 0, 16, 12));
        $this->addPrimarySystem(5, new SWTractorBeam(5, 0, 360, 1));
        $this->addPrimarySystem(6, new JumpEngine(6, 30, 8, 18));
	$this->addPrimarySystem(7, new Hangar(4, 24, 24)); //24 Shuttles
        $this->addPrimarySystem(8, new CargoBay(3, 80));
 		
        $this->addFrontSystem(9, new GraviticThruster(3, 25, 0, 8, 1));
        $this->addFrontSystem(10, new GraviticThruster(3, 25, 0, 8, 1));
	$this->addFrontSystem(11, new AbsorbtionShield(3,8,8,3,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$sensors = new ElintScanner(4, 18, 5, 8);
	$sensors->markImproved();
	$this->addFrontSystem(12, $sensors);
	$this->addFrontSystem(13, new customLtPolarityPulsar(2, 0, 0, 240, 120));
	$this->addFrontSystem(14, new customLtPolarityPulsar(2, 0, 0, 240, 120));
	$this->addFrontSystem(15, new customLtPolarityPulsar(2, 0, 0, 240, 120));
	$this->addFrontSystem(16, new customLtPolarityPulsar(2, 0, 0, 240, 120));
	$this->addFrontSystem(17, new customMphasedBeamAcc(5, 0, 0, 300, 60)); 
	$this->addFrontSystem(18, new customMphasedBeamAcc(5, 0, 0, 300, 60));   		    
	    
        $this->addAftSystem(19, new GraviticThruster(3, 38, 0, 12, 2));
	$this->addAftSystem(20, new GraviticThruster(3, 38, 0, 12, 2));
	$this->addAftSystem(21, new AbsorbtionShield(3,8,8,3,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addAftSystem(22, new CargoBay(3, 80));	
	$this->addAftSystem(23, new customHeavyPolarityPulsar(4, 0, 0, 120, 240));
	$this->addAftSystem(24, new customLtPolarityPulsar(2, 0, 0, 120, 300)); 
	$this->addAftSystem(25, new customLtPolarityPulsar(2, 0, 0, 120, 300)); 
	$this->addAftSystem(26, new customLtPolarityPulsar(2, 0, 0, 60, 240)); 
	$this->addAftSystem(27, new customLtPolarityPulsar(2, 0, 0, 60, 240)); 
  	    
	$this->addLeftSystem(28, new GraviticThruster(3, 30, 0, 8, 3));
	$this->addLeftSystem(29, new AbsorbtionShield(3,8,8,3,180,0)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addLeftSystem(30, new customMedPolarityPulsar(3, 0, 0, 240, 60)); 	
	$this->addLeftSystem(31, new customMedPolarityPulsar(3, 0, 0, 240, 60)); 		
	$this->addLeftSystem(32, new customLtPolarityPulsar(2, 0, 0, 180, 360)); 
	$this->addLeftSystem(33, new customLtPolarityPulsar(2, 0, 0, 180, 360));        
	$this->addLeftSystem(34, new Catapult(3, 36, 6)); //6 Raiders each - it's pretty big catapult :)
	$this->addLeftSystem(35, new Catapult(3, 36, 6));
	$this->addLeftSystem(36, new Catapult(3, 36, 6));
	$this->addLeftSystem(37, new Catapult(3, 36, 6));
	$this->addLeftSystem(38, new Catapult(3, 36, 6));
	$this->addLeftSystem(39, new Catapult(3, 36, 6));
        $this->addLeftSystem(40, new CargoBay(3, 80));			
	    
	$this->addRightSystem(41, new GraviticThruster(3, 30, 0, 8, 4));
	$this->addRightSystem(42, new AbsorbtionShield(3,8,8,3,0,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addRightSystem(43, new customMedPolarityPulsar(3, 0, 0, 300, 120)); 	
	$this->addRightSystem(44, new customMedPolarityPulsar(3, 0, 0, 300, 120)); 		
	$this->addRightSystem(45, new customLtPolarityPulsar(2, 0, 0, 0, 180)); 
	$this->addRightSystem(46, new customLtPolarityPulsar(2, 0, 0, 0, 180));          
	$this->addRightSystem(47, new Catapult(3, 36, 6));	
	$this->addRightSystem(48, new Catapult(3, 36, 6));	
	$this->addRightSystem(49, new Catapult(3, 36, 6));	
	$this->addRightSystem(50, new Catapult(3, 36, 6));	
	$this->addRightSystem(51, new Catapult(3, 36, 6));	
	$this->addRightSystem(52, new Catapult(3, 36, 6));
        $this->addRightSystem(53, new CargoBay(3, 80));	
	        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(54, new Structure( 4, 140));
        $this->addAftSystem(55, new Structure( 4, 140));
        $this->addLeftSystem(56, new Structure( 4, 160));
        $this->addRightSystem(57, new Structure( 4, 160));
        $this->addPrimarySystem(59, new Structure( 6, 200));
	    
	    
        $this->hitChart = array(
            0=> array(
                    5 => "Structure",
                    7 => "Cargo Bay",
                    8 => "Raider Controller",
                    9 => "Engine",
                    11 => "Jump Engine",
                    13 => "Tractor Beam",
                    15 => "ELINT Scanner",
                    17 => "Hangar",   
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    7 => "Multiphased Beam Accelerator",
                    8 => "Light Polarity Pulsar",
					10 => "Absorption Shield",
                    12 => "ELINT Scanner",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    7 => "Heavy Polarity Pulsar",
                    9 => "Light Polarity Pulsar",
					11 => "Absorption Shield",
                    13 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
                    6 => "Medium Polarity Pulsar",
                    7 => "Light Polarity Pulsar",
					9 => "Absorption Shield",
                    12 => "Catapult",
                    14 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
                    6 => "Medium Polarity Pulsar",
                    7 => "Light Polarity Pulsar",
					9 => "Absorption Shield",
                    12 => "Catapult",
                    14 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
       );
	    
	    
    }
}
?>
