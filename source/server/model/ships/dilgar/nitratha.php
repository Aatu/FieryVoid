<?php declare(strict_types=1);

class Nitratha extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 475;
        $this->faction = "Dilgar Imperium";
        $this->phpclass = "Nitratha";
        $this->imagePath = "img/ships/nitratha.png";
        $this->shipClass = "Ni'Tratha Jumpcruiser";
        $this->shipSizeClass = 3;
        $this->isd = 2214;

        $this->forwardDefense = 15;
        $this->sideDefense = 15;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        //$this->addPrimarySystem(new CnC(4, 21, 0, 1));
        $this->addPrimarySystem(1, new FlagBridge(4, 21, 0, 1, 'Pentacan Formation', 9,  false, true, false, false));		                
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 7));
        $this->addPrimarySystem(3, new Engine(4, 9, 0, 5, 3));
        $this->addPrimarySystem(4, new Hangar(3, 2, 2));
        $this->addPrimarySystem(5, new JumpEngine(4, 21, 4, 36));

        $this->addFrontSystem(6, new HeavyPlasma(2, 8, 5, 300, 60));
        $this->addFrontSystem(7, new HeavyPlasma(2, 8, 5, 300, 60));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(10, new LightBolter(1, 6, 2, 240, 120));
        $this->addFrontSystem(11, new LightBolter(1, 6, 2, 240, 120));

        $this->addAftSystem(12, new LightBolter(1, 6, 2, 180, 300));
        $this->addAftSystem(13, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(17, new Engine(3, 7, 0, 3, 3));
        $this->addAftSystem(18, new LightBolter(1, 6, 2, 60, 180));

        $this->addLeftSystem(19, new Thruster(3, 13, 0, 4, 3));
        $this->addLeftSystem(20, new LightBolter(1, 6, 2, 240, 360));
        $this->addLeftSystem(21, new LightBolter(1, 6, 2, 240, 360));
        $this->addLeftSystem(22, new MediumPlasma(2, 5, 3, 210, 330));

        $this->addRightSystem(23, new Thruster(3, 13, 0, 4, 4));
        $this->addRightSystem(24, new LightBolter(1, 6, 2, 0, 120));
        $this->addRightSystem(25, new LightBolter(1, 6, 2, 0, 120));
        $this->addRightSystem(26, new MediumPlasma(2, 5, 3, 30, 150));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 4, 36));
        $this->addAftSystem(28, new Structure( 4, 42));
        $this->addLeftSystem(29, new Structure( 4, 45));
        $this->addRightSystem(30, new Structure( 4, 45));
        $this->addPrimarySystem(32, new Structure( 4, 52));
        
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
                    6 => "Heavy Plasma Cannon",
                    8 => "Light Bolter",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
                    8 => "Light Bolter",
                    10 => "Engine",
                    18 => "Structure",
                    20 => "Primary",
                ),
                3=> array(
                    4 => "Thruster",
                    6 => "Medium Plasma Cannon",
                    9 => "Light Bolter",
                    18 => "Structure",
                    20 => "Primary",
                ),
                4=> array(
                    4 => "Thruster",
                    6 => "Medium Plasma Cannon",
                    9 => "Light Bolter",
                    18 => "Structure",
                    20 => "Primary",
                ),
         );
    }
}
?>
