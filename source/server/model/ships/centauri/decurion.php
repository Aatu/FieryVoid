<?php declare(strict_types=1);
class Decurion extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
        $this->pointCost = 700;
        $this->faction = "Centauri Republic";
        $this->phpclass = "Decurion";
        $this->imagePath = "img/ships/centurion.png";
        $this->shipClass = "Decurion Assault Cruiser";
        $this->variantOf = "Centurion Attack Cruiser";
        $this->fighters = array("assault shuttles"=>24, "Breaching Pods" => 2); //2x12, side hangars
        $this->isd = 2213;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 10; //=2 *5
        
         
        $this->addPrimarySystem(0, new Reactor(7, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 20, 4, 10));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(7, 4, 1, 0, 'Breaching Pods'));

        $this->addFrontSystem(5, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(6, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(7, new TwinArray(3, 6, 2, 300, 180));
        $this->addFrontSystem(8, new TwinArray(3, 6, 2, 300, 180));
        $this->addFrontSystem(9, new BattleLaser(4, 6, 6, 300, 60));
        $this->addFrontSystem(10, new Thruster(6, 10, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(6, 10, 0, 3, 1));

        $this->addAftSystem(12, new JumpEngine(6, 25, 3, 16));
        $this->addAftSystem(13, new Thruster(5, 14, 0, 6, 2));
        $this->addAftSystem(14, new Thruster(5, 14, 0, 6, 2));

        $this->addLeftSystem(15, new GuardianArray(2, 4, 2, 180, 0));
        $this->addLeftSystem(16, new Hangar(5, 12, 6));
        $this->addLeftSystem(17, new Thruster(5, 15, 0, 5, 3));

        $this->addRightSystem(18, new GuardianArray(2, 4, 2, 0, 180));
        $this->addRightSystem(19, new Thruster(5, 15, 0, 5, 4));
        $this->addRightSystem(20, new Hangar(5, 12, 6));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 6, 44));
        $this->addAftSystem(22, new Structure( 5, 44));
        $this->addLeftSystem(23, new Structure( 5, 56));
        $this->addRightSystem(24, new Structure( 5, 56));
        $this->addPrimarySystem(26, new Structure( 7, 44));
        
        
	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    9 => "Structure",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
                    5 => "Battle Laser",
                    9 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    7 => "Thruster",
                    12 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    3 => "Thruster",
                    6 => "Guardian Array",
                    9 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    6 => "Guardian Array",
                    9 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            )
        );	    
	    
        
    }
}
?>
