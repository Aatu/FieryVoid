<?php declare(strict_types=1);
class DrakhScoutShip extends MediumShip{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 750;
	$this->faction = "Drakh";
	$this->factionAge = 2; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->phpclass = "DrakhScoutShip";
        $this->imagePath = "img/ships/DrakhPatrolShip.png";
	    $this->canvasSize = 100;
        $this->shipClass = "Scout Ship";
        $this->gravitic = true;	 
	$this->advancedArmor = true;   
	$this->unofficial = true;
        $this->occurence = "uncommon";
	$this->variantOf = "Patrol Ship";
	$this->isd = 2227;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 13;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
	$this->iniativebonus = 12 *5; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(5, 9, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 15, 0, 4));
		$sensors = new ElintScanner(5, 18, 4, 12);
		$sensors->markImproved();
		$this->addPrimarySystem(2, $sensors);
        //$this->addPrimarySystem(new ElintScanner(5, 18, 4, 12));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 9, 2));
	$this->addPrimarySystem(4, new Hangar(3, 1, 1));
        $this->addPrimarySystem(5, new GraviticThruster(3, 10, 0, 5, 3));
        $this->addPrimarySystem(6, new GraviticThruster(3, 10, 0, 5, 4));
  
        $this->addFrontSystem(7, new GraviticThruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(8, new GraviticThruster(3, 8, 0, 4, 1));
	$this->addFrontSystem(9, new customLtPhaseDisruptorShip(3, 0, 0, 240, 0));    
	$this->addFrontSystem(10, new customLtPhaseDisruptorShip(3, 0, 0, 0, 120));  
	$this->addFrontSystem(11, new customMedPolarityPulsar(3, 0, 0, 300, 60)); 
	$this->addFrontSystem(12, new AbsorbtionShield(2,4,3,1,270,90) ); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc	 	
	    
        $this->addAftSystem(13, new GraviticThruster(3, 12, 0, 6, 2));
	$this->addAftSystem(14, new GraviticThruster(3, 12, 0, 6, 2));
	$this->addAftSystem(15, new customLtPolarityPulsar(2, 0, 0, 120,300));
	$this->addAftSystem(16, new customLtPolarityPulsar(2, 0, 0, 60,240));
	$this->addAftSystem(17, new AbsorbtionShield(2,4,3,1,90,270));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(19, new Structure( 5, 50));
	    
		
	    
        $this->hitChart = array(
            0=> array(
                    10 => "Thruster",
                    13 => "ELINT Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    7 => "Medium Polarity Pulsar",
                    8 => "Light Phase Disruptor",
					9 => "Absorption Shield",
                    17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    7 => "Thruster",
					9 => "Light Polarity Pulsar",
					10 => "Absorption Shield",
                    17 => "Structure",
                    20 => "Primary",
            ),
       );
	    
    }
	
	
	
}
?>
