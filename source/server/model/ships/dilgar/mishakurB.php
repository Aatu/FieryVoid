<?php declare(strict_types=1);

class MishakurB extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 1000;
        $this->faction = "Dilgar Imperium";
        $this->phpclass = "MishakurB";
        $this->imagePath = "img/ships/mishakur.png";
        $this->shipClass = "Mishakur-B Supercarrier";
        $this->shipSizeClass = 3;
        $this->variantOf = "Mishakur Dreadnought";        
        $this->limited = 10;
        $this->isd = 2232;
                
        $this->fighters = array("heavy"=>72); //12 in main hangar, 12 in aft, 24 in each side hangar

        $this->forwardDefense = 16;
        $this->sideDefense = 17;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 4;

        $this->occurence = "rare";
        
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 4));
        //$this->addPrimarySystem(new CnC(6, 25, 0, 2));
        $this->addPrimarySystem(1, new FlagBridge(6, 25, 0, 2, 'Pentacan Formation', 9,  false, true, false, false));		        
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 9));
        $this->addPrimarySystem(3, new Engine(5, 13, 0, 7, 3));
        $this->addPrimarySystem(4, new Hangar(4, 14));
        $this->addPrimarySystem(5, new JumpEngine(4, 16, 4, 36));

        $this->addFrontSystem(6, new MediumLaser(2, 6, 5, 300, 60));
        $this->addFrontSystem(7, new MediumLaser(2, 6, 5, 300, 60));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(10, new ScatterPulsar(1, 4, 2, 240, 120));
        $this->addFrontSystem(11, new ScatterPulsar(1, 4, 2, 240, 120));
        $this->addFrontSystem(12, new HeavyBolter(3, 10, 6, 300, 360));
        $this->addFrontSystem(13, new HeavyBolter(3, 10, 6, 0, 60));

        $this->addAftSystem(14, new ScatterPulsar(1, 4, 2, 120, 360));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(19, new Engine(3, 11, 0, 5, 3));
        $this->addAftSystem(20, new Hangar(3, 12, 6, 3));
        $this->addAftSystem(21, new ScatterPulsar(1, 4, 2, 0, 240));

        $this->addLeftSystem(22, new ScatterPulsar(1, 4, 2, 180, 60));
        $this->addLeftSystem(23, new ScatterPulsar(1, 4, 2, 180, 60));
        $this->addLeftSystem(24, new HeavyBolter(3, 10, 6, 300, 360));
        $this->addLeftSystem(25, new Hangar(3, 24, 12, 5));
        $this->addLeftSystem(26, new Thruster(3, 15, 0, 5, 3));

        $this->addRightSystem(27, new ScatterPulsar(1, 4, 2, 300, 180));
        $this->addRightSystem(28, new ScatterPulsar(1, 4, 2, 300, 180));
        $this->addRightSystem(29, new HeavyBolter(3, 10, 6, 0, 60));
        $this->addRightSystem(30, new Hangar(3, 24, 12, 1));
        $this->addRightSystem(31, new Thruster(3, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(32, new Structure( 5, 54));
        $this->addAftSystem(33, new Structure( 5, 54));
        $this->addLeftSystem(34, new Structure( 5, 60));
        $this->addRightSystem(35, new Structure( 5, 60));
        $this->addPrimarySystem(37, new Structure( 6, 64));
        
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
                    6 => "Heavy Bolter",
                    8 => "Scatter Pulsar",
                    10 => "Medium Laser",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
                    8 => "Hangar",
                    10 => "Scatter Pulsar",
                    12 => "Engine",
                    18 => "Structure",
                    20 => "Primary",
                ),
                3=> array(
                    4 => "Thruster",
                    6 => "Heavy Bolter",
                    8 => "Hangar",
                    10 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
                4=> array(
                    4 => "Thruster",
                    6 => "Heavy Bolter",
                    8 => "Hangar",
                    10 => "Scatter Pulsar",
                    18 => "Structure",
                    20 => "Primary",
                ),
          );
    }
}

?>
