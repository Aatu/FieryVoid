<?php declare(strict_types=1);
class MindsEye extends SixSidedShip{
	public bool $mindrider = true;
	     
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 8300;
		$this->faction = "Mindriders";
        $this->phpclass = "MindsEye";
        $this->imagePath = "img/ships/MindriderMindsEye.png";
        $this->shipClass = "Mind's Eye";
        $this->shipSizeClass = 3;
	    $this->isd = 'Ancient';
		$this->factionAge = 4;
		$this->Enormous = true;
		$this->canvasSize = 280;
		$this->mindrider = true;							    

		$this->notes = 'Special Hull Arrangement';
		$this->notes .= '<br>Ignores Manoeuvre Hit Modifiers';	
	    
		$this->fighters = array("normal" => 24);	
		
        $this->gravitic = true;
		$this->advancedArmor = true; 		    
		
        $this->forwardDefense = 20;
        $this->sideDefense = 20;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 4;
        $this->pivotcost = 0;
		$this->ignoreManoeuvreMods = true;        
       
		$this->iniativebonus = 0;   
		
		/*Use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'MindriderShip');				     
        
        $this->addPrimarySystem(0, new Reactor(7, 50, 0, -24));
		$cnc = new CnC(8, 24, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(1, $cnc);
		$cnc = new SecondaryCnC(8, 24, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(2, $cnc);        
               
		$scanner = new ElintScanner(7, 24, 0, 14);//Ancient Scanners do not need power - base systems are included in zero hull running costs
		$scanner->markAdvanced();
		$this->addPrimarySystem(3, $scanner);	        
        $this->addPrimarySystem(4, new MindriderEngine(7, 28, 0, 16, 4));
        $this->addPrimarySystem(5, new MindriderHangar(5, 24, 0, 24));        
		$this->addPrimarySystem(6, new ThoughtShieldGenerator(6, 25, 12, 25)); //$armor, $maxhealth, $power used, output				
        $this->addPrimarySystem(7, new UltraPulseCannon(7, 0, 0, 0, 360));
        $this->addPrimarySystem(8, new UltraPulseCannon(7, 0, 0, 0, 360));        
        $this->addPrimarySystem(9, new SecondSight(7, 0, 0, 0, 360));       
		$this->addPrimarySystem(10, new ThoughtWave(7, 0, 0, 0, 360, 15));     
		$this->addPrimarySystem(11, (new JumpEngine(7, 25, 8, 8))->markAncient());   		  		
      
		$this->addLeftAftSystem(12, new ThoughtShield(0, 50, 25, 210, 270, 'AP'));
		$this->addFrontSystem(13, new ThoughtShield(0, 50, 25, 330, 30, 'F'));			
		$this->addRightFrontSystem(14, new ThoughtShield(0, 50, 25, 30, 90, 'FS'));
		$this->addLeftFrontSystem(15, new ThoughtShield(0, 50, 25, 270, 330, 'FP'));
		$this->addAftSystem(16, new ThoughtShield(0, 50, 25, 150, 210, 'A'));	
		$this->addRightAftSystem(17, new ThoughtShield(0, 50, 25, 90, 150, 'AS'));
		
				
		$this->addFrontSystem(18, new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 270, 90);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addFrontSystem(19, $tPulsar);
		$tCutter = new TelekineticCutter(6, 0, 0, 270, 90);
		$tCutter->addTag("Telekinetic Cutter");
		$this->addFrontSystem(20, $tCutter);  		           
        $this->addFrontSystem(21, new MindriderThruster(6, 35, 0, 12, 1));           
	

		$this->addAftSystem(22, new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 90, 270);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addAftSystem(23, $tPulsar);
		$tCutter = new TelekineticCutter(6, 0, 0, 90, 270);
		$tCutter->addTag("Telekinetic Cutter");
		$this->addAftSystem(24, $tCutter);  		           
        $this->addAftSystem(25, new MindriderThruster(6, 35, 0, 12, 2)); 


		$this->addLeftFrontSystem(26, new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 240, 60);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addLeftFrontSystem(27, $tPulsar);
		$tCutter = new TelekineticCutter(6, 0, 0, 240, 60);
		$tCutter->addTag("Telekinetic Cutter");
		$this->addLeftFrontSystem(28, $tCutter);  		           
        //$this->addLeftFrontSystem(new MindriderThruster(6, 35, 0, 12, 3)); 
        $thrust = new MindriderThruster(6, 35, 0, 12, 3);
		$thrust->overkillArcStructures = array(31, 32); //overkill spills to whichever Port quarter is in arc
        $thrust->setStructureHome(array(31, 32));			
		$this->addLeftSystem(29, $thrust); 		
					 	

		$this->addRightFrontSystem(30, new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 300, 120);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addRightFrontSystem(31, $tPulsar);
		$tCutter = new TelekineticCutter(6, 0, 0, 300, 120);
		$tCutter->addTag("Telekinetic Cutter");
		$this->addRightFrontSystem(32, $tCutter);  		           
        //$this->addRightFrontSystem(new MindriderThruster(6, 35, 0, 12, 4));        
		$thrust = new MindriderThruster(6, 35, 0, 12, 4);
		$thrust->overkillArcStructures = array(41, 42); //overkill spills to whichever Stbd quarter is in arc
        $thrust->setStructureHome(array(41, 42));			
		$this->addRightSystem(33, $thrust);  
            
		$this->addLeftAftSystem(34, new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 120, 300);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addLeftAftSystem(35, $tPulsar);
		$tCutter = new TelekineticCutter(6, 0, 0, 120, 300);
		$tCutter->addTag("Telekinetic Cutter");
		$this->addLeftAftSystem(36, $tCutter);  		                                                                       
  			                  		                      
		$this->addRightAftSystem(37, new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 60, 240);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addRightAftSystem(38, $tPulsar);
		$tCutter = new TelekineticCutter(6, 0, 0, 60, 240);
		$tCutter->addTag("Telekinetic Cutter");
		$this->addRightAftSystem(39, $tCutter);  		            
        
                      			          
		//structures
        $this->addFrontSystem(40, new Structure(7, 88));
        $this->addAftSystem(41, new Structure(7, 88));
        $this->addLeftFrontSystem(42, new Structure(7, 88));
        $this->addRightFrontSystem(43, new Structure(7, 88));
        $this->addLeftAftSystem(44, new Structure(7, 88));
        $this->addRightAftSystem(45, new Structure(7, 88));        
        $this->addPrimarySystem(47, new Structure(8, 130));
		
		
		$this->hitChart = array(
			0=> array( //PRIMARY
				5 => "Structure",
				8 => "Ultra Pulse Cannon",
				9 => "Second Sight",
				10 => "Thought Wave",
				11 => "Thought Shield",
				12 => "Hangar",	
				14 => "ELINT Scanner",
				16 => "Engine",
				17 => "Jump Engine",
				19 => "Reactor",
				20 => "TAG:C&C",
			),
			1=> array( //Fwd
				4 => "TAG:Thruster",
				6 => "TAG:Telekinetic Cutter", 
				8 => "TAG:Trioptic Pulsar", 
				9 => "Self Repair",
				15 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				4 => "TAG:Thruster",
				6 => "TAG:Telekinetic Cutter", 
				8 => "TAG:Trioptic Pulsar", 
				9 => "Self Repair",
				15 => "Structure",
				20 => "Primary",
			),
			31=> array(
				4 => "TAG:Thruster",
				6 => "TAG:Telekinetic Cutter", 
				8 => "TAG:Trioptic Pulsar", 
				9 => "Self Repair",
				15 => "Structure",
				20 => "Primary",
			),
			41=> array(
				4 => "TAG:Thruster",
				6 => "TAG:Telekinetic Cutter", 
				8 => "TAG:Trioptic Pulsar", 
				9 => "Self Repair",
				15 => "Structure",
				20 => "Primary",
			),
			32=> array(
				4 => "TAG:Thruster",
				6 => "TAG:Telekinetic Cutter", 
				8 => "TAG:Trioptic Pulsar", 
				9 => "Self Repair",
				15 => "Structure",
				20 => "Primary",
			),
			42=> array(
				4 => "TAG:Thruster",
				6 => "TAG:Telekinetic Cutter", 
				8 => "TAG:Trioptic Pulsar", 
				9 => "Self Repair",
				15 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}


?>
