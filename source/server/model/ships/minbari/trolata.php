<?php declare(strict_types=1);
class Trolata extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 1100;
        $this->faction = "Minbari Federation";
        $this->phpclass = "Trolata";
        $this->imagePath = "img/ships/troligan.png";
        $this->shipClass = "Trolata Armored Cruiser";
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
        $this->isd = 2201;
        $this->occurence = "uncommon";
        $this->variantOf = "Troligan Armored Cruiser";
        $this->fighters = array("flyers"=>2);

        // Ship system arguments: armor, health, power req, output
        $this->addPrimarySystem(0, new Reactor(7, 23, 0, 0));
        $this->addPrimarySystem(1, new CnC(8, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 23, 4, 10));
        $this->addPrimarySystem(3, new Engine(7, 16, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(7, 2, 1));
        $this->addPrimarySystem(5, new Jammer(8, 10, 5));

        // weapons arguments: armor, health, power, start arc, end arc
        $this->addFrontSystem(6, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(7, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(8, new GraviticThruster(6, 20, 0, 5, 1));
        $this->addFrontSystem(9, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(10, new FusionCannon(3, 8, 1, 300, 60));

        
		$this->addAftSystem(11, new FusionCannon(3, 8, 1, 180, 300));
        $this->addAftSystem(12, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(13, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(14, new GraviticThruster(6, 30, 0, 9, 2));
        $this->addAftSystem(15, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(16, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(17, new FusionCannon(3, 8, 1, 60, 180));

        $this->addLeftSystem(18, new AntimatterConverter(5, 7, 5, 240, 0));
        $this->addLeftSystem(19, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(20, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(21, new GraviticThruster(6, 14, 0, 4, 3));

        $this->addRightSystem(22, new AntimatterConverter(5, 7, 5, 0, 120));
        $this->addRightSystem(23, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(24, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(25, new GraviticThruster(6, 14, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 7, 44));
        $this->addAftSystem(27, new Structure( 7, 44));
        $this->addLeftSystem(28, new Structure( 7, 60));
        $this->addRightSystem(29, new Structure( 7, 60));
        $this->addPrimarySystem(31, new Structure( 8, 50));
		
		$this->hitChart = array(
            0=> array(
                    10 => "Structure",
					12 => "Engine",
					14 => "Jammer",
                    16 => "Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    6 => "Neutron Laser",
                    8 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    12 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					6 => "Antimatter Converter",
                    9 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
					6 => "Antimatter Converter",
                    9 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
		
    }
}
?>
