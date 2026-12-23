<?php declare(strict_types=1);
class Commune1983 extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Orieni Imperium";
        $this->phpclass = "Commune1983";
        $this->imagePath = "img/ships/commune.png";
        $this->shipClass = "Commune Battle Leader (early)";
        $this->variantOf = "Commune Battle Leader";
        $this->isd = 1983;
        $this->limited = 33;
        
        $this->canvasSize = 100;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 65;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 3));
        $this->addPrimarySystem(1, new CnC(5, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(2, 10, 0, 5, 4));        
        
        $this->addFrontSystem(7, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(8, new LaserLance(2, 6, 4, 240, 60));
        $this->addFrontSystem(9, new LaserLance(2, 6, 4, 300, 120));
        $this->addFrontSystem(10, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(11, new HKControlNodeOrieni(5, 12, 1, 1));       
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(13, new Thruster(3, 8, 0, 3, 1));
             
        $this->addAftSystem(14, new OrieniGatlingRG(1, 4, 1, 120, 360)); 
        $this->addAftSystem(15, new OrieniGatlingRG(1, 4, 1, 0, 240)); 
        $this->addAftSystem(16, new Thruster(2, 6, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(2, 6, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(2, 6, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(2, 6, 0, 3, 2));   
        
        $this->addPrimarySystem(21, new Structure(5, 56));
        
        //d20 hit chart
        $this->hitChart = array(
            0=> array(
                8 => "Thruster",
                11 => "Scanner",
                15 => "Engine",
                17 => "Hangar",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
                5 => "Thruster",
                8 => "Laser Lance",
                10 => "Gatling Railgun",
                12 => "HK Control Node",
                17 => "Structure",
                20 => "Primary",
            ),
            2=> array(
                7 => "Thruster",
                9 => "Gatling Railgun",
                17 => "Structure",
                20 => "Primary",
            ),
        );        
            
    }
}
?>
