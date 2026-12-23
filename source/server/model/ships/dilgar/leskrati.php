<?php declare(strict_types=1);

class Leskrati extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 515;
        $this->faction = "Dilgar Imperium";
        $this->phpclass = "Leskrati";
        $this->imagePath = "img/ships/leskrati.png";
        $this->shipClass = "Leskrati Jumpcruiser";
        $this->shipSizeClass = 3;
        $this->isd = 2221;
                
        $this->limited = 33;

        $this->forwardDefense = 15;
        $this->sideDefense = 15;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        //$this->addPrimarySystem(new CnC(5, 21, 0, 1));
        $this->addPrimarySystem(1, new FlagBridge(5, 21, 0, 1, 'Pentacan Formation', 9,  false, true, false, false));		                
        $this->addPrimarySystem(2, new Scanner(5, 14, 3, 8));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(3, 2, 2));
        $this->addPrimarySystem(5, new JumpEngine(5, 16, 4, 36));

        $this->addFrontSystem(6, new MediumLaser(2, 6, 5, 300, 60));
        $this->addFrontSystem(7, new MediumLaser(2, 6, 5, 300, 60));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(10, new ScatterPulsar(1, 4, 2, 240, 120));
        $this->addFrontSystem(11, new EnergyPulsar(2, 6, 3, 300, 60));
        $this->addFrontSystem(12, new ScatterPulsar(1, 4, 2, 240, 120));

        $this->addAftSystem(13, new ScatterPulsar(1, 4, 2, 180, 300));
        $this->addAftSystem(14, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(18, new Engine(3, 9, 0, 4, 3));
        $this->addAftSystem(19, new ScatterPulsar(1, 4, 2, 60, 180));

        $this->addLeftSystem(20, new ScatterPulsar(1, 4, 2, 240, 0));
        $this->addLeftSystem(21, new ScatterPulsar(1, 4, 2, 240, 0));
        $this->addLeftSystem(22, new EnergyPulsar(2, 6, 3, 210, 330));
        $this->addLeftSystem(23, new Thruster(3, 15, 0, 5, 3));

        $this->addRightSystem(24, new ScatterPulsar(1, 4, 2, 0, 120));
        $this->addRightSystem(25, new ScatterPulsar(1, 4, 2, 0, 120));
        $this->addRightSystem(26, new EnergyPulsar(2, 6, 3, 30, 150));
        $this->addRightSystem(27, new Thruster(3, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure( 4, 46));
        $this->addAftSystem(29, new Structure( 4, 45));
        $this->addLeftSystem(30, new Structure( 4, 51));
        $this->addRightSystem(31, new Structure( 4, 51));
        $this->addPrimarySystem(33, new Structure( 5, 52));
        
        $this->hitChart = array(
                0=> array(
                    10 => "Structure",
                    12 => "Jump Engine",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    4 => "Thruster",
                    6 => "Scatter Pulsar",
                    8 => "Medium Laser",
                    9 => "Energy Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
                    8 => "Scatter Pulsar",
                    10 => "Engine",
                    18 => "Structure",
                    20 => "Primary",
                ),
                3=> array(
                    4 => "Thruster",
                    6 => "Energy Pulsar",
                    9 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
                4=> array(
                    4 => "Thruster",
                    6 => "Energy Pulsar",
                    9 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
         );
    }

}

?>
