<?php declare(strict_types=1);
class systemDestroyer extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 900;
        $this->faction = "The System";
        $this->phpclass = "systemDestroyer";
        $this->imagePath = "img/ships/systemBallisticsShip.png";
        $this->shipClass = "Ballistics Destroyer";
		$this->shipSizeClass = 2;
		$this->unofficial = true;

		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->gravitic = true;
		$this->advancedArmor = true;  

	    $this->isd = 'Ancient';

		$this->notes = "Resistant to criticals";		

		$this->critRollMod -= 2;
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;

		/*The System use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'SystemShip');
         
		$this->addPrimarySystem(0, new Reactor(5, 14, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
		$scanner = new Scanner(6, 22, 0, 10);
			$scanner->markAdvanced();
			$this->addPrimarySystem(2, $scanner);			
		$this->addPrimarySystem(3, new Engine(5, 12, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(5, 2, 2));
		$this->addPrimarySystem(5, new ThirdspaceShieldGenerator(6, 12, 0, 20, 3, 6)); //$armor, $maxhealth, $power used, output, maxBoost, boostEfficiency
        $this->addPrimarySystem(6, new SelfRepair(6, 8, 4)); //armor, structure, output
		$this->addPrimarySystem(7, new GraviticThruster(5, 20, 0, 8, 3));
		$this->addPrimarySystem(8, new GraviticThruster(5, 20, 0, 8, 4));

		$this->addFrontSystem(9, new GraviticThruster(5, 10, 0, 5, 1));
		$this->addFrontSystem(10, new GraviticThruster(5, 10, 0, 5, 1));
        $this->addFrontSystem(11, new FusionBomb(5, 9, 5, 240, 120));
        $this->addFrontSystem(12, new HvySeekerTorp(5, 8, 6, 240, 60));
        $this->addFrontSystem(13, new HvySeekerTorp(5, 8, 6, 240, 60));
        $this->addFrontSystem(14, new HvySeekerTorp(5, 8, 6, 300, 120));
        $this->addFrontSystem(15, new HvySeekerTorp(5, 8, 6, 300, 120));
        $this->addFrontSystem(16, new PlasmaArray(5, 8, 4, 270, 90));
		$this->addFrontSystem(17, new ThirdspaceShield(0, 100, 50, 270, 90, 'F'));	

		$this->addAftSystem(18, new GraviticThruster(5, 18, 0, 5, 2));
		$this->addAftSystem(19, new GraviticThruster(5, 18, 0, 5, 2));


        $this->addAftSystem(20, new HvySeekerTorp(5, 8, 6, 90, 270));
        $this->addAftSystem(21, new HvySeekerTorp(5, 8, 6, 90, 270));
		$this->addAftSystem(22, new ThirdspaceShield(0, 100, 50, 90, 270, 'A'));		
		$this->addAftSystem(23, (new JumpEngine(6, 15, 6, 12))->markLegacy()); //HYPERSPACE_IMPROVEMENTS_PLAN.md 10 A2 - out of B5 jump-point mechanics (Stage H4)   
        $this->addAftSystem(24, new PlasmaArray(5, 8, 4, 90, 270));
    
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 6, 55));
        $this->addAftSystem(26, new Structure( 6, 50));
        $this->addPrimarySystem(28, new Structure( 6, 50));
        
        $this->hitChart = array(
                0=> array(
                    7 => "Structure",
					8 => "Self Repair",
                    10 => "Thruster",
                    12 => "Scanner",
                    15 => "Engine",
					16 => "Shield Generator",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    5 => "Thruster",
                    7 => "Fusion Bomb",
                    9 => "Plasma Array",
                    12 => "Heavy Seeker Torpedo",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    5 => "Thruster",
                    7 => "Jump Engine",
					9 => "Plasma Array",
					11 => "Heavy Seeker Torpedo",
                    18 => "Structure",
                    20 => "Primary",
			),
		); 
    }

}



?>
