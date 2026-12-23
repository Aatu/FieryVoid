<?php declare(strict_types=1);
class Mafka extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        $this->pointCost = 475;
        $this->faction = "Markab Theocracy";
        $this->phpclass = "Mafka";
        $this->isd = 2000;        
        $this->imagePath = "img/ships/MarkabAssaultShip.png"; 
        $this->shipClass = "Mafka Transport Cruiser";
        $this->shipSizeClass = 3;
        $this->canvasSize = 200;
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 6;
        $this->iniativebonus = -5; 
		$this->fighters = array("cargo shuttles"=>8);         
        
		$this->enhancementOptionsEnabled[] = 'MARK_FERV'; //To activate Religious Fervor attributes.               
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 6, 7));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 8, 2));
        
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new HeavyPlasma(3, 8, 5, 240, 360));
        $this->addFrontSystem(8, new HeavyPlasma(3, 8, 5, 300, 60));
        $this->addFrontSystem(9, new HeavyPlasma(3, 8, 5, 0, 120));
        $this->addFrontSystem(10, new CargoBay(3, 24));
        
        $this->addAftSystem(11, new Thruster(3, 13, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(3, 13, 0, 4, 2));
        $this->addAftSystem(13, new ScatterGun(2, 8, 3, 120, 360));
        $this->addAftSystem(14, new ScatterGun(2, 8, 3, 0, 240));
        $this->addAftSystem(15, new CargoBay(3, 24));
        
		$this->addLeftSystem(16, new ScatterGun(2, 0, 0, 180, 60));
        $this->addLeftSystem(17, new Thruster(3, 13, 0, 3, 3));
        
        $this->addRightSystem(18, new ScatterGun(2, 0, 0, 300, 180));
        $this->addRightSystem(19, new Thruster(3, 13, 0, 3, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 4, 48));
        $this->addAftSystem(21, new Structure( 4, 40));
        $this->addLeftSystem(22, new Structure( 4, 56));
        $this->addRightSystem(23, new Structure( 4, 56));
        $this->addPrimarySystem(25, new Structure( 4, 40));
    
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
            		5 => "Cargo Bay",
            		10 => "Heavy Plasma Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
            		8 => "Cargo Bay",
            		10 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
                    7 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    5 => "Thruster",
                    7 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
