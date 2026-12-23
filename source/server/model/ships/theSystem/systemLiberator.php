<?php declare(strict_types=1);
class systemLiberator extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 4700;
		$this->faction = "The System";
		$this->phpclass = "systemLiberator";
		$this->imagePath = "img/ships/systemLiberator.png";
		$this->shipClass = "Liberator";
		$this->shipSizeClass = 3;
//		$this->fighters = array("normal"=>12);
		$this->unofficial = true;
	    
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->gravitic = true;
		$this->advancedArmor = true;  

	    $this->isd = 'Ancient';

		$this->notes = "Resistant to criticals";		

		$this->critRollMod -= 2;
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';

		$this->forwardDefense = 17;
		$this->sideDefense = 17;

        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
		$this->iniativebonus = 4 *5;

		$this->fighters = array("System Drone"=>12);

		/*The System use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'SystemShip');

		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
		$scanner = new Scanner(6, 22, 0, 13);
			$scanner->markAdvanced();
			$this->addPrimarySystem(2, $scanner);			
		$this->addPrimarySystem(3, new Engine(5, 12, 0, 14, 4));
		$this->addPrimarySystem(4, new Hangar(5, 16, 6));
		$this->addPrimarySystem(5, new ThirdspaceShieldGenerator(6, 20, 0, 40, 3, 8)); //$armor, $maxhealth, $power used, output, maxBoost, boostEfficiency
        $this->addPrimarySystem(6, new FusionBomb(5, 9, 5, 0, 360));
        $this->addPrimarySystem(7, new SelfRepair(6, 8, 4)); //armor, structure, output
        $this->addPrimarySystem(8, new SelfRepair(6, 8, 4)); //armor, structure, output

		$this->addFrontSystem(9, new GraviticThruster(5, 12, 0, 3, 1));
		$this->addFrontSystem(10, new GraviticThruster(5, 15, 0, 5, 1));
		$this->addFrontSystem(11, new GraviticThruster(5, 12, 0, 3, 1));
        $this->addFrontSystem(12, new NeutronBlaster(5, 15, 8, 300, 60));
        $this->addFrontSystem(13, new SeekerTorp(5, 6, 5, 270, 90));
        $this->addFrontSystem(14, new PlasmaDriver(5, 6, 6, 300, 60));
		$this->addFrontSystem(15, new ThirdspaceShield(0, 200, 100, 330, 30, 'F'));	

		$this->addAftSystem(16, new GraviticThruster(5, 15, 0, 4, 2));
		$this->addAftSystem(17, new GraviticThruster(5, 20, 0, 6, 2));
		$this->addAftSystem(18, new GraviticThruster(5, 15, 0, 4, 2));
        $this->addAftSystem(19, new PlasmaDriver(5, 6, 6, 120, 240));
        $this->addAftSystem(20, new SeekerTorp(5, 6, 5, 90, 270));
		$this->addAftSystem(21, new ThirdspaceShield(0, 160, 80, 150, 210, 'A'));		
		$this->addAftSystem(22, (new JumpEngine(6, 25, 6, 8))->markLegacy()); //HYPERSPACE_IMPROVEMENTS_PLAN.md 10 A2 - out of B5 jump-point mechanics (Stage H4)
		
		$this->addLeftSystem(23, new GraviticThruster(5, 15, 0, 4, 3));
		$this->addLeftSystem(24, new GraviticThruster(5, 15, 0, 4, 3));
        $this->addLeftSystem(25, new NeutronBlaster(5, 15, 8, 300, 60));
        $this->addLeftSystem(26, new PlasmaDriver(5, 6, 6, 240, 360));
		$this->addLeftSystem(27, new ThirdspaceShield(0, 300, 150, 210, 330, 'L'));			

		$this->addRightSystem(28, new GraviticThruster(5, 15, 0, 4, 4));
		$this->addRightSystem(29, new GraviticThruster(5, 15, 0, 4, 4));
        $this->addRightSystem(30, new NeutronBlaster(5, 15, 8, 300, 60));
        $this->addRightSystem(31, new PlasmaDriver(5, 6, 6, 0, 120));
 		$this->addRightSystem(32, new ThirdspaceShield(0, 300, 150, 30, 150, 'R'));
       
        $this->addFrontSystem(33, new Structure( 6, 65));
        $this->addAftSystem(34, new Structure( 6, 55));
        $this->addLeftSystem(35, new Structure( 6, 65));
        $this->addRightSystem(36, new Structure( 6, 65));
        $this->addPrimarySystem(38, new Structure( 7, 55));
		
		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        9 => "Shield Generator",
						10 => "Fusion Bomb",
						12 => "Self Repair",
                        14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
                        8 => "Neutron Blaster",
						10 => "Plasma Driver",
						12 => "Seeker Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
						8 => "Jump Engine",
                        10 => "Plasma Driver",
						12 => "Seeker Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        5 => "Thruster",
                        8 => "Neutron Blaster",
						10 => "Plasma Driver",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
                        8 => "Neutron Blaster",
						10 => "Plasma Driver",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
