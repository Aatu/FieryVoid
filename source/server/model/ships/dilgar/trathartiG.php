<?php declare(strict_types=1);

class TrathartiG extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 900;
        $this->faction = "Dilgar Imperium";
        $this->phpclass = "TrathartiG";
        $this->imagePath = "img/ships/tratharti.png";
        $this->shipClass = "Tratharti-G Heavy Gunship";
        $this->shipSizeClass = 3;
                $this->isd = 2231;
        
        $this->occurence = "rare";
        $this->variantOf = "Tratharti Gunship";

        $this->forwardDefense = 13;
        $this->sideDefense = 15;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 2;

        $this->addPrimarySystem(0, new Reactor(4, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 15, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 9));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(3, 2, 2));

        $this->addFrontSystem(5, new ScatterPulsar(1, 4, 2, 240, 60));
        $this->addFrontSystem(6, new ScatterPulsar(1, 4, 2, 300, 120));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new HeavyBolter(3, 10, 6, 300, 60));
        $this->addFrontSystem(10, new HeavyBolter(3, 10, 6, 300, 60));

        $this->addAftSystem(11, new ScatterPulsar(1, 4, 2, 120, 300));
        $this->addAftSystem(12, new HeavyBolter(3, 10, 6, 120, 240));
        $this->addAftSystem(13, new Thruster(2, 4, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(2, 4, 0, 2, 2));
        $this->addAftSystem(17, new Engine(3, 9, 0, 4, 2));
        $this->addAftSystem(18, new HeavyBolter(3, 10, 6, 120, 240));
        $this->addAftSystem(19, new ScatterPulsar(1, 4, 2, 60, 240));

        $this->addLeftSystem(20, new HeavyBolter(2, 10, 6, 240, 00));
        $this->addLeftSystem(21, new HeavyBolter(3, 10, 6, 240, 00));
        $this->addLeftSystem(22, new Thruster(3, 11, 0, 4, 3));

        $this->addRightSystem(23, new HeavyBolter(2, 10, 6, 0, 120));
        $this->addRightSystem(24, new HeavyBolter(3, 10, 6, 0, 120));
        $this->addRightSystem(25, new Thruster(3, 11, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 5, 40));
        $this->addAftSystem(27, new Structure( 5, 40));
        $this->addLeftSystem(28, new Structure( 5, 48));
        $this->addRightSystem(29, new Structure( 5, 48));
        $this->addPrimarySystem(31, new Structure( 5, 52));
        
        $this->hitChart = array(
                0=> array(
                    13 => "Structure",
                    15 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    4 => "Thruster",
                    6 => "Scatter Pulsar",
                    9 => "Heavy Bolter",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
                    8 => "Heavy Bolter",
                    10 => "Scatter Pulsar",
                    11 => "Engine",
                    18 => "Structure",
                    20 => "Primary",
                ),
                3=> array(
                    6 => "Thruster",
                    10 => "Heavy Bolter",
                    18 => "Structure",
                    20 => "Primary",
                ),
                4=> array(
                    6 => "Thruster",
                    10 => "Heavy Bolter",
                    18 => "Structure",
                    20 => "Primary",
                ),
         );
    }
}
?>
