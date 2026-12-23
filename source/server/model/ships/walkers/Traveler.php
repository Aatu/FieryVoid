<?php declare(strict_types=1);
class Traveler extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 5400;
		$this->faction = "Walkers of Sigma-957";
        $this->phpclass = "Traveler";
        $this->shipClass = "Traveler";
        $this->imagePath = "img/ships/WalkerTraveler.png";
        $this->canvasSize = 250;
	    $this->isd = 'Ancient';
        $this->shipSizeClass = 3; 
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
		//$this->variantOf = "NONE";
				
        $this->gravitic = true;
		$this->advancedArmor = true;  
        
        $this->forwardDefense = 17;
        $this->sideDefense = 14;
        
        $this->turncost = 1;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 1;
        $this->pivotcost = 6;
		$this->iniativebonus = 2 *5;

		$this->fighters = array("Mapmaker Probes"=>36);

		/*Walkers will use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'WalkerShip');
		
         
		$this->addPrimarySystem(0, new Reactor(7, 30, 0, 0));//armor, structure, power req, output
        $this->addPrimarySystem(1, new CnC(7, 28, 0, 0));
		$scanner = new Scanner(7, 28, 0, 14);
		$scanner->markAdvanced();
		$this->addPrimarySystem(2, $scanner);			
		$this->addPrimarySystem(3, new Engine(7, 28, 0, 16, 4));
		//STAGE 17 (WALKERS_OF_SIGMA_PLAN.md 3.15): the only Self Repair in the game that also services
		//what its ship carries - the Structure, C&C, Self Repair and criticals of every SHIP docked in
		//the aft Docking Bay, always after its own hull. Set on the instance, not a subclass, so the
		//hit chart's "Self Repair" row and every existing SelfRepair path are untouched.
		$travelerRepair = new SelfRepair(7, 22, 9); //armor, structure, output
		$travelerRepair->servicesDockedUnits = true;
		$this->addPrimarySystem(4, $travelerRepair);
		$jumpEngine = new JumpEngine(7, 30, 12, 6);
		$jumpEngine->markExtraDimensional(); //Stage 20: a Walker drive (Stage 15) that can also abduct enemy units
		$this->addPrimarySystem(5, $jumpEngine);		
		
        $this->addFrontSystem(6, new GraviticThruster(6, 20, 0, 5, 1));
        $this->addFrontSystem(7, new GraviticThruster(6, 20, 0, 5, 1));			       
		$this->addFrontSystem(8, new LightningArray(6, 0, 0, 270, 90));
		$this->addFrontSystem(9, new ChromaticPulseDriver(6, 0, 0, 270, 90));


		$this->addAftSystem(10, new GraviticThruster(6, 30, 0, 8, 2));
		//STAGE 16: the aft bay is the Docking Bay (WALKERS_OF_SIGMA_PLAN.md 3.14). Mapmaker Probes use it
		//as an ordinary hangar; it also docks whole ships - Scribe 4 boxes, Pathfinder/Guideship 12,
		//Waymarker 24 (its two-turn procedure is deferred, so it counts in the Fleet Checker only).
		//Same position as the Hangar it replaces, so no system id moves. Args: armour, boxes, fighter
		//launch rate, launch direction, dockable ship class => ships per turn, the $fighters category
		//its boxes belong to. Rates: "12 Mapmakers OR 2 Scribes OR 1 Pathfinder" (user, 2026-09-11).
        $travelerBay = new DockingBay(6, 24, 12, 0, array('Scribe' => 2, 'Pathfinder' => 1, 'Guideship' => 1, 'Waymarker' => 1), 'Mapmaker Probes');
		//STAGE 18 (WALKERS_OF_SIGMA_PLAN.md 3.16, D20): the ships aboard feed the Traveler's reactor -
		//their surpluses are summed and every 4 points gives the Traveler 1, floored. On the INSTANCE
		//for the same reason servicesDockedUnits above is: no subclass, no system id move, and no other
		//Docking Bay becomes a power tap by accident. Read only on the client (see the flag's own note).
		$travelerBay->sharesDockedPower = true;
        $this->addAftSystem(11, $travelerBay);
		$this->addAftSystem(12, new GraviticThruster(6, 30, 0, 8, 2));
		$this->addAftSystem(13, new EnergyDrainingField(6, 0, 0));


		$this->addLeftSystem(14, new GraviticThruster(6, 30, 0, 8, 3));
		$this->addLeftSystem(15, new ChromaticPulseDriver(6, 0, 0, 240, 360)); //STAGE 3
        $this->addLeftSystem(16, new Hangar(6, 6, 6, 5));


		$this->addRightSystem(17, new GraviticThruster(6, 30, 0, 8, 4));
		$this->addRightSystem(18, new ChromaticPulseDriver(6, 0, 0, 0, 120)); //STAGE 3
        $this->addRightSystem(19, new Hangar(6, 6, 6, 1));
				

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 7, 80));
        $this->addAftSystem(21, new Structure( 7, 96));
        $this->addLeftSystem(22, new Structure( 7, 96));
        $this->addRightSystem(23, new Structure( 7, 96));
        $this->addPrimarySystem(25, new Structure( 7, 108 ));
		
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				9 => "Structure",
				11 => "Extra-Dimensional Jump Drive",
				13 => "Self Repair",
				15 => "Scanner",                
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array( //Fwd
				4 => "Thruster",
				6 => "Lightning Array",
				8 => "Chromatic Pulse Driver",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				6 => "Thruster",
				9 => "Energy Draining Field",
				11 => "Docking Bay",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array( //Fwd
				6 => "Thruster",
				8 => "Chromatic Pulse Driver",
				9 => "Hangar", 				
				18 => "Structure",
				20 => "Primary",
			),
			4=> array( //Fwd
				6 => "Thruster",
				8 => "Chromatic Pulse Driver",
				9 => "Hangar", 				
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
