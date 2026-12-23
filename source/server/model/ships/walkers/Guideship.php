<?php declare(strict_types=1);
class Guideship extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 2350;
		$this->faction = "Walkers of Sigma-957";
        $this->phpclass = "Guideship";
        $this->shipClass = "Guideship";
        $this->imagePath = "img/ships/WalkerPathfinder.png";
        $this->canvasSize = 150;
	    $this->isd = 'Ancient';
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial

		$this->variantOf = 'Pathfinder';
		//$this->variantOf = "NONE";

        $this->gravitic = true;
		$this->advancedArmor = true;  
        
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 4;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 14 *5;
		//Docking Bay box cost (WALKERS_OF_SIGMA_PLAN.md 3.14, D18): 12 boxes, as the Pathfinder.
		$this->unitSize = 1/12;

		/*Walkers will use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'WalkerShip');

		$this->fighters = array("Mapmaker Probes"=>6);			
		
         
		$this->addPrimarySystem(0, new Reactor(6, 12, 0, 0));//armor, structure, power req, output
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
		$scanner = new Scanner(6, 26, 0, 15);
		$scanner->markAdvanced();
		$this->addPrimarySystem(2, $scanner);			
		$this->addPrimarySystem(3, new Engine(5, 15, 0, 10, 3));		
        $this->addPrimarySystem(4, new SelfRepair(6, 3, 2)); //armor, structure, output
		$jumpEngine = new JumpEngine(6, 30, 12, 3);
		$jumpEngine->markExtraDimensional(); //Stage 20: a Walker drive (Stage 15) that can also abduct enemy units
		$this->addPrimarySystem(5, $jumpEngine);
		$this->addPrimarySystem(6, new GraviticThruster(6, 20, 0, 5, 3));
		$this->addPrimarySystem(7, new GraviticThruster(6, 20, 0, 5, 4));		
		
		
        $this->addFrontSystem(8, new GraviticThruster(6, 12, 0, 4, 1));
        $this->addFrontSystem(9, new GraviticThruster(6, 12, 0, 4, 1));			       		
		$this->addFrontSystem(10, new MediumLightningArray(6, 0, 0, 300, 60));
		$this->addFrontSystem(11, new ChromaticPulseDriver(6, 0, 0, 240, 360));
		$this->addFrontSystem(12, new ChromaticPulseDriver(6, 0, 0, 0, 120));		
		$this->addFrontSystem(13, new EnergyDrainingMine(6, 0, 0, 300, 60));				

		$this->addAftSystem(14, new EnergyDrainingField(6, 32, 12, 4, true));
        $this->addAftSystem(15, new Hangar(6, 6, 6)); //armor, structure, output				
		$this->addAftSystem(16, new GraviticThruster(6, 12, 0, 5, 2));
		$this->addAftSystem(17, new GraviticThruster(6, 12, 0, 5, 2));


        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(19, new Structure( 6, 84 ));
		
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				7 => "Thruster",			
				9 => "Extra-Dimensional Jump Drive",			
				11 => "Self Repair",
				14 => "Scanner",                
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array( //Fwd
				3 => "Thruster",
				5 => "Energy Draining Mine",
				8 => "Medium Lightning Array",
				10 => "Chromatic Pulse Driver",				
				18 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				6 => "Thruster",
				9 => "Energy Draining Field",
				11 => "Hangar",				
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
