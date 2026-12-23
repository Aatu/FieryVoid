<?php declare(strict_types=1);
class ProtectorateLeshath extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 1500;
        $this->faction = "Minbari Protectorate";
        $this->phpclass = "ProtectorateLeshath";
        $this->imagePath = "img/ships/leshath.png";
        $this->shipClass = "Leshath Heavy Scout";
        $this->shipSizeClass = 3;
        $this->gravitic = true;
        $this->limited = 10;
		$this->occurence = "unique";

        $this->fighters = array("normal"=>6, "flyers"=>2);

        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 5;
        $this->isd = 1995;

        // Ship system arguments: armor, health, power req, output
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 24, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(6, 35, 8, 15));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 10, 3));
        $this->addPrimarySystem(4, new JumpEngine(6, 25, 5, 16));
        $this->addPrimarySystem(5, new Hangar(5, 8, 3));
        $this->addPrimarySystem(6, new Jammer(5, 10, 5));

        // weapons arguments: armor, health, power, start arc, end arc
        $this->addFrontSystem(7, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(8, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(9, new GraviticThruster(4, 25, 0, 6, 1));
        $this->addFrontSystem(10, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(11, new FusionCannon(3, 8, 1, 300, 60));

        $this->addAftSystem(12, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(13, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(14, new GraviticThruster(4, 38, 0, 10, 2));
        $this->addAftSystem(15, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(16, new FusionCannon(3, 8, 1, 120, 240));

        $this->addLeftSystem(17, new ElectroPulseGun(2, 6, 3, 240, 0));
        $this->addLeftSystem(18, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(19, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(20, new GraviticThruster(4, 16, 0, 5, 3));
        $this->addLeftSystem(21, new FusionCannon(3, 8, 1, 180, 300));

        $this->addRightSystem(22, new ElectroPulseGun(2, 6, 3, 0, 120));
        $this->addRightSystem(23, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(24, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(25, new GraviticThruster(4, 16, 0, 5, 4));
        $this->addRightSystem(26, new FusionCannon(3, 8, 1, 60, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 5, 48));
        $this->addAftSystem(28, new Structure( 5, 48));
        $this->addLeftSystem(29, new Structure( 5, 70));
        $this->addRightSystem(30, new Structure( 5, 70));
        $this->addPrimarySystem(32, new Structure( 6, 60));
		
		$this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "Engine",
                    12 => "Jump Engine",
					14 => "Jammer",
                    16 => "ELINT Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    8 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    9 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
                    8 => "Fusion Cannon",
                    10 => "Electro-Pulse Gun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
                    8 => "Fusion Cannon",
                    10 => "Electro-Pulse Gun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
