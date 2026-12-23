<?php declare(strict_types=1);
class CylonPillager extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 800;
        $this->faction = "BSG Cylons";
        $this->phpclass = "CylonPillager";
        $this->imagePath = "img/ships/BSG/CylonPillager4.png";
        $this->shipClass = "Pillager Long-range Destroyer";
		$this->canvasSize = 165; 
        
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;
         
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 5, 8));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(4, 8));
        $this->addPrimarySystem(5, new Thruster(4, 12, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 12, 0, 5, 4));
       	$this->addPrimarySystem(7, new LtGuidedMissile(4, 3, 2, 0, 360));
        
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(10, new MedGuidedMissile(3, 5, 4, 300, 60));
		$this->addFrontSystem(11, new MedGuidedMissile(3, 5, 4, 300, 60));
		$this->addFrontSystem(12, new MedGuidedMissileS(3, 5, 4, 300, 60));
		$this->addFrontSystem(13, new HvyGuidedMissile(3, 7, 6, 300, 60));
        
		$this->addAftSystem(14, new LtGuidedMissile(3, 3, 2, 120, 240));
		$this->addAftSystem(15, new LtGuidedMissile(3, 3, 2, 120, 240));
        $this->addAftSystem(16, new Thruster(3, 14, 0, 6, 2));
        $this->addAftSystem(17, new Thruster(3, 14, 0, 6, 2));
		$hyperdrive = new JumpEngine(3, 15, 4, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addAftSystem(18, $hyperdrive);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 4, 42));
        $this->addAftSystem(20, new Structure( 4, 40));
        $this->addPrimarySystem(22, new Structure( 5, 32));
    
        $this->hitChart = array(
                0=> array(
                    7 => "Structure",
					8 => "Light Guided Missile",
                    10 => "Thruster",
                    13 => "Scanner",
                    16 => "Engine",
                    18 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    4 => "Thruster",
                    7 => "Heavy Guided Missile",
                    9 => "Special Medium Guided Missile",
                    10 => "Medium Guided Missile",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
					8 => "Light Guided Missile",
                    10 => "Hyperdrive",
                    18 => "Structure",
                    20 => "Primary",
			),
		);     
        
    }

}



?>