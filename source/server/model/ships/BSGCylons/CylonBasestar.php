
<?php
class CylonBasestar extends SixSidedShip{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 1500;
		$this->faction = "BSG Cylons";
		$this->phpclass = "CylonBasestar";
		$this->shipClass = "Cylon Basestar";
		$this->fighters = array("medium"=>36, "heavy"=>12, "superheavy"=>6);
		$this->isd = 1980;
		$this->locations = array(41, 42, 2, 32, 31, 1);		

		$this->unofficial = true;

		$this->shipSizeClass = 3; //Enormous is not implemented
		$this->iniativebonus = 0; 
		
        $this->turncost = 1.25;
        $this->turndelaycost = 1.25;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 2;	
        $this->gravitic = true;        	

		$this->forwardDefense = 18;
		$this->sideDefense = 18;

		$this->imagePath = "img/ships/BSG/CylonBasestar.png";
		$this->canvasSize = 200;

		$this->addPrimarySystem(0, new Reactor(6, 35, 0, 0));
		$this->addPrimarySystem(1, new Hangar(6, 54));
		$this->addPrimarySystem(2, new CnC(6, 30, 0, 0));
		$this->addPrimarySystem(3, new Scanner(6, 24, 5, 8));
        $this->addPrimarySystem(4, new Engine(6, 25, 0, 16, 3));			
		$hyperdrive = new JumpEngine(6, 25, 3, 16);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(5, $hyperdrive);
		$this->addPrimarySystem(6, new SelfRepair(3, 3, 2)); //armor, structure, output
		$this->addPrimarySystem(7, new SelfRepair(3, 3, 2)); //armor, structure, output
		$this->addPrimarySystem(8, new LtGuidedMissile(4, 3, 2, 0, 360));
	    $this->addPrimarySystem(9, new LtGuidedMissile(4, 3, 2, 0, 360));
		$this->addPrimarySystem(10, new MedGuidedMissile(4, 5, 4, 0, 360));

		$this->addFrontSystem(11, new LtGuidedMissile(4, 3, 2, 300, 60));
		$this->addFrontSystem(12, new LtGuidedMissile(4, 3, 2, 300, 60));
		$this->addFrontSystem(13, new MedGuidedMissile(4, 5, 4, 300, 60));
		$this->addFrontSystem(14, new HvyGuidedMissile(4, 7, 6, 300, 60));
        $this->addFrontSystem(15, new Thruster(5, 15, 0, 5, 1));

		$this->addAftSystem(16, new LtGuidedMissile(4, 3, 2, 120, 240));
		$this->addAftSystem(17, new LtGuidedMissile(4, 3, 2, 120, 240));
		$this->addAftSystem(18, new MedGuidedMissile(4, 5, 4, 120, 240));
		$this->addAftSystem(19, new HvyGuidedMissile(4, 7, 6, 120, 240));
        $this->addAftSystem(20, new Thruster(5, 15, 0, 5, 2));
       
		$this->addLeftFrontSystem(21, new LtGuidedMissile(4, 3, 2, 240, 0));
		$this->addLeftFrontSystem(22, new LtGuidedMissile(4, 3, 2, 240, 0));
		$this->addLeftFrontSystem(23, new MedGuidedMissile(4, 5, 4, 240, 0));
	    $this->addLeftFrontSystem(24, new Thruster(5, 15, 0, 5, 3));
				
		$this->addLeftAftSystem(25, new LtGuidedMissile(4, 3, 2, 180, 300));
		$this->addLeftAftSystem(26, new LtGuidedMissile(4, 3, 2, 180, 300));
		$this->addLeftAftSystem(27, new MedGuidedMissile(4, 5, 4, 180, 300));
		$this->addLeftAftSystem(28, new Thruster(5, 15, 0, 5, 3));
		
		$this->addRightFrontSystem(29, new LtGuidedMissile(4, 3, 2, 0, 120));
		$this->addRightFrontSystem(30, new LtGuidedMissile(4, 3, 2, 0, 120));
		$this->addRightFrontSystem(31, new MedGuidedMissile(4, 5, 4, 0, 120));
	    $this->addRightFrontSystem(32, new Thruster(5, 15, 0, 5, 4));
				
		$this->addRightAftSystem(33, new LtGuidedMissile(4, 3, 2, 60, 180));
		$this->addRightAftSystem(34, new LtGuidedMissile(4, 3, 2, 60, 180));
		$this->addRightAftSystem(35, new MedGuidedMissile(4, 5, 4, 60, 180));
	    $this->addRightAftSystem(36, new Thruster(5, 15, 0, 5, 4));		
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(37, new Structure( 5, 60));
        $this->addAftSystem(38, new Structure( 5, 60));
        $this->addLeftFrontSystem(39, new Structure( 5, 60));
        $this->addLeftAftSystem(40, new Structure( 5, 60));
        $this->addRightFrontSystem(41, new Structure( 5, 60));
        $this->addRightAftSystem(42, new Structure( 5, 60));        
        $this->addPrimarySystem(44, new Structure( 6, 80));
	    
	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    6 => "Structure",
					7 => "Light Guided Missile",
					8 => "Medium Guided Missile",
					9 => "Self Repair",
                    11 => "Hyperdrive",
                    13 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    4 => "Thruster",
                    6 => "Light Guided Missile",
					8 => "Medium Guided Missile",
					10 => "Heavy Guided Missile",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "Thruster",
                    6 => "Light Guided Missile",
					8 => "Medium Guided Missile",
					10 => "Heavy Guided Missile",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    5 => "Thruster",
                    7 => "Light Guided Missile",
					9 => "Medium Guided Missile",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    5 => "Thruster",
                    7 => "Light Guided Missile",
					9 => "Medium Guided Missile",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    5 => "Thruster",
                    7 => "Light Guided Missile",
					9 => "Medium Guided Missile",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    5 => "Thruster",
                    7 => "Light Guided Missile",
					9 => "Medium Guided Missile",
                    18 => "Structure",
                    20 => "Primary",
            	),
           	);
       		
		}
	}
		
?>		
