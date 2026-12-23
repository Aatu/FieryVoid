<?php declare(strict_types=1);
class LegionTroligan extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 830;
        $this->faction = "Raiders";
        $this->phpclass = "LegionTroligan";
        $this->imagePath = "img/ships/troligan.png";
        $this->shipClass = "Legion Captured Troligan";
        $this->shipSizeClass = 3;
        $this->gravitic = true;
        $this->limited = 10;
		$this->occurence = "unique";

		$this->notes = "Used only by the Imperial Star Legion";
		$this->notes .= "<br>This is a unique vessel as only one exists.";

        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 5;
        $this->isd = 2201;

        // Ship system arguments: armor, health, power req, output
        $this->addPrimarySystem(0, new Reactor(7, 23, 0, 0));
        $this->addPrimarySystem(1, new CnC(8, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 23, 4, 10));
        $this->addPrimarySystem(3, new Engine(7, 16, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(7, 2, 1));

        // weapons arguments: armor, health, power, start arc, end arc
        $this->addFrontSystem(5, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(6, new MediumPulse(5, 6, 3, 300, 60));
        $this->addFrontSystem(7, new GraviticThruster(6, 16, 0, 5, 1));
        $this->addFrontSystem(8, new MediumPulse(5, 6, 3, 300, 60));
        $this->addFrontSystem(9, new FusionCannon(3, 8, 1, 300, 60));
        
        $this->addAftSystem(10, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(11, new MediumPulse(6, 6, 3, 120, 240));
        $this->addAftSystem(12, new GraviticThruster(6, 30, 0, 9, 2));
        $this->addAftSystem(13, new MediumPulse(6, 6, 3, 120, 240));
        $this->addAftSystem(14, new FusionCannon(3, 8, 1, 120, 240));

        $this->addLeftSystem(15, new MediumPulse(5, 6, 3, 240, 0));
        $this->addLeftSystem(16, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(17, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(18, new GraviticThruster(6, 14, 0, 4, 3));

        $this->addRightSystem(19, new MediumPulse(5, 6, 3, 0, 120));
        $this->addRightSystem(20, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(21, new FusionCannon(3, 8, 1, 0, 120));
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
                    6 => "Medium Pulse Cannon",
                    8 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Medium Pulse Cannon",
                    10 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					6 => "Medium Pulse Cannon",
                    9 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
					6 => "Medium Pulse Cannon",
                    9 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
		
    }
}
?>
