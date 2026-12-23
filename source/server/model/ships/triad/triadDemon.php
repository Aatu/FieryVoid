<?php declare(strict_types=1);
class triadDemon extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 4550;
		$this->faction = "The Triad";
        $this->phpclass = "triadDemon";
        $this->shipClass = "Chaos: Demon";
        $this->imagePath = "img/ships/triadDemon.png";
        $this->canvasSize = 200;
	    $this->isd = 'Primordial';
        $this->shipSizeClass = 3; 
		$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->agile = true;
				
        $this->gravitic = true;
		$this->advancedArmor = true;  
		$this->skinDancer = true; 	
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 4;
		$this->iniativebonus = 2 *5;

		$this->notes = 'Triad Capital Ship'; 
		$this->notes .= '<br>Atmospheric Capable'; 

		$this->fighters = array("Triad Fighter"=>12);

		$this->addPrimarySystem(0, new Reactor(8, 30, 0, 0));//armor, structure, power req, output
        $cnc = new CnC(8, 24, 0, 0);
			$cnc->addTriad(); //Triad Command Node
			$this->addPrimarySystem(1, $cnc);
//		$scanner = new Scanner(8, 24, 0, 15);
//			$scanner->markAdvanced();
//			$this->addPrimarySystem($scanner);			
        $scanner = new ElintScanner(8, 24, 0, 14);
			$scanner->markAdvanced();
			$scanner->markJealous(); //Jealous ELINT
			$this->addPrimarySystem(2, $scanner);	        
		$this->addPrimarySystem(3, new Engine(8, 25, 0, 15, 3));
//        $this->addPrimarySystem(new StructureSelfRepair(8, 24, 24)); //armor, structure, output
        $this->addPrimarySystem(4, new CoopStructureSelfRepair(8, 20, 21)); //armor, structure, output

		/*Triad use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'TriadShip');
 		
        $this->addFrontSystem(5, new GraviticThruster(7, 13, 0, 5, 1));		
        $this->addFrontSystem(6, new GraviticThruster(7, 13, 0, 5, 1));		
        $this->addFrontSystem(7, new GraviticThruster(7, 13, 0, 5, 1));		
        $this->addFrontSystem(8, new PlasmaDriver(7, 6, 6, 300, 60));	
        $this->addFrontSystem(9, new AntimatterSlicer(6, 12, 4, 270, 90));	
        $this->addFrontSystem(10, new SingularityMine(4, 28, 16, 300, 60));	
        $this->addFrontSystem(11, new AntimatterWave(4, 20, 8, 300, 60));	
        $this->addFrontSystem(12, new AntimatterSlicer(6, 12, 4, 270, 90));	
        $this->addFrontSystem(13, new PlasmaDriver(7, 6, 6, 300, 60));	

		$this->addAftSystem(14, new GraviticThruster(7, 18, 0, 5, 2));
		$this->addAftSystem(15, new GraviticThruster(7, 18, 0, 5, 2));
		$this->addAftSystem(16, new GraviticThruster(7, 18, 0, 5, 2));
		$this->addAftSystem(17, (new JumpEngine(8, 25, 5, 8))->markAncient());        
        $this->addAftSystem(18, new SelfRepair(8, 15, 7)); //armor, structure, output

        $this->addLeftSystem(19, new GraviticThruster(7, 25, 0, 8, 3)); 		
        $this->addLeftSystem(20, new PlasmaDriver(7, 6, 6, 240, 360));	
        $this->addLeftSystem(21, new PlasmaDriver(7, 6, 6, 240, 360));	

        $this->addRightSystem(22, new GraviticThruster(7, 25, 0, 8, 4)); 				
        $this->addRightSystem(23, new PlasmaDriver(7, 6, 6, 0, 120));	
        $this->addRightSystem(24, new PlasmaDriver(7, 6, 6, 0, 120));	

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 7, 120));
        $this->addAftSystem(26, new Structure( 8, 90));
        $this->addLeftSystem(27, new Structure( 7, 64));
        $this->addRightSystem(28, new Structure( 7, 64));
        $this->addPrimarySystem(30, new Structure( 8, 60));
	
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
				6 => "Singularity Mine", 
				8 => "Antimatter Wave",
				10 => "Antimatter Slicer",
				11 => "Plasma Driver",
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
				6 => "Thruster",
				9 => "Plasma Driver", 
				18 => "Structure",
				20 => "Primary",
			),
			4=> array( //Stbd
				6 => "Thruster",
				9 => "Plasma Driver", 
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
