<?php declare(strict_types=1);
class Tigarin extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

            $this->pointCost = 1500;
            $this->faction = "Minbari Federation";
            $this->phpclass = "Tigarin";
            $this->imagePath = "img/ships/tigara.png";
            $this->shipClass = "Tigarin Patrol Cruiser";
            $this->shipSizeClass = 3;
            $this->gravitic = true;
            $this->fighters = array("normal"=>6, "flyers"=>2);
            $this->forwardDefense = 15;
            $this->sideDefense = 17;
            $this->turncost = 1.0;
            $this->turndelaycost = 1.0;
            $this->accelcost = 4;
            $this->rollcost = 3;
            $this->pivotcost = 4;
            $this->iniativebonus = 5;
            $this->variantOf ="Tigara Attack Cruiser";
            $this->isd = 2059;

            // Ship system arguments: armor, health, power req, output
            $this->addPrimarySystem(0, new Reactor(6, 20, 0, 0));
            $this->addPrimarySystem(1, new CnC(6, 24, 0, 0));
            $this->addPrimarySystem(2, new Scanner(6, 28, 4, 11));
            $this->addPrimarySystem(3, new Engine(6, 20, 0, 10, 3));
            $this->addPrimarySystem(4, new Hangar(5, 8));
            $this->addPrimarySystem(5, new Jammer(5, 10, 5));

                    // weapons arguments: armor, health, power, start arc, end arc
            $this->addFrontSystem(6, new FusionCannon(3, 8, 1, 240, 0));
            $this->addFrontSystem(7, new FusionCannon(3, 8, 1, 300, 60));
            $this->addFrontSystem(8, new FusionCannon(3, 8, 1, 300, 60));
            $this->addFrontSystem(9, new NeutronLaser(4, 10, 6, 300, 60));
            $this->addFrontSystem(10, new GraviticThruster(4, 25, 0, 6, 1));
            $this->addFrontSystem(11, new NeutronLaser(4, 10, 6, 300, 60));
            $this->addFrontSystem(12, new FusionCannon(3, 8, 1, 300, 60));
            $this->addFrontSystem(13, new FusionCannon(3, 8, 1, 300, 60));
            $this->addFrontSystem(14, new FusionCannon(3, 8, 1, 0, 120));

            $this->addAftSystem(15, new FusionCannon(3, 8, 1, 180, 300));
            $this->addAftSystem(16, new NeutronLaser(4, 10, 6, 120, 240));
            $this->addAftSystem(17, new GraviticThruster(4, 38, 0, 10, 2));
            $this->addAftSystem(18, new NeutronLaser(4, 10, 6, 120, 240));
            $this->addAftSystem(19, new FusionCannon(3, 8, 1, 60, 180));

            $this->addLeftSystem(20, new NeutronLaser(4, 10, 6, 240, 0));
            $this->addLeftSystem(21, new FusionCannon(3, 8, 1, 240, 0));
            $this->addLeftSystem(22, new FusionCannon(3, 8, 1, 240, 0));
            $this->addLeftSystem(23, new FusionCannon(3, 8, 1, 180, 300));
            $this->addLeftSystem(24, new GraviticThruster(4, 16, 0, 5, 3));

            $this->addRightSystem(25, new NeutronLaser(4, 10, 6, 0, 120));
            $this->addRightSystem(26, new FusionCannon(3, 8, 1, 0, 120));
            $this->addRightSystem(27, new FusionCannon(3, 8, 1, 0, 120));
            $this->addRightSystem(28, new FusionCannon(3, 8, 1, 60, 180));
            $this->addRightSystem(29, new GraviticThruster(4, 16, 0, 5, 4));

            //0:primary, 1:front, 2:rear, 3:left, 4:right;
            $this->addFrontSystem(30, new Structure( 6, 50));
            $this->addAftSystem(31, new Structure( 5, 50));
            $this->addLeftSystem(32, new Structure( 5, 72));
            $this->addRightSystem(33, new Structure( 5, 72));
            $this->addPrimarySystem(35, new Structure( 6, 62));
			
			$this->hitChart = array(
            0=> array(
                    9 => "Structure",
					11 => "Engine",
					13 => "Jammer",
                    15 => "Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
					5 => "Neutron Laser",
					9 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Fusion Cannon",
                    10 => "Neutron Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
                    8 => "Fusion Cannon",
                    10 => "Neutron Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    3 => "Thruster",
                    8 => "Fusion Cannon",
                    10 => "Neutron Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
