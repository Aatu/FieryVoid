<?php declare(strict_types=1);

class GarasochD extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 725;
        $this->faction = "Dilgar Imperium";
        $this->phpclass = "GarasochD";
        $this->imagePath = "img/ships/garasoch.png";
        $this->shipClass = "Garasoch-D Command Carrier";
        $this->shipSizeClass = 3;
        $this->limited = 33;
        $this->occurence = "rare";
        $this->variantOf = "Garasoch Heavy Carrier";
        $this->isd = 2232;
        
        $this->fighters = array("normal"=>24);
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;

        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        //$this->addPrimarySystem(new CnC(5, 25, 0, 2));
        $this->addPrimarySystem(1, new FlagBridge(5, 25, 0, 2, 'Pentacan Formation', 9,  false, true, false, false));		                
        $this->addPrimarySystem(2, new Scanner(5, 14, 3, 8));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 6, 4));
        $this->addPrimarySystem(4, new Hangar(4, 28, 12));
        $this->addPrimarySystem(5, new JumpEngine(5, 16, 4, 36));

        $this->addFrontSystem(6, new HeavyBolter(4, 10, 6, 300, 60));
        $this->addFrontSystem(7, new HeavyBolter(4, 10, 6, 300, 60));
        $this->addFrontSystem(8, new ScatterPulsar(1, 4, 2, 270, 90));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 3, 1));

        $this->addAftSystem(11, new Engine(3, 7, 0, 4, 4));
        $this->addAftSystem(12, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(16, new ScatterPulsar(1, 4, 2, 120, 240));
        $this->addAftSystem(17, new MediumBolter(3, 8, 4, 120, 240));
        $this->addAftSystem(18, new MediumBolter(3, 8, 4, 120, 240));
        $this->addAftSystem(19, new ScatterPulsar(1, 4, 2, 120, 240));

        $this->addLeftSystem(20, new HeavyBolter(4, 10, 6, 240, 360));
        $this->addLeftSystem(21, new ScatterPulsar(1, 4, 2, 180, 360));
        $this->addLeftSystem(22, new Thruster(3, 13, 0, 5, 3));

        $this->addRightSystem(23, new HeavyBolter(4, 10, 6, 0, 120));
        $this->addRightSystem(24, new ScatterPulsar(1, 4, 2, 0, 180));
        $this->addRightSystem(25, new Thruster(3, 13, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 5, 39));
        $this->addAftSystem(27, new Structure( 5, 39));
        $this->addLeftSystem(28, new Structure( 5, 45));
        $this->addRightSystem(29, new Structure( 5, 45));
        $this->addPrimarySystem(31, new Structure( 5, 48));
        
        $this->hitChart = array(
                0=> array(
                    9 => "Structure",
                    11 => "Jump Engine",
                    13 => "Scanner",
                    14 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    4 => "Thruster",
                    7 => "Heavy Bolter",
                    8 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
                    8 => "Scatter Pulsar",
                    10 => "Medium Bolter",
                    11 => "Engine",
                    18 => "Structure",
                    20 => "Primary",
                ),
                3=> array(
                    5 => "Thruster",
                    7 => "Heavy Bolter",                    
                    8 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
                4=> array(
                    5 => "Thruster",
                    7 => "Heavy Bolter",                    
                    8 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
        );
    }

}

?>
