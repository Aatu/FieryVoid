<?php declare(strict_types=1);
class Consortium extends MindriderHCV{
     
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 2125;
		$this->faction = "Mindriders";
        $this->phpclass = "Consortium";
        $this->imagePath = "img/ships/MindriderConsortium1.png";
        $this->shipClass = "Consortium";
        $this->shipSizeClass = 2;
	    $this->isd = 'Ancient';
		$this->factionAge = 3;
		$this->canvasSize = 200;							    

		$this->notes = 'Special Hull Arrangement';
		$this->notes .= '<br>Ignores Manoeuvre Hit Modifiers';		
		
        $this->gravitic = true;
		$this->advancedArmor = true; 		    
		
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 0;
		$this->ignoreManoeuvreMods = true;         
       
		$this->iniativebonus = 8 *5;   
		
		/*Use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'MindriderShip');				     

		      
        $this->addPrimarySystem(0, new Reactor(6, 20, 0, 0));
		$cnc = new CnC(7, 16, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(1, $cnc);
		$cnc = new SecondaryCnC(7, 16, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(2, $cnc); 
        
        $scanner = new ElintScanner(6, 24, 0, 10);
		$scanner->markMindrider();
		$this->addPrimarySystem(3, $scanner);	        
        $this->addPrimarySystem(4, new Engine(7, 15, 0, 10, 4));
		$this->addPrimarySystem(5, (new JumpEngine(7, 25, 8, 8))->markAncient()); 
        $this->addPrimarySystem(6, new MindriderHangar(0, 1, 0, 0)); 	//technical system only		                	
		$this->addPrimarySystem(7, new ThoughtShieldGenerator(6, 15, 6, 15)); //$armor, $maxhealth, $power used, output
        $this->addPrimarySystem(8, new TelekineticCutter(6, 0, 0, 0, 360));	   	       
        $this->addPrimarySystem(9, new TelekineticCutter(6, 0, 0, 0, 360));         
        $this->addPrimarySystem(10, new TelekineticCutter(6, 0, 0, 0, 360)); 
        $this->addPrimarySystem(11, new ShieldReinforcement(6, 20, 10, 0, 360, 0));//Armour, Health, Power, sArc, eArc, Output.     
        
        $this->addFrontSystem(12, new MindriderThruster(6, 30, 0, 10, 1));       
        
		$this->addLeftSystem(13, new ThoughtShield(0, 30, 15, 240, 360, 'FP'));						
		$this->addLeftSystem(14, new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 240, 60);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addLeftSystem(15, $tPulsar);		
		$tPulsar = new TriopticPulsar( 6, 0, 0, 240, 60);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addLeftSystem(16, $tPulsar);		
        $this->addLeftSystem(17, new MindriderThruster(6, 30, 0, 10, 3));         			
	
 		$this->addAftSystem(18, new ThoughtShield(0, 30, 15, 120, 240, 'A'));  	
		$this->addAftSystem(19, new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 90, 270);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addAftSystem(20, $tPulsar);		
		$tPulsar = new TriopticPulsar( 6, 0, 0, 90, 270);
		$tPulsar->addTag("Trioptic Pulsar"); 
		$this->addAftSystem(21, $tPulsar);		             
        $this->addAftSystem(22, new MindriderThruster(6, 30, 0, 10, 2));                                                                       
               	
		$this->addRightSystem(23, new ThoughtShield(0, 30, 15, 0, 120, 'FS')); 		
		$this->addRightSystem(24, new SelfRepair(6, 6, 3)); //armor, structure, output 
		$tPulsar = new TriopticPulsar(6, 0, 0, 300, 120);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addRightSystem(25, $tPulsar);		
		$tPulsar = new TriopticPulsar(6, 0, 0, 300, 120);
		$tPulsar->addTag("Trioptic Pulsar");
		$this->addRightSystem(26, $tPulsar);	         
        $this->addRightSystem(27, new MindriderThruster(6, 30, 0, 10, 4));    			                  		                    

              			          
		//structures
        $this->addAftSystem(28, new Structure(7, 88));
        $this->addLeftSystem(29, new Structure(7, 88));
        $this->addRightSystem(30, new Structure(7, 88));
        $this->addPrimarySystem(32, new Structure(7, 60));
		

		
		$this->hitChart = array(
			0=> array( //PRIMARY
				8 => "Structure",
				10 => "Shield Reinforcement",
				11 => "Telekinetic Cutter",
				12 => "Thought Shield",
				14 => "ELINT Scanner",			
				16 => "Engine",
				17 => "Jump Engine",
				19 => "Reactor",
				20 => "TAG:C&C",
			),
			2=> array( //Aft
				6 => "TAG:Thruster",
				8 => "TAG:Trioptic Pulsar",  
				10 => "Self Repair",
				17 => "Structure",
				20 => "Primary",
			),
			31=> array(
				4 => "TAG:Thruster",
				6 => "TAG:Trioptic Pulsar", 
				8 => "Self Repair",
				17 => "Structure",
				20 => "Primary",
			),		
			41=> array(
				4 => "TAG:Thruster",
				6 => "TAG:Trioptic Pulsar", 
				8 => "Self Repair",
				17 => "Structure",
				20 => "Primary",
			),		
		);
		
    }
}


?>
