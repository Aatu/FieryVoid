<?php declare(strict_types=1);
class ProtectorateTroligan extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 855;
        $this->faction = "Minbari Protectorate";
        $this->phpclass = "ProtectorateTroligan";
        $this->imagePath = "img/ships/troligan.png";
        $this->shipClass = "Troligan Armored Cruiser";
        $this->shipSizeClass = 3;
        $this->gravitic = true;
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 5;
        $this->isd = 2166;
        $this->fighters = array("flyers"=>2);

        // Ship system arguments: armor, health, power req, output
        $this->addPrimarySystem(0, new Reactor(7, 23, 0, 0));
        $this->addPrimarySystem(1, new CnC(8, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 23, 4, 10));
        $this->addPrimarySystem(3, new Engine(7, 16, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(7, 2, 1));
        
        // weapons arguments: armor, health, power, start arc, end arc
        $this->addFrontSystem(5, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(6, new GravityNet(5, 8, 5, 300, 60));
        $this->addFrontSystem(7, new GraviticThruster(6, 20, 0, 5, 1));
        $this->addFrontSystem(8, new GravityNet(5, 8, 5, 300, 60));
        $this->addFrontSystem(9, new FusionCannon(3, 8, 1, 300, 60));
        
		$this->addAftSystem(10, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(11, new GravityNet(6, 8, 5, 120, 240));
        $this->addAftSystem(12, new GraviticThruster(6, 30, 0, 9, 2));
        $this->addAftSystem(13, new GravityNet(6, 8, 5, 120, 240));
        $this->addAftSystem(14, new FusionCannon(3, 8, 1, 120, 240));         

        $this->addLeftSystem(15, new GravityNet(5, 8, 5, 240, 0));
        $this->addLeftSystem(16, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(17, new FusionCannon(3, 8, 1, 180, 300));
        $this->addLeftSystem(18, new GraviticThruster(6, 14, 0, 4, 3));
        
        $this->addRightSystem(19, new GravityNet(5, 8, 5, 0, 120));
        $this->addRightSystem(20, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(21, new FusionCannon(3, 8, 1, 60, 180));
        $this->addRightSystem(22, new GraviticThruster(6, 14, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 7, 44));
        $this->addAftSystem(24, new Structure( 7, 44));
        $this->addLeftSystem(25, new Structure( 7, 60));
        $this->addRightSystem(26, new Structure( 7, 60));
        $this->addPrimarySystem(28, new Structure( 8, 50));
		
		$this->hitChart = array(
            0=> array(
                    12 => "Structure",
					14 => "Engine",
                    16 => "Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    6 => "Gravity Net",
                    8 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Gravity Net",
                    10 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					6 => "Gravity Net",
                    9 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
					6 => "Gravity Net",
                    9 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
		
    }
}
?>
