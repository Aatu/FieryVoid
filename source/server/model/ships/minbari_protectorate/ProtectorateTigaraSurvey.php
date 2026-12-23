<?php declare(strict_types=1);
class ProtectorateTigaraSurvey extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 1000;
        $this->faction = "Minbari Protectorate";
        $this->phpclass = "ProtectorateTigaraSurvey";
        $this->imagePath = "img/ships/tigara.png";
        $this->shipClass = "Tigara Jump Cruiser";
            $this->variantOf ="Tigara Attack Cruiser";
			$this->occurence = "rare";
			$this->unofficial = true;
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
        $this->isd = 1990;

        // Ship system arguments: armor, health, power req, output
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 25, 4, 10));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(5, 8));
        $this->addPrimarySystem(5, new JumpEngine(6, 20, 5, 16));

        // weapons arguments: armor, health, power, start arc, end arc
        $this->addFrontSystem(6, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(7, new AntimatterConverter(4, 7, 5, 300, 60));
        $this->addFrontSystem(8, new MolecularDisruptor(4, 8, 6, 300, 60));
        $this->addFrontSystem(9, new GraviticThruster(4, 25, 0, 6, 1));
        $this->addFrontSystem(10, new MolecularDisruptor(4, 8, 6, 300, 60));
        $this->addFrontSystem(11, new AntimatterConverter(4, 7, 5, 300, 60));
        $this->addFrontSystem(12, new FusionCannon(3, 8, 1, 300, 60));

        $this->addAftSystem(13, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(14, new MolecularDisruptor(4, 8, 6, 120, 240));
        $this->addAftSystem(15, new GraviticThruster(4, 38, 0, 10, 2));
        $this->addAftSystem(16, new MolecularDisruptor(4, 8, 6, 120, 240));
        $this->addAftSystem(17, new FusionCannon(3, 8, 1, 120, 240));

        $this->addLeftSystem(18, new MolecularDisruptor(4, 8, 6, 240, 0));
        $this->addLeftSystem(19, new FusionCannon(3, 8, 1, 180, 300));
        $this->addLeftSystem(20, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(21, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(22, new GraviticThruster(4, 16, 0, 5, 3));

        $this->addRightSystem(23, new MolecularDisruptor(4, 8, 6, 0, 120));
        $this->addRightSystem(24, new FusionCannon(3, 8, 1, 60, 180));
        $this->addRightSystem(25, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(26, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(27, new GraviticThruster(4, 16, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure( 5, 48));
        $this->addAftSystem(29, new Structure( 5, 48));
        $this->addLeftSystem(30, new Structure( 5, 70));
        $this->addRightSystem(31, new Structure( 5, 70));
        $this->addPrimarySystem(33, new Structure( 6, 60));
		
		$this->hitChart = array(
            0=> array(
                    8 => "Structure",
					11 => "Jump Engine",
					13 => "Engine",
                    15 => "Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
					5 => "Antimatter Converter",
					7 => "Molecular Disruptor",
					9 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Fusion Cannon",
                    10 => "Molecular Disruptor",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
                    8 => "Fusion Cannon",
                    10 => "Molecular Disruptor",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    3 => "Thruster",
                    8 => "Fusion Cannon",
                    10 => "Molecular Disruptor",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
