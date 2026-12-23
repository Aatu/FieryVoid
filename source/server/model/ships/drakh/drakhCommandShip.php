<?php declare(strict_types=1);
class DrakhCommandShip extends HeavyCombatVessel{
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1000;
	$this->faction = "Drakh";
	$this->factionAge = 2; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->phpclass = "DrakhCommandShip";
        $this->imagePath = "img/ships/DrakhCruiser.png";
        $this->shipClass = "Command Ship";
        $this->shipSizeClass = 2;
        $this->fighters = array("Shuttles" => 4, "Raiders" => 6);
        $this->gravitic = true;	 
	$this->advancedArmor = true;   
	$this->unofficial = true;
        $this->occurence = "rare";
	$this->variantOf = "Attack Ship";
	$this->isd = 2260;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
	$this->iniativebonus = 8 *5; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(6, 18, 0, 0));
        $this->addPrimarySystem(1, new Reactor(6, 16, 0, 0));
		$sensors = new Scanner(5, 16, 6, 10);
		$sensors->markImproved();
		$this->addPrimarySystem(2, $sensors);
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 8, 3));
        $this->addPrimarySystem(4, new JumpEngine(5, 15, 4, 36));
	$this->addPrimarySystem(5, new Hangar(4, 4, 1));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 5, 3));
        $this->addPrimarySystem(7, new Thruster(3, 13, 0, 5, 4));
  
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 4, 1));
	$this->addFrontSystem(10, new AbsorbtionShield(2,6,4,2,240,60) ); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(11, new AbsorbtionShield(2,6,4,2,300,120) );
	$this->addFrontSystem(12, new customLtPolarityPulsar(2, 0, 0, 240, 60)); 
	$this->addFrontSystem(13, new customLtPolarityPulsar(2, 0, 0, 300, 120));
	$this->addFrontSystem(14, new customHeavyPolarityPulsar(3, 0, 0, 300, 30));  	   
	$this->addFrontSystem(15, new customMphasedBeamAcc(3, 0, 0, 300, 60)); 
	$this->addFrontSystem(16, new customHeavyPolarityPulsar(3, 0, 0, 330, 60)); 
	    
        $this->addAftSystem(17, new Thruster(3, 18, 0, 5, 2));
	$this->addAftSystem(18, new Thruster(3, 18, 0, 5, 2));
	$this->addAftSystem(19, new AbsorbtionShield(2,6,4,2,120,300) );
	$this->addAftSystem(20, new customLtPolarityPulsar(2, 0, 0, 120, 300));  
	$this->addAftSystem(21, new customLtPolarityPulsar(2, 0, 0, 90, 270));  
	$this->addAftSystem(22, new customLtPolarityPulsar(2, 0, 0, 60, 240));
	$this->addAftSystem(23, new AbsorbtionShield(2,6,4,2,60,240) );
        $this->addAftSystem(24, new Catapult(4, 4));
        $this->addAftSystem(25, new Catapult(4, 4));
        $this->addAftSystem(26, new Catapult(4, 4));
        $this->addAftSystem(27, new Catapult(4, 4));
        $this->addAftSystem(28, new Catapult(4, 4));	
        $this->addAftSystem(29, new Catapult(4, 4));		        
	    
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure( 4, 65));
        $this->addAftSystem(31, new Structure( 4, 65));
        $this->addPrimarySystem(33, new Structure( 6, 60));
	    
	    
        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
                    10 => "Thruster",
                    12 => "Jump Engine",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    6 => "Multiphased Beam Accelerator",
                    8 => "Heavy Polarity Pulsar",
                    9 => "Light Polarity Pulsar",
					11 => "Absorption Shield",
                    18 => "Structure",
                    20 => "Primary",
            ),
			2=> array(
                    5 => "Thruster",
					7 => "Light Polarity Pulsar",
					9 => "Absorption Shield",
                    13 => "Catapult",
                    18 => "Structure",
                    20 => "Primary",
            ),
       );
	    
	    
    }
}
?>
