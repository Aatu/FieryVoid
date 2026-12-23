<?php declare(strict_types=1);
class triadSpecter extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1700;
		$this->faction = "The Triad";
		$this->phpclass = "triadSpecter";
		$this->imagePath = "img/ships/triadSpecter.png";
		$this->shipClass = "Neutrality: Specter";
		$this->canvasSize = 100;
	    $this->isd = 'Primordial';
        $this->shipSizeClass = 1; 
		$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial

        $this->agile = true;

        $this->gravitic = true;
		$this->advancedArmor = true;  
		$this->skinDancer = true; 	

		$this->forwardDefense = 12;
		$this->sideDefense = 13;

		$this->turncost = 0.33;
		$this->turndelaycost = 0.33;
		$this->accelcost = 2;
		$this->rollcost = 3;
		$this->pivotcost = 2;
		$this->iniativebonus = 70;

		$this->notes = "Cannot control fighters";		
		$this->notes .= "<br>Atmospheric Capable";		

		/*Triad use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'TriadShip');

		$this->addPrimarySystem(0, new Reactor(7, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(8, 12, 0, 0));
		$scanner = new Scanner(8, 20, 0, 12);
			$scanner->markAdvanced();
			$this->addPrimarySystem(2, $scanner);			
		$this->addPrimarySystem(3, new Engine(7, 20, 0, 12, 4));
        $this->addPrimarySystem(4, new StructureSelfRepair(7, 12, 6)); //armor, structure, output
        $this->addPrimarySystem(5, new AdvParticleBlastGun(7, 16, 7, 0, 360));	
        $this->addPrimarySystem(6, new GraviticThruster(7, 15, 0, 9, 3)); 		
        $this->addPrimarySystem(7, new GraviticThruster(7, 15, 0, 9, 4)); 				

		$this->addFrontSystem(8, new GraviticThruster(6, 11, 0, 4, 1));
		$this->addFrontSystem(9, new GraviticThruster(6, 11, 0, 4, 1));
        $this->addFrontSystem(10, new AdvParticleBlastGun(6, 16, 8, 240, 360));	
        $this->addFrontSystem(11, new AdvParticleBlastGun(6, 16, 8, 300, 60));	
        $this->addFrontSystem(12, new HyperplasmaStream(7, 10, 7, 300, 60));	
        $this->addFrontSystem(13, new AdvParticleBlastGun(6, 16, 8, 300, 60));	
        $this->addFrontSystem(14, new AdvParticleBlastGun(6, 16, 8, 0, 120));	

		$this->addAftSystem(15, new GraviticThruster(6, 13, 0, 4, 2));
		$this->addAftSystem(16, new GraviticThruster(6, 13, 0, 4, 2));
		$this->addAftSystem(17, new GraviticThruster(6, 13, 0, 4, 2));
        $this->addAftSystem(18, new AdvParticleBlastGun(6, 16, 8, 120, 240));	
        $this->addAftSystem(19, new SelfRepair(7, 4, 2)); //armor, structure, output
		$this->addAftSystem(20, (new JumpEngine(7, 16, 7, 10))->markAncient());        
	
        $this->addPrimarySystem(22, new Structure( 8, 60));
		
				$this->hitChart = array(
                0=> array(
                        11 => "Thruster",
						12 => "Structure Self Repair",
                        14 => "Scanner",
                        16 => "Engine",
						17 => "Advanced Particle Blast Gun",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        7 => "Hyperplasma Stream",
						9 => "Advanced Particle Blast Gun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
						9 => "Self Repair",
						11 => "Advanced Particle Blast Gun",
                        13 => "Jump Engine",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}



?>
