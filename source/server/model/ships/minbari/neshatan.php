<?php declare(strict_types=1);
class Neshatan extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 2300;
		$this->faction = "Minbari Federation";
        $this->phpclass = "Neshatan";
        $this->imagePath = "img/ships/neshatan.png";
        $this->shipClass = "Neshatan Gunship";
        $this->shipSizeClass = 3;
        $this->gravitic = true;
        $this->limited = 33;
        $this->forwardDefense = 16;
        $this->sideDefense = 19;
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 5;
        $this->rollcost = 5;
        $this->pivotcost = 5;
        $this->iniativebonus = 5;
        $this->isd = 2251;
        $this->fighters = array("flyers"=>2);

        // Ship system arguments: armor, health, power req, output
        $this->addPrimarySystem(0, new Reactor(6, 35, 0, -6));
        $this->addPrimarySystem(1, new CnC(6, 26, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 28, 4, 12));
        $this->addPrimarySystem(3, new Engine(6, 28, 0, 12, 4));
        $this->addPrimarySystem(4, new JumpEngine(5, 30, 4, 10));
        $this->addPrimarySystem(5, new Hangar(5, 2, 2));
        $this->addPrimarySystem(6, new Jammer(4, 10, 5));

        // weapons arguments: armor, health, power, start arc, end arc
        $this->addFrontSystem(7, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(8, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(9, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(10, new GraviticThruster(5, 20, 0, 5, 1));
        $this->addFrontSystem(11, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(12, new NeutronLaser(4, 10, 6, 300, 60));

        $this->addAftSystem(13, new FusionCannon(3, 8, 1, 180, 300));
        $this->addAftSystem(14, new NeutronLaser(4, 10, 6, 180, 300));
        $this->addAftSystem(15, new NeutronLaser(4, 10, 6, 180, 300));
        $this->addAftSystem(16, new GraviticThruster(4, 48, 0, 12, 2));
        $this->addAftSystem(17, new NeutronLaser(4, 10, 6, 60, 180));
        $this->addAftSystem(18, new NeutronLaser(4, 10, 6, 60, 180));
        $this->addAftSystem(19, new FusionCannon(3, 8, 1, 60, 180));

        $this->addLeftSystem(20, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(21, new NeutronLaser(4, 10, 6, 240, 0));
        $this->addLeftSystem(22, new GraviticThruster(4, 16, 0, 5, 3));

        $this->addRightSystem(23, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(24, new NeutronLaser(4, 10, 6, 0, 120));
        $this->addRightSystem(25, new GraviticThruster(4, 16, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 5, 60));
        $this->addAftSystem(27, new Structure( 4, 60));
        $this->addLeftSystem(28, new Structure( 5, 80));
        $this->addRightSystem(29, new Structure( 5, 80));
        $this->addPrimarySystem(31, new Structure( 6, 66));
		
		$this->hitChart = array(
            0=> array(
                    7 => "Structure",
					9 => "Engine",
                    12 => "Jump Engine",
					14 => "Jammer",
                    16 => "Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    9 => "Neutron Laser",
                    10 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",                    
					10 => "Neutron Laser",
                    12 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					7 => "Neutron Laser",
                    8 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
					7 => "Neutron Laser",
                    8 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
