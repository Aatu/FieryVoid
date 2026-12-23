<?php declare(strict_types=1);
class DrakhTanker extends BaseShip{
    /*Drakh Tanker or Supply Transport (semi-civilian ship)*/
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 400;
	$this->faction = "Drakh";
	$this->factionAge = 2; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->phpclass = "DrakhTanker";
        $this->imagePath = "img/ships/DrakhTanker.png";
        $this->shipClass = "Tanker";
        $this->shipSizeClass = 3;
		
		$this->notes = "Not a military ship, not eligible for pickup battles.";

        $this->fighters = array("Shuttles" => 6);
	    
	$this->unofficial = true;
        $this->gravitic = true;	 
	$this->advancedArmor = true;      
	$this->isd = 2201;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.75;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	$this->iniativebonus = -6 *5; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(5, 9, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 12, 0, 0));	    
		$sensors = new Scanner(5, 12, 4, 6);
		$sensors->markImproved();
		$this->addPrimarySystem(2, $sensors);
        //$this->addPrimarySystem(new Scanner(5, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 8, 4));
        $this->addPrimarySystem(4, new CargoBay(4, 18));
        //$this->addPrimarySystem(new JumpEngine(5, 15, 4, 24));
	$this->addPrimarySystem(5, new Hangar(4, 6, 2));
 		
        $this->addFrontSystem(6, new GraviticThruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(7, new GraviticThruster(3, 8, 0, 4, 1));
	$this->addFrontSystem(8, new customLtPolarityPulsar(2, 0, 0, 240, 60)); 
	$this->addFrontSystem(9, new customLtPolarityPulsar(2, 0, 0, 300, 120)); 	    
	    
        $this->addAftSystem(10, new GraviticThruster(3, 12, 0, 5, 2));
	$this->addAftSystem(11, new GraviticThruster(3, 12, 0, 5, 2));
	$this->addAftSystem(12, new customLtPolarityPulsar(2, 0, 0, 120, 300));  
	$this->addAftSystem(13, new customLtPolarityPulsar(2, 0, 0, 60, 240));     
	    
	$this->addLeftSystem(14, new GraviticThruster(3, 10, 0, 5, 3));
	$this->addLeftSystem(15, new AbsorbtionShield(3,6,4,2,180,0)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addLeftSystem(16, new CargoBay(4, 20));
        $this->addLeftSystem(17, new CargoBay(4, 20));		
	    
	$this->addRightSystem(18, new GraviticThruster(3, 10, 0, 5, 4));
	$this->addRightSystem(19, new AbsorbtionShield(3,6,4,2,0,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addRightSystem(20, new CargoBay(4, 20));
        $this->addRightSystem(21, new CargoBay(4, 20));   
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 28));
        $this->addAftSystem(23, new Structure( 4, 24));
        $this->addLeftSystem(24, new Structure( 4, 30));
        $this->addRightSystem(25, new Structure( 4, 30));
        $this->addPrimarySystem(27, new Structure( 5, 30));
	    
	    
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    11 => "Cargo Bay",
                    13 => "Scanner",
                    15 => "Engine",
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
                    10 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
					6 => "Absorption Shield",
                    10 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
       );
	    
	    
    }
}
?>
