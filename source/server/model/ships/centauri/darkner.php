<?php declare(strict_types=1);
class Darkner extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 525;
        $this->faction = "Centauri Republic";
        $this->phpclass = "Darkner";
        $this->imagePath = "img/ships/darkner.png";
        $this->shipClass = "Darkner Fast Attack Frigate";
        $this->isd = 2249;
        
        
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 2));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 14, 5, 9));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(4, 1, 1));
        $this->addPrimarySystem(5, new Thruster(4, 10, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 10, 0, 5, 4));
        
        
        
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new BattleLaser(4, 6, 6, 240, 0));
        $this->addFrontSystem(10, new BattleLaser(4, 6, 6, 0, 120));
        $this->addFrontSystem(11, new MatterCannon(4, 7, 4, 240, 0));
        $this->addFrontSystem(12, new MatterCannon(4, 7, 4, 0, 120));
        
        $this->addAftSystem(13, new Thruster(4, 14, 0, 6, 2));
        $this->addAftSystem(14, new Thruster(4, 14, 0, 6, 2));
        $this->addAftSystem(15, new JumpEngine(4, 15, 4, 20));
        

        
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(16, new Structure( 4, 42));
        $this->addAftSystem(17, new Structure( 4, 40));
        $this->addPrimarySystem(19, new Structure( 5, 32));
    
        $this->hitChart = array(
                0=> array(
                    7 => "Structure",
                    10 => "Thruster",
                    13 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    4 => "Thruster",
                    7 => "Battle Laser",
                    10 => "Matter Cannon",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
                    10 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
			),
		);     
        
    }

}



?>
