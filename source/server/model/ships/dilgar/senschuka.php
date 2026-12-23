<?php declare(strict_types=1);
class Senschuka extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    $this->pointCost = 325;
    $this->faction = "Dilgar Imperium";
        $this->phpclass = "Senschuka";
        $this->imagePath = "img/ships/senschuka.png";
        $this->shipClass = "Senschuka Patrol Ship";
        $this->agile = true;
        $this->canvasSize = 100;
                $this->isd = 2224;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 65;

        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 3, 6));
        $this->addPrimarySystem(3, new Engine(3, 7, 0, 4, 2));
        $this->addPrimarySystem(4, new Hangar(2, 2, 1));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 8, 0, 3, 4));
        $this->addPrimarySystem(7, new PlasmaTorch(1, 4, 2, 180, 360));
        $this->addPrimarySystem(8, new PlasmaTorch(1, 4, 2, 0, 180));

        $this->addFrontSystem(9, new Thruster(2, 10, 0, 4, 1));
        $this->addFrontSystem(10, new LightBolter(1, 6, 2, 240, 60));
        $this->addFrontSystem(11, new MediumBolter(2, 8, 4, 300, 60));
        $this->addFrontSystem(12, new MediumBolter(2, 8, 4, 300, 60));
        $this->addFrontSystem(13, new LightBolter(1, 6, 2, 300, 120));

        $this->addAftSystem(14, new Thruster(2, 7, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(2, 7, 0, 3, 2));
        $this->addAftSystem(16, new Engine(2, 5, 0, 2, 2));
        $this->addAftSystem(17, new LightBolter(1, 6, 2, 120, 300));
        $this->addAftSystem(18, new LightBolter(1, 6, 2, 60, 240));

        $this->addPrimarySystem(20, new Structure( 3, 44));
        
        $this->hitChart = array(
                0=> array(
                    8 => "Thruster",
                    12 => "Plasma Torch",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    4 => "Thruster",
                    6 => "Light Bolter",
                    8 => "Medium Bolter",
                    17 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
                    8 => "Light Bolter",
                    10 => "Engine",
                    17 => "Structure",
                    20 => "Primary",
                ),
          );
    }
}
?>
