<?php declare(strict_types=1);
class Thoughtforce extends MindriderCapital{
     
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 3750;
		$this->faction = "Mindriders";
        $this->phpclass = "Thoughtforce";
        $this->imagePath = "img/ships/MindriderThoughtForce1.png";
        $this->shipClass = "Thoughtforce";
        $this->shipSizeClass = 3;
	    $this->isd = 'Ancient';
		$this->factionAge = 3;
		$this->canvasSize = 200;							    

		$this->notes = 'Special Hull Arrangement';
		$this->notes .= '<br>Ignores Manoeuvre Hit Modifiers';			
	    
		$this->fighters = array("normal" => 12);	
		
        $this->gravitic = true;
		$this->advancedArmor = true; 		    
		
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 4;
        $this->pivotcost = 0;
		$this->ignoreManoeuvreMods = true;         
       
		$this->iniativebonus = 2 *5;   
		
		/*Use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'MindriderShip');				     
        
        $this->addPrimarySystem(new Reactor(7, 35, 0, 0));
		$cnc = new CnC(8, 16, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem($cnc);
		$cnc = new SecondaryCnC(8, 16, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem($cnc);     
      
        $scanner = new ElintScanner(7, 22, 0, 12);
		$scanner->markMindrider();
		$this->addPrimarySystem($scanner);	        
        $this->addPrimarySystem(new Engine(7, 23, 0, 12, 4));
        $this->addPrimarySystem(new MindriderHangar(6, 12, 0, 12));        
		$this->addPrimarySystem(new ThoughtShieldGenerator(7, 24, 8, 25)); //$armor, $maxhealth, $power used, output				
        $this->addPrimarySystem(new UltraPulseCannon(7, 0, 0, 0, 360));
        $this->addPrimarySystem(new SecondSight(7, 0, 0, 0, 360));
		$this->addPrimarySystem((new JumpEngine(7, 25, 8, 8))->markAncient());   		  		
      
	
		$this->addLeftFrontSystem(new ThoughtShield(0, 50, 25, 270, 360, 'FP'));
		$this->addLeftFrontSystem(new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 270, 90);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addFrontSystem($tPulsar);           
        $this->addFrontSystem(new MindriderThruster(6, 35, 0, 12, 1));           
		$this->addRightFrontSystem(new ThoughtShield(0, 50, 25, 0, 90, 'FS'));		
		$this->addRightFrontSystem(new SelfRepair(6, 6, 3)); //armor, structure, output 


		$tPulsar = new TriopticPulsar(6, 0, 0, 90, 270);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addAftSystem($tPulsar);         
        $this->addAftSystem(new MindriderThruster(6, 35, 0, 12, 2));        
            	
        //$this->addLeftAftSystem(new MindriderThruster(6, 35, 0, 12, 3));  
        $thrust = new MindriderThruster(6, 35, 0, 12, 3);
		$thrust->overkillArcStructures = array(31, 42); //overkill spills to whichever Port quarter is in arc
        $thrust->setStructureHome(array(31, 32));			
		$this->addLeftSystem($thrust);   		
		$this->addLeftAftSystem(new ThoughtShield(0, 50, 25, 180, 270, 'AP')); 			              
		$this->addLeftAftSystem(new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 180, 360);
		$tPulsar->overkillArcStructures = array(31, 42); //overkill spills to whichever Port quarter is in arc		
		$tPulsar->addTag("Trioptic Pulsar");
        $tPulsar->setStructureHome(array(31, 32));			
		$this->addLeftSystem($tPulsar);
		                                                             
        //$this->addRightAftSystem(new MindriderThruster(6, 35, 0, 12, 4));   
        $thrust = new MindriderThruster(6, 35, 0, 12, 4);
		$thrust->overkillArcStructures = array(41, 32); //overkill spills to whichever Stbd quarter is in arc
        $thrust->setStructureHome(array(41, 42));		
		$this->addRightSystem($thrust); 	
		$this->addRightAftSystem(new ThoughtShield(0, 50, 25, 90, 180, 'AS'));		
		$this->addRightAftSystem(new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 0, 180);
		$tPulsar->overkillArcStructures = array(41, 32); //overkill spills to whichever Stbd quarter is in arc		
		$tPulsar->addTag("Trioptic Pulsar");
        $tPulsar->setStructureHome(array(41, 42));		
		$this->addRightSystem($tPulsar);	         
	 			                  		                      
              			          
		//structures
        $this->addLeftFrontSystem(new Structure(7, 88));
        $this->addRightAftSystem(new Structure(7, 88));
        $this->addLeftAftSystem(new Structure(7, 88));
        $this->addRightFrontSystem(new Structure(7, 88));
        $this->addPrimarySystem(new Structure(8, 90));
		
		
		$this->hitChart = array(
			0=> array( //PRIMARY
				8 => "Structure",
				10 => "Ultra Pulse Cannon",
				12 => "Thought Shield",
				13 => "Second Sight",
				14 => "ELINT Scanner",
				15 => "Hangar",				
				16 => "Engine",
				17 => "Jump Engine",
				19 => "Reactor",
				20 => "TAG:C&C",
			),
			31=> array( //Fwd
				4 => "TAG:Thruster",
				6 => "TAG:Trioptic Pulsar", 
				8 => "Self Repair",
				16 => "Structure",
				20 => "Primary",
			),
			32=> array( //Aft
				4 => "TAG:Thruster",
				6 => "TAG:Trioptic Pulsar", 
				8 => "Self Repair",
				16 => "Structure",
				20 => "Primary",
			),
			41=> array(
				4 => "TAG:Thruster",
				6 => "TAG:Trioptic Pulsar", 
				8 => "Self Repair",
				16 => "Structure",
				20 => "Primary",
			),
			42=> array(
				4 => "TAG:Thruster",
				6 => "TAG:Trioptic Pulsar", 
				8 => "Self Repair",
				16 => "Structure",
				20 => "Primary",
			),

		);
		
    }
}


?>
