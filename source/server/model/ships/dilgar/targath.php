<?php declare(strict_types=1);

class Targath extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 580;
        $this->faction = "Dilgar Imperium";
        $this->phpclass = "Targath";
        $this->imagePath = "img/ships/targath.png";
        $this->shipClass = "Targath Strike Cruiser";
        $this->shipSizeClass = 3;
                $this->isd = 2226;
        
        $this->fighters = array("normal"=>24);
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 4;

        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 21, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 4, 9));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(4, 26, 12));

        $this->addFrontSystem(5, new HeavyBolter(3, 10, 6, 300, 60));
        $this->addFrontSystem(6, new ScatterPulsar(1, 4, 2, 300, 60));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new ScatterPulsar(1, 4, 2, 300, 60));
        $this->addFrontSystem(10, new HeavyBolter(3, 10, 6, 300, 60));

        $this->addAftSystem(11, new EnergyPulsar(2, 6, 3, 120, 240));
        $this->addAftSystem(12, new Thruster(2, 4, 0, 1, 2));
        $this->addAftSystem(13, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(2, 4, 0, 1, 2));
        $this->addAftSystem(16, new Engine(4, 7, 0, 4, 3));
        $this->addAftSystem(17, new EnergyPulsar(2, 6, 3, 120, 240));

        $this->addLeftSystem(18, new ScatterPulsar(1, 4, 2, 180, 300));
        $this->addLeftSystem(19, new QuadPulsar(3, 10, 4, 240, 360));
        $this->addLeftSystem(20, new Thruster(3, 13, 0, 5, 3));

        $this->addRightSystem(21, new ScatterPulsar(1, 4, 2, 60, 180));
        $this->addRightSystem(22, new QuadPulsar(3, 10, 4, 0, 120));
        $this->addRightSystem(23, new Thruster(3, 13, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 4, 33));
        $this->addAftSystem(25, new Structure( 4, 33));
        $this->addLeftSystem(26, new Structure( 4, 39));
        $this->addRightSystem(27, new Structure( 4, 39));
        $this->addPrimarySystem(29, new Structure( 5, 40));
        
        $this->hitChart = array(
                0=> array(
                    10 => "Structure",
                    12 => "Scanner",
                    14 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    4 => "Thruster",
                    6 => "Heavy Bolter",
                    8 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
                    8 => "Energy Pulsar",
                    9 => "Engine",
                    18 => "Structure",
                    20 => "Primary",
                ),
                3=> array(
                    5 => "Thruster",
                    7 => "Quad Pulsar",
                    9 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
                4=> array(
                    5 => "Thruster",
                    7 => "Quad Pulsar",
                    9 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
         );
    }

}

?>
