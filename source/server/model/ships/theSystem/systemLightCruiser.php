<?php declare(strict_types=1);

class systemLightCruiser extends BaseShipNoAft{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 3500;
        $this->faction = "The System";
        $this->phpclass = "systemLightCruiser";
        $this->imagePath = "img/ships/systemLightCruiser.png";
        $this->shipClass = "Light Cruiser";
		$this->shipSizeClass = 3;
		$this->unofficial = true;

		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->gravitic = true;
		$this->advancedArmor = true;  

	    $this->isd = 'Ancient';

		$this->notes = "Resistant to criticals";		

		$this->critRollMod -= 2;
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;

        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 5;
        $this->pivotcost = 3;
        $this->iniativebonus = 15;

		$this->fighters = array("System Drone"=>6);

		/*The System use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'SystemShip');

		$this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
		$scanner = new Scanner(6, 22, 0, 11);
			$scanner->markAdvanced();
			$this->addPrimarySystem(2, $scanner);			
		$this->addPrimarySystem(3, new Engine(5, 12, 0, 14, 4));
		$this->addPrimarySystem(4, new Hangar(5, 8, 6));
		$this->addPrimarySystem(5, new ThirdspaceShieldGenerator(6, 15, 0, 30, 3, 8)); //$armor, $maxhealth, $power used, output, maxBoost, boostEfficiency
        $this->addPrimarySystem(6, new SelfRepair(6, 8, 6)); //armor, structure, output
		$this->addAftSystem(7, new GraviticThruster(5, 15, 0, 7, 2));
		$this->addAftSystem(8, new GraviticThruster(5, 15, 0, 7, 2));
		$this->addAftSystem(9, (new JumpEngine(6, 25, 6, 8))->markLegacy()); //HYPERSPACE_IMPROVEMENTS_PLAN.md 10 A2 - out of B5 jump-point mechanics (Stage H4)

		$this->addFrontSystem(10, new GraviticThruster(5, 12, 0, 3, 1));
		$this->addFrontSystem(11, new GraviticThruster(5, 12, 0, 3, 1));
		$this->addFrontSystem(12, new GraviticThruster(5, 12, 0, 3, 1));
        $this->addFrontSystem(13, new FusionBomb(5, 9, 5, 240, 120));
        $this->addFrontSystem(14, new SeekerTorp(5, 6, 5, 270, 90));
        $this->addFrontSystem(15, new PlasmaArray(5, 8, 4, 270, 90));
		$this->addFrontSystem(16, new ThirdspaceShield(0, 160, 80, 300, 60, 'F'));	
		
		$this->addLeftSystem(17, new GraviticThruster(5, 25, 0, 8, 3));
        $this->addLeftSystem(18, new NeutronBeam(5, 14, 8, 300, 60));
        $this->addLeftSystem(19, new PlasmaArray(5, 8, 4, 180, 360));
		$this->addLeftSystem(20, new ThirdspaceShield(0, 200, 100, 180, 300, 'L'));			

		$this->addRightSystem(21, new GraviticThruster(5, 25, 0, 8, 4));
        $this->addRightSystem(22, new NeutronBeam(5, 14, 8, 300, 60));
        $this->addRightSystem(23, new PlasmaArray(5, 8, 4, 0, 180));
 		$this->addRightSystem(24, new ThirdspaceShield(0, 200, 100, 60, 180, 'R'));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 6, 60));
        $this->addLeftSystem(26, new Structure( 6, 65));
        $this->addRightSystem(27, new Structure( 6, 65));
        $this->addPrimarySystem(29, new Structure( 6, 50));
    
            $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				9 => "2:Jump Engine",
        				11 => "2:Thruster",
        				13 => "Scanner",
        				15 => "Engine",
						16 => "Self Repair",
        				17 => "Hangar",
        				18 => "Shield Generator",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				7 => "Fusion Bomb",
        				9 => "Seeker Torpedo",
        				11 => "Plasma Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				5 => "Thruster",
        				8 => "Neutron Beam",
        				10 => "Plasma Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
        				8 => "Neutron Beam",
        				10 => "Plasma Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
