<?php declare(strict_types=1);
class kirishiacKingship extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 5700;
	$this->faction = "Kirishiac Lords";
        $this->phpclass = "kirishiacKingship";
        $this->imagePath = "img/ships/kirishiacKingship.png";
        $this->shipClass = "Kingship Dreadnought";
        $this->shipSizeClass = 3;
        $this->limited = 33;
	    $this->isd = "Ancient";
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
	    $this->notes = 'Atmospheric capable.';
        $this->canvasSize = 300;        

        $this->gravitic = true;
		$this->advancedArmor = true;   
		$this->hardAdvancedArmor = true;
		
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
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


        $this->addPrimarySystem(0, new Reactor(7, 35, 0, -30));
        $this->addPrimarySystem(1, new CnC(8, 24, 0, 0));
		$scanner = new Scanner(7, 24, 0, 14);
		$scanner->markAdvanced();
		$this->addPrimarySystem(2, $scanner);			
        $this->addPrimarySystem(3, new Engine(7, 25, 0, 12, 4));
        $this->addPrimarySystem(4, (new JumpEngine(8, 25, 6, 8))->markAncient());
        $this->addPrimarySystem(5, new SelfRepair(7, 12, 6)); //armor, structure, output

		$this->addFrontSystem(6, new HypergravitonBlaster(7, 30, 15, 240, 360));
		$this->addFrontSystem(7, new HypergravitonBlaster(7, 30, 15, 300, 60));
        $this->addFrontSystem(8, new GraviticThruster(7, 15, 0, 4, 1));
        $this->addFrontSystem(9, new GraviticThruster(7, 15, 0, 4, 1));

		$beamC = new AntigravityBeam(6, 6, 3, 90, 270, 'C');
		$orbitalC = new KirishiacOrbital(6, 18, 'C', 'C', -7, $orbitalHitChart);
		$orbitalC->addOrbitalWeapon($beamC);
		$this->addAftSystem(10, $beamC);
		$this->addAftSystem(11, $orbitalC);        

		$this->addAftSystem(12, new HypergravitonBlaster(7, 30, 15, 120, 240));
		$this->addAftSystem(13, new HypergravitonBlaster(7, 30, 15, 60, 180));
        $this->addAftSystem(14, new GraviticThruster(7, 15, 0, 4, 2));
        $this->addAftSystem(15, new GraviticThruster(7, 15, 0, 4, 2));
        $this->addAftSystem(16, new GraviticThruster(7, 15, 0, 4, 2));

		$orbitalA = new KirishiacOrbital(6, 18, 'L', 'A', -7, $orbitalHitChart);
		$beamA = new AntigravityBeam(6, 6, 3, 150, 330, 'A');
		$orbitalA->addOrbitalWeapon($beamA);
		$this->addLeftSystem(17, $orbitalA);
		$this->addLeftSystem(18, $beamA);

		$this->addLeftSystem(19, new HypergravitonBlaster(7, 30, 15, 180, 300));
        $this->addLeftSystem(20, new GraviticThruster(7, 25, 0, 7, 3));

		$orbitalB = new KirishiacOrbital(6, 18, 'R', 'B', -7, $orbitalHitChart);
		$beamB = new AntigravityBeam(6, 6, 3, 330, 150, 'B');
		$orbitalB->addOrbitalWeapon($beamB);
		$this->addRightSystem(21, $orbitalB);
		$this->addRightSystem(22, $beamB);

		$this->addRightSystem(23, new HypergravitonBlaster(7, 30, 15, 0, 120));
        $this->addRightSystem(24, new GraviticThruster(7, 25, 0, 7, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 8, 78));  
        $this->addAftSystem(26, new Structure( 8, 78));   
        $this->addLeftSystem(27, new Structure( 8, 100));  
        $this->addRightSystem(28, new Structure( 8, 100));  
        $this->addPrimarySystem(30, new Structure( 8, 84));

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
                    10 => "Hypergraviton Blaster",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    5 => "Thruster",
                    7 => "Orbital",
					13 => "Hypergraviton Blaster",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
                    7 => "Orbital",
					11 => "Hypergraviton Blaster",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    5 => "Thruster",
                    7 => "Orbital",
					11 => "Hypergraviton Blaster",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }

}
