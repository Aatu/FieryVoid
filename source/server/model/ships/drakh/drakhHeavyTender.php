<?php declare(strict_types=1);
class DrakhHeavyTender extends BaseShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1000;
	$this->faction = "Drakh";
	$this->factionAge = 2; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->phpclass = "DrakhHeavyTender";
        $this->imagePath = "img/ships/DrakhHeavyTender.png";
        $this->shipClass = "Heavy Tender";
        $this->shipSizeClass = 3;
        $this->limited = 33;
        $this->fighters = array( "Raiders" => 20, "Weapon Platforms" => 2); //2 Weapon Platforms take 4 Raider slots
        $this->gravitic = true;	    
	$this->unofficial = true;
	$this->advancedArmor = true;   
       
	$this->isd = 2234;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 20;
        
        $this->turncost = 2;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 4;
        $this->pivotcost = 8;
	$this->iniativebonus = -2 *5; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(6, 28, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 35, 0, 12));
	    $sensors = new Scanner(5, 30, 6, 10);
		$sensors->markImproved();
		$this->addPrimarySystem(2, $sensors);
	$this->addPrimarySystem(3, new DrakhRaiderController(5, 10, 5, 1));
        $this->addPrimarySystem(4, new Engine(5, 30, 0, 10, 3));
        $this->addPrimarySystem(5, new SWTractorBeam(5, 0, 360, 1));
        $this->addPrimarySystem(6, new JumpEngine(5, 25, 5, 36));
	$this->addPrimarySystem(7, new Hangar(4, 6, 0));
 		
        $this->addFrontSystem(8, new GraviticThruster(3, 25, 0, 5, 1));
        $this->addFrontSystem(9, new GraviticThruster(3, 25, 0, 5, 1));
	$this->addFrontSystem(10, new AbsorbtionShield(3,8,8,3,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(11, new customLtPolarityPulsar(2, 0, 0, 240, 120)); 
	$this->addFrontSystem(12, new customLtPolarityPulsar(2, 0, 0, 240, 120));
	$this->addFrontSystem(13, new customMedPolarityPulsar(3, 0, 0, 240, 60)); 	
	$this->addFrontSystem(14, new customMedPolarityPulsar(3, 0, 0, 300, 120)); 		    
	    
        $this->addAftSystem(15, new GraviticThruster(3, 30, 0, 6, 2));
	$this->addAftSystem(16, new GraviticThruster(3, 30, 0, 6, 2));
	$this->addAftSystem(17, new customLtPolarityPulsar(2, 0, 0, 120, 300));  
	$this->addAftSystem(18, new customLtPolarityPulsar(2, 0, 0, 60, 240));  
        $this->addAftSystem(19, new Catapult(4, 4, 1)); 
        $this->addAftSystem(20, new Catapult(4, 4, 1)); 
        $this->addAftSystem(21, new Catapult(4, 4, 1)); 
        $this->addAftSystem(22, new Catapult(4, 4, 1)); 
        $this->addAftSystem(23, new Catapult(4, 4, 1)); 
        $this->addAftSystem(24, new Catapult(4, 4, 1)); 
        $this->addAftSystem(25, new Catapult(4, 4, 1)); 
        $this->addAftSystem(26, new Catapult(4, 4, 1));   
	    
	$this->addLeftSystem(27, new GraviticThruster(3, 28, 0, 7, 3));
	$this->addLeftSystem(28, new AbsorbtionShield(3,8,8,3,180,0)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addLeftSystem(29, new CargoBay(3, 30));
        $this->addLeftSystem(30, new Catapult(4, 4, 1));
        $this->addLeftSystem(31, new Catapult(4, 4, 1));
        $this->addLeftSystem(32, new Catapult(4, 4, 1));
        $this->addLeftSystem(33, new Catapult(4, 4, 1));
        $this->addLeftSystem(34, new Catapult(4, 4, 1));
        $this->addLeftSystem(35, new Catapult(4, 4, 1));
        $this->addLeftSystem(36, new Catapult(4, 4, 1));
        $this->addLeftSystem(37, new Catapult(4, 4, 1));			
	    
	$this->addRightSystem(38, new GraviticThruster(3, 28, 0, 7, 4));
	$this->addRightSystem(39, new AbsorbtionShield(3,8,8,3,0,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addRightSystem(40, new CargoBay(3, 30));
        $this->addRightSystem(41, new Catapult(4, 4, 1));	
        $this->addRightSystem(42, new Catapult(4, 4, 1));
        $this->addRightSystem(43, new Catapult(4, 4, 1));	
        $this->addRightSystem(44, new Catapult(4, 4, 1));
        $this->addRightSystem(45, new Catapult(4, 4, 1));	
        $this->addRightSystem(46, new Catapult(4, 4, 1));
        $this->addRightSystem(47, new Catapult(4, 4, 1));	
        $this->addRightSystem(48, new Catapult(4, 4, 1));	  
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(49, new Structure( 4, 120));
        $this->addAftSystem(50, new Structure( 4, 120));
        $this->addLeftSystem(51, new Structure( 4, 140));
        $this->addRightSystem(52, new Structure( 4, 140));
        $this->addPrimarySystem(54, new Structure( 6, 120));
	    
	    
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    9 => "Tractor Beam",
                    11 => "Jump Engine",
                    13 => "Scanner",
                    15 => "Raider Controller",	
                    17 => "Engine",
                    18 => "Hangar",   
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
					7 => "Absorption Shield",
                    8 => "Light Polarity Pulsar",
                    10 => "Medium Polarity Pulsar",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    5 => "Thruster",
					7 => "Light Polarity Pulsar",
                    12 => "Catapult",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					5 => "Absorption Shield",
                    8 => "Cargo Bay",
                    12 => "Catapult",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
					5 => "Absorption Shield",
                    8 => "Cargo Bay",
                    12 => "Catapult",
                    18 => "Structure",
                    20 => "Primary",
            ),
       );
	    
	    
    }
}
?>