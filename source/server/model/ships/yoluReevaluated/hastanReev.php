<?php declare(strict_types=1);
class HastanReev extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
        $this->pointCost = 800;
        $this->faction = "Yolu Confederation (reevaluated)";
        $this->phpclass = "HastanReev";
        $this->imagePath = "img/ships/hastan.png";
        $this->shipClass = "Hastan Escort Frigate";
        $this->gravitic = true;

        $this->isd = 2243;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 22, 4, 12));
        $this->addPrimarySystem(3, new Engine(6, 24, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2, 2));
        $this->addPrimarySystem(5, new GraviticThruster(5, 15, 0, 6, 3));
        $this->addPrimarySystem(6, new GraviticThruster(5, 15, 0, 6, 4));

        $this->addFrontSystem(7, new GraviticThruster(5, 20, 0, 9, 1));
        $this->addFrontSystem(8, new FusionCannon(3, 8, 1, 180, 60));
        $this->addFrontSystem(9, new HeavyFusionCannon(4, 10, 4, 240, 360));
        $this->addFrontSystem(10, new FusionCannon(3, 8, 1, 240, 60));
        $this->addFrontSystem(11, new FusionCannon(3, 8, 1, 300, 120));
        $this->addFrontSystem(12, new HeavyFusionCannon(4, 10, 4, 0, 120));
        $this->addFrontSystem(13, new FusionCannon(3, 8, 1, 300, 180));

        $this->addAftSystem(14, new GraviticThruster(5, 35, 0, 12, 2));
        $this->addAftSystem(15, new FusionCannon(3, 8, 1, 180, 360));
        $this->addAftSystem(16, new FusionCannon(3, 8, 1, 120, 300));
        $this->addAftSystem(17, new FusionCannon(3, 8, 1, 60, 240));
        $this->addAftSystem(18, new FusionCannon(3, 8, 1, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 6, 64));
        $this->addAftSystem(20, new Structure( 6, 70));
        $this->addPrimarySystem(22, new Structure( 6, 60 ));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "Thruster",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				8 => "Fusion Cannon",
        				10 => "Heavy Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				10 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }

}



?>
