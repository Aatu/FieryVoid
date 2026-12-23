<?php declare(strict_types=1);
class ThirdspaceTorpedoAttackCraft extends LCV{ //Actually an LCV.

	/*no EW restrictions*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
    $this->faction = "Thirdspace";
	$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
	$this->phpclass = "ThirdspaceTorpedoAttackCraft";
	$this->shipClass = "Torpedo Craft";
	$this->imagePath = "img/ships/ThirdspaceAttackCraft.png";
	$this->canvasSize = 80;
			$this->variantOf = "Attack Craft";
			$this->occurence = "uncommon";		

	$this->unofficial = true;
    $this->gravitic = true;
	$this->advancedArmor = true; 
	  
	$this->agile = true;
	$this->forwardDefense = 10;
	$this->sideDefense = 12;
	$this->isd = 'Ancient';
	    
	$this->turncost = 0.25;
	$this->turndelaycost = 0.25;
	$this->accelcost = 1;
	$this->rollcost = 1;
	$this->pivotcost = 1;
	$this->iniativebonus = 15 *5;
		
	$this->hangarRequired = "LCVs";
	
	/*Thirdspace use their own enhancement set */		
	Enhancements::nonstandardEnhancementSet($this, 'ThirdspaceShip');		
	    
	$this->addAftSystem(0, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhittable and with unlimited thrust allowance   
	$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhittable and with unlimited thrust allowance
	$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhittable and with unlimited thrust allowance
	$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhittable and with unlimited thrust allowance

	$this->addPrimarySystem(4, new ThirdspaceCnC(99, 1, 0, 0)); //C&C should be unhittable anyway		    
    $this->addPrimarySystem(5, new AdvancedSingularityDrive(5, 15, 0, 8+4+3));
	$sensors = new Scanner(5, 12, 4, 9);
		$sensors->markThirdspace();
		$this->addPrimarySystem(6, $sensors);
	$this->addPrimarySystem(7, (new JumpEngine(5, 6, 3, 8))->markAncient());//Added a small jump drive, how they travel is unknown but if White Star can house a jump drive it's not unfeasible Thirdspace aliens would have a FTL drive on their smaller craft.
	$this->addPrimarySystem(8, new Engine(5, 12, 0, 8, 2));
	$this->addPrimarySystem(9, new ThirdspaceShieldGenerator(5, 6, 0, 10, 2, 2)); //$armor, $maxhealth, $power used, output, maxBoost, boostEfficiency	
    $this->addPrimarySystem(10, new ThirdspaceSelfRepair(5, 6, 3, 3)); //armor, structure, output, maxBoost  	

	$this->addFrontSystem(11, new PsionicConcentratorLight(5, 0, 0, 240, 60));
    $this->addFrontSystem(12, new PsionicTorpedo(5, 0, 0, 300, 60));
    $this->addFrontSystem(13, new PsionicTorpedo(5, 0, 0, 300, 60));      
	$this->addFrontSystem(14, new PsionicConcentratorLight(5, 0, 0, 300, 120));
			
	$this->addPrimarySystem(15, new ThirdspaceShield(0, 50, 50, 0, 360, 'C'));
				
	$this->addPrimarySystem(17, new Structure( 5, 36));
	    
        $this->hitChart = array(
        		0=> array( //should never happen (but it will!)
        				8 => "Structure",
        				9 => "1:Light Psionic Concentrator",
        				11 => "1:Psionic Torpedo",    
						12 => "Shield Generator",  
						13 => "Self Repair",        				
        				14 => "Jump Engine",
        				16 => "Engine",
        				18 => "Reactor",
        				20 => "Scanner",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				8 => "Structure",
        				9 => "Light Psionic Concentrator",
        				11 => "Psionic Torpedo",
 						12 => "0:Shield Generator",         				      				
						13 => "0:Self Repair",        				
        				14 => "0:Jump Engine",
        				16 => "0:Engine",
        				18 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //PRIMARY hit table, effectively
        				8 => "Structure",
        				9 => "1:Light Psionic Concentrator",
        				11 => "1:Psionic Torpedo",        				
						12 => "0:Shield Generator",  
						13 => "0:Self Repair",        				
        				14 => "0:Jump Engine",
        				16 => "0:Engine",
        				18 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		
        ); //end of hit chart
    }
	
}
?>
