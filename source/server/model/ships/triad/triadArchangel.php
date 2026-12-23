<?php declare(strict_types=1);
class triadArchangel extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 6400;
		$this->faction = "The Triad";
        $this->phpclass = "triadArchangel";
        $this->shipClass = "Order: Archangel";
        $this->imagePath = "img/ships/triadArchangel.png";
        $this->canvasSize = 200;
	    $this->isd = 'Primordial';
        $this->shipSizeClass = 3; 
		$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial

		$this->triadOrder = true;	//Important to ensure immunity from Flare Generator!	

        $this->gravitic = true;
		$this->advancedArmor = true;  
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 4;
		$this->iniativebonus = 2 *5;

		$this->notes = 'Triad Capital Ship'; 

		$this->fighters = array("Triad Fighter"=>12);

		/*Triad use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'TriadShip');

		$this->addPrimarySystem(0, new Reactor(8, 25, 0, 0));//armor, structure, power req, output
        $cnc = new CnC(8, 24, 0, 0);
			$cnc->addTriad(); //Triad Command Node
			$this->addPrimarySystem(1, $cnc);
//		$scanner = new Scanner(8, 24, 0, 15);
//			$scanner->markAdvanced();
//			$this->addPrimarySystem($scanner);			
        $scanner = new ElintScanner(8, 24, 0, 15);  //a regular ELINT ship - neither Constrained nor Jealous
			$scanner->markAdvanced();
			$this->addPrimarySystem(2, $scanner);	        
		$this->addPrimarySystem(3, new Engine(8, 25, 0, 18, 3));
//        $this->addPrimarySystem(new StructureSelfRepair(8, 24, 24)); //armor, structure, output
        $this->addPrimarySystem(4, new CoopStructureSelfRepair(8, 24, 24)); //armor, structure, output
        $this->addPrimarySystem(5, new SelfRepair(8, 18, 8)); //armor, structure, output
        $this->addPrimarySystem(6, new FlareGenerator(8, 16, 8, 0, 360));	
		
        $this->addFrontSystem(7, new GraviticThruster(8, 13, 0, 5, 1));		
        $this->addFrontSystem(8, new GraviticThruster(8, 13, 0, 5, 1));		
        $this->addFrontSystem(9, new GraviticThruster(8, 13, 0, 5, 1));		
        $this->addFrontSystem(10, new PhotonicPrismBeam(8, 24, 8, 270, 90));	
        $this->addFrontSystem(11, new PhotonicPrismBeam(8, 24, 8, 270, 90));	
        $this->addFrontSystem(12, new NeutronBurst(6, 12, 4, 240, 360));	
        $this->addFrontSystem(13, new NeutronBurst(6, 12, 4, 0, 120));	

		$this->addAftSystem(14, new GraviticThruster(8, 20, 0, 6, 2));
		$this->addAftSystem(15, new GraviticThruster(8, 20, 0, 6, 2));
		$this->addAftSystem(16, new GraviticThruster(8, 20, 0, 6, 2));
        $this->addAftSystem(17, new PhotonicPrismBeam(8, 24, 8, 90, 270));	
		$this->addAftSystem(18, (new JumpEngine(8, 25, 5, 8))->markAncient());        

        $this->addLeftSystem(19, new GraviticThruster(8, 25, 0, 8, 3)); 		
        $this->addLeftSystem(20, new PhotonicPrismBeam(8, 24, 8, 210, 30));	

        $this->addRightSystem(21, new GraviticThruster(8, 25, 0, 8, 4)); 				
        $this->addRightSystem(22, new PhotonicPrismBeam(8, 24, 8, 330, 150));	

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 8, 90));
        $this->addAftSystem(24, new Structure( 8, 90));
        $this->addLeftSystem(25, new Structure( 8, 80));
        $this->addRightSystem(26, new Structure( 8, 80));
        $this->addPrimarySystem(28, new Structure( 9, 75 ));
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				10 => "Structure",
				11 => "Flare Generator",
				12 => "Self Repair",
				13 => "Cooperative Structure Self Repair",
				15 => "ELINT Scanner",                
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array( //Fwd
				4 => "Thruster",
				7 => "Photonic Prism Beam", 
				9 => "Neutron Burst",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				6 => "Thruster",
				8 => "Photonic Prism Beam",
				10 => "Jump Engine",
				18 => "Structure",  				
				20 => "Primary",
			),
			3=> array( //Port
				6 => "Thruster",
				9 => "Photonic Prism Beam", 
				18 => "Structure",
				20 => "Primary",
			),
			4=> array( //Stbd
				6 => "Thruster",
				9 => "Photonic Prism Beam", 
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
