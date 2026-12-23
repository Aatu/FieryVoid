<?php declare(strict_types=1);
class DrakhTender extends BaseShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "Drakh";
	$this->factionAge = 2; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->phpclass = "DrakhTender";
        $this->imagePath = "img/ships/DrakhTanker.png";
        $this->shipClass = "Tender";
        $this->shipSizeClass = 3;

        $this->fighters = array("Shuttles" => 6, "Raiders" => 4);

        $this->gravitic = true;	    
	$this->unofficial = true;
	$this->advancedArmor = true;   

        //$this->occurence = "uncommon";
	//$this->variantOf = 'Tanker'; //very different role, and not considered a variant after all 
	$this->isd = 2208;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.75;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	$this->iniativebonus = -1 *5; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(5, 9, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 12, 0, 0));
		$sensors = new Scanner(5, 12, 4, 6);
		$sensors->markImproved();
		$this->addPrimarySystem(2, $sensors);
        //$this->addPrimarySystem(new Scanner(5, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 8, 4));
        $this->addPrimarySystem(4, new CargoBay(4, 18));
        $this->addPrimarySystem(5, new JumpEngine(5, 15, 4, 24));
	$this->addPrimarySystem(6, new Hangar(4, 6, 6)); //6 shuttles
 		
        $this->addFrontSystem(7, new GraviticThruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(8, new GraviticThruster(3, 8, 0, 4, 1));
	$this->addFrontSystem(9, new customLtPolarityPulsar(2, 0, 0, 240, 60)); 
	$this->addFrontSystem(10, new customLtPolarityPulsar(2, 0, 0, 300, 120)); 	    
	    
        $this->addAftSystem(11, new GraviticThruster(3, 12, 0, 5, 2));
	$this->addAftSystem(12, new GraviticThruster(3, 12, 0, 5, 2));
	$this->addAftSystem(13, new customLtPolarityPulsar(2, 0, 0, 120, 300));  
	$this->addAftSystem(14, new customLtPolarityPulsar(2, 0, 0, 60, 240));     
	    
	$this->addLeftSystem(15, new GraviticThruster(3, 10, 0, 5, 3));
	$this->addLeftSystem(16, new AbsorbtionShield(3,6,4,2,180,0)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addLeftSystem(17, new CargoBay(4, 20));
        $this->addLeftSystem(18, new CargoBay(4, 20));
        $this->addLeftSystem(19, new Catapult(4, 4, 1));
        $this->addLeftSystem(20, new Catapult(4, 4, 1));			
	    
	$this->addRightSystem(21, new GraviticThruster(3, 10, 0, 5, 4));
	$this->addRightSystem(22, new AbsorbtionShield(3,6,4,2,0,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addRightSystem(23, new CargoBay(4, 20));
        $this->addRightSystem(24, new CargoBay(4, 20)); 
        $this->addRightSystem(25, new Catapult(4, 4, 1));	
        $this->addRightSystem(26, new Catapult(4, 4, 1));	  
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 4, 36));
        $this->addAftSystem(28, new Structure( 4, 30));
        $this->addLeftSystem(29, new Structure( 4, 40));
        $this->addRightSystem(30, new Structure( 4, 40));
        $this->addPrimarySystem(32, new Structure( 5, 40));
	    
	    
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "Cargo Bay",
                    12 => "Jump Engine",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
                    8 => "Light Polarity Pulsar",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    8 => "Thruster",
					10 => "Light Polarity Pulsar",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					6 => "Absorption Shield",
                    11 => "Cargo Bay",
                    13 => "Catapult",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
					6 => "Absorption Shield",
                    11 => "Cargo Bay",
                    13 => "Catapult",
                    18 => "Structure",
                    20 => "Primary",
            ),
       );
	    
	    
    }
}

?>
