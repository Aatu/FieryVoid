<?php declare(strict_types=1);
class triadLesserTriumviron extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 4800;
		$this->faction = "The Triad";
        $this->phpclass = "triadLesserTriumviron";
        $this->shipClass = "Unified: Lesser Triumviron";
        $this->imagePath = "img/ships/triadLesserTriumviron.png";
        $this->canvasSize = 200;
	    $this->isd = 'Ancient';
        $this->shipSizeClass = 3; 
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
		$this->occurence = "unique";

        $this->gravitic = true;
		$this->advancedArmor = true;  
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 4;
		$this->iniativebonus = 2 *5;

		$this->notes = 'Unified Triad'; 
		$this->notes .= '<br>Triad Capital Ship'; 

		$this->fighters = array("Triad Fighter"=>12);

		$t1l = new GraviticThruster(7, 10, 0, 4, 1);
		$t3l = new GraviticThruster(7, 23, 0, 8, 3);

		$t1r = new GraviticThruster(7, 10, 0, 4, 1);
		$t4r = new GraviticThruster(7, 23, 0, 8, 4);

		$this->addLeftSystem(0, $t1l);
		$this->addLeftSystem(1, $t3l);
		$this->addRightSystem(2, $t1r);
		$this->addRightSystem(3, $t4r);

		/*Triad use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'TriadShip');
		
		$this->addPrimarySystem(4, new Reactor(8, 30, 0, 0));//armor, structure, power req, output
        $cnc = new CnC(8, 16, 0, 0);
			$cnc->addTriad(); //Triad Command Node
			$this->addPrimarySystem(5, $cnc);
//		$scanner = new Scanner(8, 24, 0, 15);
//			$scanner->markAdvanced();
//			$this->addPrimarySystem($scanner);			
        $scanner = new ElintScanner(8, 20, 0, 14);
			$scanner->markAdvanced();
			$scanner->markJealous(); //Jealous ELINT
			$this->addPrimarySystem(6, $scanner);	        
		$this->addPrimarySystem(7, new Engine(8, 20, 0, 12, 3));
//        $this->addPrimarySystem(new StructureSelfRepair(8, 24, 24)); //armor, structure, output
        $this->addPrimarySystem(8, new CoopStructureSelfRepair(8, 16, 16)); //armor, structure, output
		
		$hyperplasma = new HyperplasmaCutter(7, 16, 9, 270, 90);
			$hyperplasma->displayName = 'Hyperplasma Cutter A';
			$this->addFrontSystem(9, $hyperplasma);
        $this->addFrontSystem(10, new GraviticThruster(7, 10, 0, 4, 1));		

		$this->addAftSystem(11, new GraviticThruster(7, 10, 0, 4, 2));
		$this->addAftSystem(12, new GraviticThruster(7, 10, 0, 4, 2));
		$this->addAftSystem(13, new GraviticThruster(7, 10, 0, 4, 2));
        $this->addAftSystem(14, new SelfRepair(8, 12, 6)); //armor, structure, output
		$this->addAftSystem(15, (new JumpEngine(8, 25, 5, 8))->markAncient());        

		$hyperplasma = new HyperplasmaCutter(7, 16, 9, 270, 90);
			$hyperplasma->displayName = 'Hyperplasma Cutter B';
			$this->addLeftSystem(16, $hyperplasma);
//        $this->addLeftSystem(new GraviticThruster(7, 13, 0, 5, 1));       
//        $this->addLeftSystem(new GraviticThruster(7, 23, 0, 8, 3)); 		

		$hyperplasma = new HyperplasmaCutter(7, 16, 9, 270, 90);
			$hyperplasma->displayName = 'Hyperplasma Cutter C';
			$this->addRightSystem(17, $hyperplasma);
//        $this->addRightSystem(new GraviticThruster(7, 13, 0, 5, 1));       
//        $this->addRightSystem(new GraviticThruster(7, 23, 0, 8, 4)); 				

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 7, 51));
        $this->addAftSystem(19, new Structure( 8, 90));
        $this->addLeftSystem(20, new Structure( 7, 70));
        $this->addRightSystem(21, new Structure( 7, 70));
        $this->addPrimarySystem(23, new Structure( 8, 75 ));
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				12 => "Structure",
				13 => "Cooperative Structure Self Repair",
				15 => "ELINT Scanner",                
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array( //Fwd
				4 => "Thruster",
				6 => "Hyperplasma Cutter A", 
				18 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				6 => "Thruster",
				8 => "Self Repair",
				10 => "Jump Engine",
				18 => "Structure",  				
				20 => "Primary",
			),
			3=> array( //Port
				5 => "Thruster",
				7 => "2:Thruster",
				9 => "Hyperplasma Cutter B", 
				18 => "Structure",
				20 => "Primary",
			),
			4=> array( //Stbd
				5 => "Thruster",
				7 => "2:Thruster",
				9 => "Hyperplasma Cutter C", 
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
