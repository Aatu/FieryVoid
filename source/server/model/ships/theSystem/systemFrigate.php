<?php declare(strict_types=1);
class systemFrigate extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 900;
		$this->faction = "The System";
        $this->phpclass = "systemFrigate";
        $this->imagePath = "img/ships/systemPursuitShip2.png";
        $this->shipClass = "Pursuit Ship";
        $this->agile = true;

		$this->unofficial = true;
	    
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->gravitic = true;
		$this->advancedArmor = true;  

	    $this->isd = 'Ancient';

		$this->notes = "Resistant to criticals";		

		$this->critRollMod -= 2;
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';
        
        $this->forwardDefense = 11;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 75; 

		/*The System use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'SystemShip');

		$this->addPrimarySystem(0, new Reactor(5, 12, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 10, 0, 0));
		$scanner = new Scanner(6, 16, 0, 10);
			$scanner->markAdvanced();
			$this->addPrimarySystem(2, $scanner);			
		$this->addPrimarySystem(3, new Engine(5, 12, 0, 12, 4));
		$this->addPrimarySystem(4, new Hangar(5, 1, 1));
		$this->addPrimarySystem(5, new ThirdspaceShieldGenerator(6, 12, 0, 20, 3, 6)); //$armor, $maxhealth, $power used, output, maxBoost, boostEfficiency
        $this->addPrimarySystem(6, new SelfRepair(6, 6, 3)); //armor, structure, output
		$this->addPrimarySystem(7, new GraviticThruster(5, 15, 0, 8, 3));
		$this->addPrimarySystem(8, new GraviticThruster(5, 15, 0, 8, 4));

		$this->addFrontSystem(9, new GraviticThruster(5, 10, 0, 5, 1));
		$this->addFrontSystem(10, new GraviticThruster(5, 10, 0, 5, 1));
        $this->addFrontSystem(11, new PlasmaArray(5, 8, 4, 270, 90));
        $this->addFrontSystem(12, new NeutronCannon(6, 16, 9, 330, 30));
        $this->addFrontSystem(13, new PlasmaArray(5, 8, 4, 270, 90));
 		$this->addFrontSystem(14, new ThirdspaceShield(0, 100, 50, 270, 90, 'F'));	

		$this->addAftSystem(15, new GraviticThruster(5, 15, 0, 6, 2));
		$this->addAftSystem(16, new GraviticThruster(5, 15, 0, 6, 2));
        $this->addAftSystem(17, new PlasmaArray(5, 8, 4, 180, 360));
        $this->addAftSystem(18, new PlasmaArray(5, 8, 4, 0, 180));
		$this->addAftSystem(19, new ThirdspaceShield(0, 80, 40, 90, 270, 'A'));		
		$this->addAftSystem(20, (new JumpEngine(6, 10, 6, 15))->markLegacy()); //HYPERSPACE_IMPROVEMENTS_PLAN.md 10 A2 - out of B5 jump-point mechanics (Stage H4)
       
        $this->addPrimarySystem(22, new Structure( 6, 60));

		$this->hitChart = array(
                0=> array(
                        7 => "Thruster",
						9 => "Self Repair",
                        11 => "Scanner",
                        15 => "Engine",
						16 => "Shield Generator",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        9 => "Neutron Cannon",
                        12 => "Plasma Array",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Plasma Array",
						11 => "Jump Engine",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
	    
		
    }

}



?>
