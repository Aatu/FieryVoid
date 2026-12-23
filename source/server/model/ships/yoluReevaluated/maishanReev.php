<?php declare(strict_types=1);
class MaishanReev extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
		$this->pointCost = 710;
		$this->faction = "Yolu Confederation (reevaluated)";
        $this->phpclass = "MaishanReev";
        $this->imagePath = "img/ships/maitau.png";
        $this->shipClass = "Maishan Strike Frigate";
        $this->gravitic = true;
        $this->canvasSize = 100;
        $this->occurence = "uncommon";
		$this->variantOf = "Maitau Pursuit Frigate";  

        $this->isd = 2251;
		        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
        
        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 2));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 20, 4, 10));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(4, 1, 1));
        $this->addPrimarySystem(5, new FusionCannon(3, 8, 1, 180, 360));
        $this->addPrimarySystem(6, new FusionCannon(3, 8, 1, 0, 180));
        $this->addPrimarySystem(7, new GraviticThruster(5, 15, 0, 4, 3));
        $this->addPrimarySystem(8, new GraviticThruster(5, 15, 0, 4, 4));

        $this->addFrontSystem(9, new GraviticThruster(5, 14, 0, 6, 1));
        $this->addFrontSystem(10, new HeavyFusionCannon(4, 10, 4, 240, 360));
        $this->addFrontSystem(11, new FusionCannon(3, 8, 1, 240, 60));
        $this->addFrontSystem(12, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(13, new FusionCannon(3, 8, 1, 300, 120));
        $this->addFrontSystem(14, new HeavyFusionCannon(4, 10, 4, 0, 120));

        $this->addAftSystem(15, new FusionCannon(3, 8, 1, 120, 300));
        $this->addAftSystem(16, new GraviticThruster(6, 24, 0, 10, 2));
        $this->addAftSystem(17, new FusionCannon(3, 8, 1, 60, 240));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(19, new Structure(5, 64));
        
        $this->hitChart = array(
        		0=> array(
        				10 => "Thruster",
        				12 => "Fusion Cannon",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				7 => "Heavy Fusion Cannon",
        				10 => "Fusion Cannon",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Fusion Cannon",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
