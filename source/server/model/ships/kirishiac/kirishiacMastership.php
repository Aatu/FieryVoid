<?php declare(strict_types=1);
class kirishiacMastership extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 2400;
	$this->faction = "Kirishiac Lords";
        $this->phpclass = "kirishiacMastership";
        $this->imagePath = "img/ships/kirishiacMastership.png";
        $this->shipClass = "Mastership";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>54);
        //$this->limited = 33;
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
		$this->iniativebonus = 2*5;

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


		$orbitalB = new KirishiacOrbital(6, 18, 'L', 'B', -7, $orbitalHitChart);
		$beamB = new AntigravityBeam(6, 6, 3, 270, 90, 'B');
		$orbitalB->addOrbitalWeapon($beamB);
		$this->addFrontSystem(6, $orbitalB);
		$this->addFrontSystem(7, $beamB);

		$orbitalA = new KirishiacOrbital(6, 18, 'C', 'A', -7, $orbitalHitChart);
		$augmenterA = new GraviticAugmenter(7, 0, 0, 270, 90, 'A');
		$orbitalA->addOrbitalWeapon($augmenterA);
		$this->addFrontSystem(8, $orbitalA);
		$this->addFrontSystem(9, $augmenterA);        

		$orbitalC = new KirishiacOrbital(6, 18, 'R', 'C', -7, $orbitalHitChart);
		$beamC = new AntigravityBeam(6, 6, 3, 270, 90, 'C');
		$orbitalC->addOrbitalWeapon($beamC);
		$this->addFrontSystem(10, $orbitalC);
		$this->addFrontSystem(11, $beamC);

		$this->addFrontSystem(12, new Hangar(5, 18, 12));
        $this->addFrontSystem(13, new GraviticThruster(7, 15, 0, 4, 1));
        $this->addFrontSystem(14, new GraviticThruster(7, 15, 0, 4, 1));
		

        $this->addAftSystem(15, new GraviticThruster(7, 15, 0, 4, 2));
        $this->addAftSystem(16, new GraviticThruster(7, 15, 0, 4, 2));
        $this->addAftSystem(17, new GraviticThruster(7, 15, 0, 4, 2));



		$orbitalK = new KirishiacOrbital(6, 18, 'R', 'K', -7, $orbitalHitChart);
		$beamK = new AntigravityBeam(6, 6, 3, 90, 270, 'K');
		$orbitalK->addOrbitalWeapon($beamK);
		$this->addAftSystem(18, $orbitalK);
		$this->addAftSystem(19, $beamK);

		$orbitalJ = new KirishiacOrbital(6, 18, 'C', 'J', -7, $orbitalHitChart);
		$augmenterJ = new GraviticAugmenter(7, 0, 0, 90, 270, 'J');
		$orbitalJ->addOrbitalWeapon($augmenterJ);
		$this->addAftSystem(20, $orbitalJ);
		$this->addAftSystem(21, $augmenterJ);

		$orbitalL = new KirishiacOrbital(6, 18, 'L', 'L', -7, $orbitalHitChart);
		$beamL = new AntigravityBeam(6, 6, 3, 90, 270, 'L');
		$orbitalL->addOrbitalWeapon($beamL);
		$this->addAftSystem(22, $orbitalL);
		$this->addAftSystem(23, $beamL);



		$orbitalD = new KirishiacOrbital(6, 18, 'L', 'D', -7, $orbitalHitChart);
		$augmenterD = new GraviticAugmenter(7, 0, 0, 180, 360, 'D');
		$orbitalD->addOrbitalWeapon($augmenterD);
		$this->addLeftSystem(24, $orbitalD);
		$this->addLeftSystem(25, $augmenterD);

		$orbitalE = new KirishiacOrbital(6, 18, 'L', 'E', -7, $orbitalHitChart);
		$beamE = new AntigravityBeam(6, 6, 3, 240, 60, 'E');
		$orbitalE->addOrbitalWeapon($beamE);
		$this->addLeftSystem(26, $orbitalE);
		$this->addLeftSystem(27, $beamE);

		$orbitalF = new KirishiacOrbital(6, 18, 'R', 'F', -7, $orbitalHitChart);
		$beamF = new AntigravityBeam(6, 6, 3, 120, 300, 'F');
		$orbitalF->addOrbitalWeapon($beamF);
		$this->addLeftSystem(28, $orbitalF);
		$this->addLeftSystem(29, $beamF);

		$this->addLeftSystem(30, new Hangar(5, 18, 12, 5));
        $this->addLeftSystem(31, new GraviticThruster(7, 25, 0, 7, 3));


		$orbitalG = new KirishiacOrbital(6, 18, 'R', 'G', -7, $orbitalHitChart);
		$augmenterG = new GraviticAugmenter(7, 0, 0, 0, 180, 'G');
		$orbitalG->addOrbitalWeapon($augmenterG);
		$this->addRightSystem(32, $orbitalG);
		$this->addRightSystem(33, $augmenterG);

		$orbitalH = new KirishiacOrbital(6, 18, 'R', 'H', -7, $orbitalHitChart);
		$beamH = new AntigravityBeam(6, 6, 3, 300, 120, 'H');
		$orbitalH->addOrbitalWeapon($beamH);
		$this->addRightSystem(34, $orbitalH);
		$this->addRightSystem(35, $beamH);

		$orbitalI = new KirishiacOrbital(6, 18, 'L', 'I', -7, $orbitalHitChart);
		$beamI = new AntigravityBeam(6, 6, 3, 60, 240, 'I');
		$orbitalI->addOrbitalWeapon($beamI);
		$this->addRightSystem(36, $orbitalI);
		$this->addRightSystem(37, $beamI);

		$this->addRightSystem(38, new Hangar(5, 18, 12, 1));
        $this->addRightSystem(39, new GraviticThruster(7, 25, 0, 7, 4));        


        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(40, new Structure( 8, 72));  
        $this->addAftSystem(41, new Structure( 8, 72));   
        $this->addLeftSystem(42, new Structure( 8, 80));  
        $this->addRightSystem(43, new Structure( 8, 80));  
        $this->addPrimarySystem(45, new Structure( 8, 72));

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
                    9 => "Orbital",
                    11 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    7 => "Thruster",
                    11 => "Orbital",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
                    9 => "Orbital",
                    11 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
                    9 => "Orbital",
                    11 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }

}
