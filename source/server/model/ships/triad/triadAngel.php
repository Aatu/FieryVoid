<?php declare(strict_types=1);

class triadAngel extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 2850;
        $this->faction = "The Triad";
        $this->phpclass = "triadAngel";
        $this->imagePath = "img/ships/triadAngel.png";
        $this->shipClass = "Order: Angel";
	    $this->isd = 'Primordial';
        $this->shipSizeClass = 2; 
		$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial

		$this->triadOrder = true;	//Important to ensure immunity from Flare Generator!	

        $this->gravitic = true;
		$this->advancedArmor = true;  

        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.75;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 50;

		$this->fighters = array("Triad Fighter"=>6);

		/*Triad use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'TriadShip');
         
        $this->addPrimarySystem(0, new Reactor(8, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(9, 16, 0, 0));
		$scanner = new Scanner(8, 20, 0, 14);
			$scanner->markAdvanced();
			$this->addPrimarySystem(2, $scanner);			
		$this->addPrimarySystem(3, new Engine(8, 18, 0, 12, 3));
        $this->addPrimarySystem(4, new StructureSelfRepair(8, 20, 21)); //armor, structure, output
        $this->addPrimarySystem(5, new SelfRepair(8, 15, 7)); //armor, structure, output
        $this->addPrimarySystem(6, new FlareGenerator(8, 16, 8, 0, 360));	
        $this->addPrimarySystem(7, new GraviticThruster(8, 20, 0, 7, 3)); 		
        $this->addPrimarySystem(8, new GraviticThruster(8, 20, 0, 7, 4)); 				

        $this->addFrontSystem(9, new GraviticThruster(8, 10, 0, 3, 1));
        $this->addFrontSystem(10, new GraviticThruster(8, 10, 0, 3, 1));
        $this->addFrontSystem(11, new GraviticThruster(8, 10, 0, 3, 1));
        $this->addFrontSystem(12, new PhotonicPrismBeam(8, 24, 8, 210, 30));	
        $this->addFrontSystem(13, new PhotonicPrismBeam(8, 24, 8, 330, 150));	
        
        $this->addAftSystem(14, new GraviticThruster(8, 15, 0, 4, 2));
        $this->addAftSystem(15, new GraviticThruster(8, 15, 0, 4, 2));
        $this->addAftSystem(16, new GraviticThruster(8, 15, 0, 4, 2));
        $this->addAftSystem(17, new PhotonicPrismBeam(8, 24, 8, 90, 270));	
		$this->addAftSystem(18, (new JumpEngine(8, 15, 4, 8))->markAncient());        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 8, 75));
        $this->addAftSystem(20, new Structure( 8, 63));
        $this->addPrimarySystem(22, new Structure( 9, 65));

        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "Thruster",
					11 => "Flare Generator",
					12 => "Self Repair",
					13 => "Structure Self Repair",
                    15 => "Scanner",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
                    9 => "Photonic Prism Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Photonic Prism Beam",
                    10 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
      );
    }
}

?>
