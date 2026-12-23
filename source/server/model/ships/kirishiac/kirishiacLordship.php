<?php declare(strict_types=1);
class kirishiacLordship extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 3400;
	$this->faction = "Kirishiac Lords";
        $this->phpclass = "kirishiacLordship";
        $this->imagePath = "img/ships/kirishiacLordship.png";
        $this->shipClass = "Lordship";
        $this->shipSizeClass = 3;
	    $this->isd = "Ancient";
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
	    $this->notes = 'Atmospheric capable.';
        $this->canvasSize = 300;

        $this->gravitic = true;
		$this->advancedArmor = true;   
		$this->hardAdvancedArmor = true;
		
        $this->forwardDefense = 15;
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

		/*Kirishiac use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'KirshiacShip');              

        $this->addPrimarySystem(0, new Reactor(7, 35, 0, 0));
        $this->addPrimarySystem(1, new CnC(8, 24, 0, 0));
		$scanner = new Scanner(7, 24, 0, 14);
		$scanner->markAdvanced();
		$this->addPrimarySystem(2, $scanner);			
        $this->addPrimarySystem(3, new Engine(7, 25, 0, 12, 4));
        $this->addPrimarySystem(4, (new JumpEngine(8, 25, 6, 8))->markAncient());
        $this->addPrimarySystem(5, new SelfRepair(7, 12, 6)); //armor, structure, output


		$orbitalA = new KirishiacOrbital(6, 18, 'L', 'A', -7, $orbitalHitChart);
		$beamA = new AntigravityBeam(6, 6, 3, 270, 90, 'A');
		$orbitalA->addOrbitalWeapon($beamA);
		$this->addFrontSystem(6, $orbitalA);
		$this->addFrontSystem(7, $beamA);

		$orbitalB = new KirishiacOrbital(6, 18, 'R', 'B', -7, $orbitalHitChart);
		$beamB = new AntigravityBeam(6, 6, 3, 270, 90, 'B');
		$orbitalB->addOrbitalWeapon($beamB);
		$this->addFrontSystem(8, $orbitalB);
		$this->addFrontSystem(9, $beamB);

        $this->addFrontSystem(10, new GraviticThruster(7, 15, 0, 4, 1));		
        $this->addFrontSystem(11, new GraviticThruster(7, 15, 0, 4, 1));       
		$this->addFrontSystem(12, new HypergravitonBlaster(7, 30, 15, 300, 60));

		$orbitalG = new KirishiacOrbital(6, 18, 'R', 'G', -7, $orbitalHitChart);
		$beamG = new AntigravityBeam(6, 6, 3, 90, 270, 'G');
		$orbitalG->addOrbitalWeapon($beamG);
		$this->addAftSystem(13, $orbitalG);
		$this->addAftSystem(14, $beamG);

		$orbitalH = new KirishiacOrbital(6, 18, 'L', 'H', -7, $orbitalHitChart);
		$beamH = new AntigravityBeam(6, 6, 3, 90, 270, 'H');
		$orbitalH->addOrbitalWeapon($beamH);
		$this->addAftSystem(15, $orbitalH);
		$this->addAftSystem(16, $beamH);
        
        $this->addAftSystem(17, new GraviticThruster(7, 15, 0, 4, 2));	
        $this->addAftSystem(18, new GraviticThruster(7, 15, 0, 4, 2));
        $this->addAftSystem(19, new GraviticThruster(7, 15, 0, 4, 2));
       
		$beamC = new AntigravityBeam(6, 6, 3, 120, 300, 'C');
		$orbitalC = new KirishiacOrbital(6, 18, 'R', 'C', -7, $orbitalHitChart);
		$orbitalC->addOrbitalWeapon($beamC);
		$this->addLeftSystem(20, $beamC);
		$this->addLeftSystem(21, $orbitalC);

		$beamD = new AntigravityBeam(6, 6, 3, 240, 60, 'D');
		$orbitalD = new KirishiacOrbital(6, 18, 'L', 'D', -7, $orbitalHitChart);
		$orbitalD->addOrbitalWeapon($beamD);
		$this->addLeftSystem(22, $beamD);
		$this->addLeftSystem(23, $orbitalD);

        $this->addLeftSystem(24, new GraviticThruster(7, 25, 0, 7, 3));

		$beamE = new AntigravityBeam(6, 6, 3, 60, 240, 'E');
		$orbitalE = new KirishiacOrbital(6, 18, 'L', 'E', -7, $orbitalHitChart);
		$orbitalE->addOrbitalWeapon($beamE);
		$this->addRightSystem(25, $beamE);
		$this->addRightSystem(26, $orbitalE);

        $this->addRightSystem(27, new GraviticThruster(7, 25, 0, 7, 4));

		$beamF = new AntigravityBeam(6, 6, 3, 300, 120, 'F');
		$orbitalF = new KirishiacOrbital(6, 18, 'R', 'F', -7, $orbitalHitChart);
		$orbitalF->addOrbitalWeapon($beamF);
		$this->addRightSystem(28, $beamF);
		$this->addRightSystem(29, $orbitalF);




        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure( 8, 72));  
        $this->addAftSystem(31, new Structure( 8, 72));   
        $this->addLeftSystem(32, new Structure( 8, 90));  
        $this->addRightSystem(33, new Structure( 8, 90));  
        $this->addPrimarySystem(35, new Structure( 8, 72));
        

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
                    4 => "Thruster",
                    8 => "Hypergraviton Blaster",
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
                    6 => "Thruster",
                    8 => "Orbital",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    6 => "Thruster",
                    8 => "Orbital",
                    18 => "Structure",
                    20 => "Primary",
            ),
            
        );
    }
}
