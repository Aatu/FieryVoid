<?php declare(strict_types=1);
class kirishiacOverlord extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 4300;
	$this->faction = "Kirishiac Lords";
        $this->phpclass = "kirishiacOverlord";
        $this->imagePath = "img/ships/kirishiacOverlord.png";
        $this->shipClass = "Overlord";
        $this->shipSizeClass = 3;
	    $this->isd = "Ancient";
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
	    $this->notes = 'Atmospheric capable.';
        $this->variantOf = "Lordship";
        $this->canvasSize = 300;        

        $this->gravitic = true;
		$this->advancedArmor = true;   
		$this->hardAdvancedArmor = true;
		
        $this->forwardDefense = 16;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 4;
        $this->pivotcost = 2;
		$this->iniativebonus = 10;

        $orbitalHitChart = array( //Orbital Hits sub-chart (d20): 1-6 the mounted weapon, 7-20 the orbital itself
            6 => "Weapon",
            20 => "Orbital"
            );

        $heavyOrbitalHitChart = array( //Heavy Orbital Hits sub-chart (d20): 1-6 the mounted weapon, 7-8 the attached Self Repair, 9-20 the orbital itself
            6 => "Weapon",
            8 => "Self Repair",
            20 => "Orbital"
            );

		/*Kirishiac use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'KirshiacShip');  

        $this->addPrimarySystem(0, new Reactor(7, 35, 0, 0));
        $this->addPrimarySystem(1, new FlagBridge(8, 24, 0, 1, 'Kirishiac Command Bonus', 30,  true, true, true, false));
		$scanner = new Scanner(7, 24, 0, 14);
		$scanner->markAdvanced();
		$this->addPrimarySystem(2, $scanner);			
        $this->addPrimarySystem(3, new Engine(7, 30, 0, 14, 4));
        $this->addPrimarySystem(4, (new JumpEngine(8, 25, 6, 8))->markAncient());
        $this->addPrimarySystem(5, new SelfRepair(7, 12, 6)); //armor, structure, output


		//orbital 5th arg (profileAdjust) is legacy/ignored - defence profile is flat per class (8 / Light 7 / Heavy 10)
		$orbitalA = new KirishiacOrbital(6, 18, 'L', 'A', 0, $orbitalHitChart);
		$beamA = new AntigravityBeam(6, 6, 3, 240, 60, 'A');
		$orbitalA->addOrbitalWeapon($beamA);
		$this->addFrontSystem(6, $orbitalA);
		$this->addFrontSystem(7, $beamA);

		$orbitalB = new KirishiacOrbital(6, 18, 'R', 'B', 0, $orbitalHitChart);
		$beamB = new AntigravityBeam(6, 6, 3, 300, 120, 'B');
		$orbitalB->addOrbitalWeapon($beamB);
		$this->addFrontSystem(8, $orbitalB);
		$this->addFrontSystem(9, $beamB);

        $this->addFrontSystem(10, new GraviticThruster(7, 15, 0, 4, 1));		
        $this->addFrontSystem(11, new GraviticThruster(7, 15, 0, 4, 1));       
		$this->addFrontSystem(12, new HypergravitonBlaster(7, 30, 15, 300, 60));

		$orbitalF = new KirishiacOrbital(6, 18, 'R', 'F', 0, $orbitalHitChart);
		$beamF = new AntigravityBeam(6, 6, 3, 120, 300, 'F');
		$orbitalF->addOrbitalWeapon($beamF);
		$this->addAftSystem(13, $orbitalF);
		$this->addAftSystem(14, $beamF);

		$orbitalE = new KirishiacOrbital(6, 18, 'L', 'E', 0, $orbitalHitChart);
		$beamE = new AntigravityBeam(6, 6, 3, 60, 240, 'E');
		$orbitalE->addOrbitalWeapon($beamE);
		$this->addAftSystem(15, $orbitalE);
		$this->addAftSystem(16, $beamE);
        
        $this->addAftSystem(17, new GraviticThruster(7, 15, 0, 4, 2));	
        $this->addAftSystem(18, new GraviticThruster(7, 15, 0, 4, 2));
        $this->addAftSystem(19, new GraviticThruster(7, 15, 0, 4, 2));
       
		//Heavy Orbital C (left section): the mounted Hypergraviton Beam stays operational while
		//docked, at the reduced stowed arc; the attached Self Repair may only service the
		//orbital's own systems (doubled while docked)
		$beamA = new HypergravitonBeam(7, 30, 12, 150, 30, 'A');
		$beamA->setStowedArcs(300, 360); //undeployed (docked) firing arc
        $selfRepairA = new SelfRepair(7, 4, 2); //armor, structure, output
		$hOrbitalA = new KirishiacHeavyOrbital(7, 42, 'L', 'A', 0, $heavyOrbitalHitChart);
		$hOrbitalA->addOrbitalWeapon($beamA);
        $hOrbitalA->addOrbitalSystem($selfRepairA);
		$this->addLeftSystem(20, $beamA);
		$this->addLeftSystem(21, $hOrbitalA);
		$this->addLeftSystem(22, $selfRepairA);

        $this->addLeftSystem(23, new GraviticThruster(7, 25, 0, 7, 3));


		$beamB = new HypergravitonBeam(7, 30, 12, 330, 210, 'B');
		$beamB->setStowedArcs(0, 60); //undeployed (docked) firing arc
        $selfRepairB = new SelfRepair(7, 4, 2); //armor, structure, output
		$hOrbitalB = new KirishiacHeavyOrbital(7, 42, 'R', 'B', 0, $heavyOrbitalHitChart);
		$hOrbitalB->addOrbitalWeapon($beamB);
        $hOrbitalB->addOrbitalSystem($selfRepairB);
		$this->addRightSystem(24, $beamB);
		$this->addRightSystem(25, $hOrbitalB);
		$this->addRightSystem(26, $selfRepairB);

        $this->addRightSystem(27, new GraviticThruster(7, 25, 0, 7, 4));


        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure( 8, 72));  
        $this->addAftSystem(29, new Structure( 8, 72));   
        $this->addLeftSystem(30, new Structure( 8, 90));  
        $this->addRightSystem(31, new Structure( 8, 90));  
        $this->addPrimarySystem(33, new Structure( 8, 72));
        

        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
                    12 => "Self Repair",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Jump Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    7 => "Hypergraviton Blaster",
                    10 => "Orbital",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    8 => "Thruster",
                    10 => "Orbital",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
                    11 => "Heavy Orbital",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    5 => "Thruster",
                    11 => "Heavy Orbital",
                    18 => "Structure",
                    20 => "Primary",
            ),
            
        );
    }
}
