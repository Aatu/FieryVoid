<?php declare(strict_types=1);
class WheelofThought extends MindriderMCV{
     
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 850;
		$this->faction = "Mindriders";
        $this->phpclass = "WheelofThought";
        $this->imagePath = "img/ships/MindriderWoT.png";
        $this->shipClass = "Wheel of Thought";
        $this->shipSizeClass = 1;
	    $this->isd = 'Ancient';
		$this->factionAge = 3;
		$this->canvasSize = 100;							    

		$this->notes = 'Special Hull Arrangement';
		$this->notes .= '<br>Ignores Manoeuvre Hit Modifiers';	
		$this->notes .= '<br>Must Pivot Every Turn';				

        $this->agile = true;		
        $this->gravitic = true;
		$this->advancedArmor = true; 		    
		
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 0;
		$this->ignoreManoeuvreMods = true;         
       
		$this->iniativebonus = 14 *5;   
		
		/*Use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'MindriderShip');				     

		      
        $this->addPrimarySystem(0, new Reactor(7, 20, 0, 12));
		$cnc = new CnC(8, 12, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(1, $cnc);
		$cnc = new SecondaryCnC(8, 12, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(2, $cnc); 
       
        $scanner = new ElintScanner(7, 12, 0, 10);
		$scanner->markMindrider();
		$this->addPrimarySystem(3, $scanner);	        
        $this->addPrimarySystem(4, new Engine(7, 16, 0, 8, 3));
		$this->addPrimarySystem(5, (new JumpEngine(7, 11, 6, 10))->markAncient()); 
        $this->addPrimarySystem(6, new MindriderHangar(0, 1, 0, 0)); 	//technical system only		                	
		$this->addPrimarySystem(7, new ThoughtShieldGenerator(6, 15, 4, 15)); //$armor, $maxhealth, $power used, output           
        $this->addPrimarySystem(8, new TelekineticCutter(6, 0, 0, 0, 360));
        $this->addPrimarySystem(9, new GraviticThruster(6, 15, 0, 8, 3));         
        $this->addPrimarySystem(10, new GraviticThruster(6, 15, 0, 8, 4));         	   	       
        
                   
		$this->addFrontSystem(11, new ThoughtShield(0, 30, 15, 270, 90, 'F'));	
		$this->addFrontSystem(12, new TriopticPulsar(6, 0, 0, 270, 90));		
		$this->addFrontSystem(13, new SelfRepair(6, 6, 3)); //armor, structure, output 
        $this->addFrontSystem(14, new GraviticThruster(6, 15, 0, 8, 1)); 		 
		
		
		$this->addAftSystem(15, new ThoughtShield(0, 30, 15, 90, 270, 'A')); 
		$this->addAftSystem(16, new TriopticPulsar(6, 0, 0, 90, 270));		
		$this->addAftSystem(17, new SelfRepair(6, 6, 3)); //armor, structure, output     
		$this->addAftSystem(18, new GraviticThruster(6, 15, 0, 8, 2)); 		  			                  		                    
              			          
		//structures
        $this->addPrimarySystem(20, new Structure(8, 80));	

		
		$this->hitChart = array(
			0=> array( //PRIMARY
				8 => "Structure",
				10 => "Thruster",
				11 => "Telekinetic Cutter",
				12 => "Thought Shield",
				14 => "ELINT Scanner",			
				16 => "Engine",
				17 => "Jump Engine",
				19 => "Reactor",
				20 => "TAG:C&C",
			),
			1=> array(
				4 => "Thruster",
				6 => "Trioptic Pulsar", 
				8 => "Self Repair",
				17 => "Structure",
				20 => "Primary",
			),
			2=> array(
				4 => "Thruster",
				6 => "Trioptic Pulsar", 
				8 => "Self Repair",
				17 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}


?>
