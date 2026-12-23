<?php declare(strict_types=1);
class NashanaReev extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
		$this->pointCost = 1150;
		$this->faction = "Yolu Confederation (reevaluated)";
        $this->phpclass = "NashanaReev";
        $this->imagePath = "img/ships/nashana.png";
        $this->shipClass = "Nashana Light Cruiser";

        $this->isd = 2244;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 5;
        $this->fighters=array("normal"=>6);
        
        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 4));
        $this->addPrimarySystem(1, new CnC(7, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 24, 4, 12));
        $this->addPrimarySystem(3, new Engine(7, 23, 0, 12, 5));
		$this->addPrimarySystem(4, new Hangar(5, 8));
		$this->addPrimarySystem(5, new JumpEngine(5, 15, 4, 20));

        $this->addFrontSystem(6, new GraviticThruster(4, 12, 0, 3, 1));
        $this->addFrontSystem(7, new GraviticThruster(4, 12, 0, 3, 1));
        $this->addFrontSystem(8, new FusionAgitator(4, 10, 4, 300, 60));
        $this->addFrontSystem(9, new DestabilizerBeam(4, 10, 8, 300, 60));
        $this->addFrontSystem(10, new FusionAgitator(5, 10, 4, 300, 60));

        $this->addAftSystem(11, new FusionCannon(3, 8, 1, 120, 300));
        $this->addAftSystem(12, new GraviticThruster(6, 28, 0, 12, 2));
        $this->addAftSystem(13, new FusionCannon(3, 8, 1, 60, 240));

        $this->addLeftSystem(14, new GraviticThruster(5, 18, 0, 6, 3));
        $this->addLeftSystem(15, new FusionCannon(3, 8, 1, 240, 60));
        $this->addLeftSystem(16, new FusionCannon(3, 8, 1, 240, 60));
        $this->addLeftSystem(17, new HeavyFusionCannon(4, 10, 4, 240, 0));
        $this->addLeftSystem(18, new FusionCannon(3, 8, 1, 120, 300));

        $this->addRightSystem(19, new GraviticThruster(5, 18, 0, 6, 4));
        $this->addRightSystem(20, new FusionCannon(3, 8, 1, 300, 120));
        $this->addRightSystem(21, new FusionCannon(3, 8, 1, 300, 120));
        $this->addRightSystem(22, new HeavyFusionCannon(4, 10, 4, 0, 120));
        $this->addRightSystem(23, new FusionCannon(3, 8, 1, 60, 240));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 6, 49));
        $this->addAftSystem(25, new Structure( 6, 52));
        $this->addPrimarySystem(27, new Structure( 7, 60 ));
        $this->addLeftSystem(28, new Structure( 6, 65));
        $this->addRightSystem(29, new Structure( 6, 65 ));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				10 => "Jump Engine",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "Destabilizer Beam",
        				10 => "Fusion Agitator",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				8 => "Thruster",
        				10 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				6 => "Heavy Fusion Cannon",
        				10 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				6 => "Heavy Fusion Cannon",
        				10 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
