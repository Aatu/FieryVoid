<?php declare(strict_types=1);
class ThirdspaceCarrier extends BaseShip{
     
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 4000;
		$this->faction = "Thirdspace";
        $this->phpclass = "ThirdspaceCarrier";
        $this->imagePath = "img/ships/ThirdspaceBattleship.png";
        $this->shipClass = "Harbinger Battle Carrier";
        $this->shipSizeClass = 3;
	    $this->isd = 'Ancient';
		$this->factionAge = 4;
		$this->unofficial = true;
		$this->canvasSize = 550;
			$this->variantOf = "Eldritch Battleship";
			$this->occurence = "uncommon";											    
	    
		$this->fighters = array("LCVs" => 12);	
		
        $this->gravitic = true;
		$this->advancedArmor = true; 		    
		
        $this->forwardDefense = 18;
        $this->sideDefense = 20;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1;
        $this->accelcost = 6;
        $this->rollcost = 6;
        $this->pivotcost = 4;
       
		$this->iniativebonus = 2 *5; 
		
		/*Thirdspace use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'ThirdspaceShip');			       
		$this->enhancementOptionsEnabled[] = 'IMPR_PSY'; //Ship has Psychic Field, add enhancement.
        
        $this->addPrimarySystem(0, new AdvancedSingularityDrive(8, 40, 0, 44+10+4));
        $this->addPrimarySystem(1, new ThirdspaceCnC(8, 32, 0, 0));
        $scanner = new Scanner(7, 28, 10, 14);
		$scanner->markThirdspace();
		$this->addPrimarySystem(2, $scanner);	        
        $this->addPrimarySystem(3, new Engine(7, 30, 0, 18, 4));
		$this->addPrimarySystem(4, new PsychicField(6, 0, 0, 0, 360));	
		$this->addPrimarySystem(5, new ThirdspaceShieldGenerator(6, 20, 0, 40, 3, 4)); //$armor, $maxhealth, $power used, output, maxBoost, boostEfficiency
        $this->addPrimarySystem(6, new ThirdspaceSelfRepair(7, 16, 8, 3)); //armor, structure, output, maxBoost  
		$this->addPrimarySystem(7, (new JumpEngine(6, 24, 4, 7))->markAncient());//Presumably have access to hyperspace, or possess some other form of FTL travel that this system represents.          		  		
      
	
		$this->addFrontSystem(8, new ThirdspaceShield(0, 210, 70, 330, 30, 'F'));	
        $this->addFrontSystem(9, new PsionicConcentrator(5, 0, 0, 240, 120));                        	          	
        $this->addFrontSystem(10, new GraviticThruster(6, 20, 0, 8, 1));
        $this->addFrontSystem(11, new GraviticThruster(6, 20, 0, 8, 1));           
			
		
		$this->addAftSystem(12, new ThirdspaceShield(0, 210, 70, 150, 210, 'A'));		
        $this->addAftSystem(13, new PsionicConcentrator(5, 0, 0, 90, 270));                        
        $this->addAftSystem(14, new GraviticThruster(5, 24, 0, 8, 2));
        $this->addAftSystem(15, new GraviticThruster(5, 24, 0, 8, 2));
        $this->addAftSystem(16, new GraviticThruster(5, 24, 0, 8, 2));
        $this->addAftSystem(17, new GraviticThruster(5, 24, 0, 8, 2));       
       

		$this->addLeftSystem(18, new ThirdspaceShield(0, 420, 140, 210, 330, 'L'));			
		$this->addLeftSystem(19, new PsionicLance(5, 0, 0, 180, 300));
		$this->addLeftSystem(20, new PsionicLance(5, 0, 0, 240, 360));   
        $this->addLeftSystem(21, new PsionicConcentrator(5, 0, 0, 180, 300)); 				                        
        $this->addLeftSystem(22, new PsionicConcentrator(5, 0, 0, 240, 360)); 		             
        $this->addLeftSystem(23, new GraviticThruster(6, 30, 0, 10, 3)); 
        $LCVRail = new Catapult(3, 12, 3);
        $LCVRail->displayName = "LCV Rail";        
        $this->addLeftSystem(24, $LCVRail); 
        $LCVRail = new Catapult(3, 12, 3);
        $LCVRail->displayName = "LCV Rail";        
        $this->addLeftSystem(25, $LCVRail);                              
            
            	
		$this->addRightSystem(26, new ThirdspaceShield(0, 420, 140, 30, 150, 'R'));
 		$this->addRightSystem(27, new PsionicLance(5, 0, 0, 60, 180));  		
		$this->addRightSystem(28, new PsionicLance(5, 0, 0, 0, 120));		    
        $this->addRightSystem(29, new PsionicConcentrator(5, 0, 0, 60, 180)); 			                     
        $this->addRightSystem(30, new PsionicConcentrator(5, 0, 0, 0, 120));    	                                
        $this->addRightSystem(31, new GraviticThruster(6, 30, 0, 10, 4)); 
        $LCVRail = new Catapult(3, 12, 3);		
        $LCVRail->displayName = "LCV Rail";							  	
        $this->addRightSystem(32, $LCVRail);
        $LCVRail = new Catapult(3, 12, 3);		
        $LCVRail->displayName = "LCV Rail";							  	
        $this->addRightSystem(33, $LCVRail);          			                      
              			          
		//structures
        $this->addFrontSystem(34, new Structure(5, 110));
        $this->addAftSystem(35, new Structure(5, 120));
        $this->addLeftSystem(36, new Structure(5, 120));
        $this->addRightSystem(37, new Structure(5, 120));
        $this->addPrimarySystem(39, new Structure(5, 86));
		
		
		$this->hitChart = array(
			0=> array( //PRIMARY
				9 => "Structure",
				10 => "Shield Generator",				
				11 => "Psychic Field",
				12 => "Self Repair",
				14 => "Scanner",
				16 => "Engine",
				17 => "Jump Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array( //Fwd
				6 => "Thruster",
				8 => "Psionic Concentrator",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				7 => "Thruster",
				9 => "Psionic Concentrator",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				6 => "Psionic Concentrator",
				9 => "LCV Rail",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				6 => "Psionic Concentrator",
				9 => "LCV Rail",
				18 => "Structure",
				20 => "Primary",
			),

		);
		
    }
}


?>
