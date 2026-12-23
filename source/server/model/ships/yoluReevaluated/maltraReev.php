<?php declare(strict_types=1);
class MaltraReev extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
        $this->pointCost = 1000;
        $this->faction = "Yolu Confederation (reevaluated)";
        $this->phpclass = "MaltraReev";
        $this->imagePath = "img/ships/maltra.png";
        $this->shipClass = "Maltra Scout";
        $this->gravitic = true;

        $this->isd = 2050;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 4;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
         
        $this->addPrimarySystem(0, new Reactor(6, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 20, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(6, 32, 6, 14));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 8, 5));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        
        $this->addFrontSystem(5, new GraviticThruster(5, 15, 0, 4, 1));
        $this->addFrontSystem(6, new FusionCannon(3, 8, 1, 240, 60));
        $this->addFrontSystem(7, new FusionCannon(3, 8, 1, 240, 60));
        $this->addFrontSystem(8, new FusionCannon(3, 8, 1, 300, 120));
        $this->addFrontSystem(9, new FusionCannon(3, 8, 1, 300, 120));
        $this->addFrontSystem(10, new JumpEngine(6, 20, 6, 18));

        $this->addAftSystem(11, new GraviticThruster(6, 24, 0, 8, 2));
        $this->addAftSystem(12, new FusionCannon(3, 8, 1, 120, 300));
        $this->addAftSystem(13, new FusionCannon(3, 8, 1, 60, 240)); 
        
        $this->addLeftSystem(14, new GraviticThruster(5, 14, 0, 4, 3)); 
        $this->addLeftSystem(15, new FusionCannon(3, 8, 1, 180, 360));
        $this->addLeftSystem(16, new FusionCannon(3, 8, 1, 180, 360));

        $this->addRightSystem(17, new GraviticThruster(5, 14, 0, 4, 4));
        $this->addRightSystem(18, new FusionCannon(3, 8, 1, 0, 180));
        $this->addRightSystem(19, new FusionCannon(3, 8, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 6, 48));
        $this->addAftSystem(21, new Structure( 5, 48));
        $this->addPrimarySystem(23, new Structure( 6, 56 ));
        $this->addLeftSystem(24, new Structure( 5, 60));
        $this->addRightSystem(25, new Structure( 5, 60 ));
        
        $this->hitChart = array(
        		0=> array(
        				12 => "Structure",
        				14 => "ELINT Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				9 => "Fusion Cannon",
        				11 => "Jump Engine",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				6 => "Thruster",
        				8 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				8 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }

}



?>
