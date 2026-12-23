<?php declare(strict_types=1);
class Demos extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 575;
        $this->faction = "Centauri Republic";
        $this->phpclass = "Demos";
        $this->imagePath = "img/ships/demos.png";
        $this->shipClass = "Demos Heavy Warship";
        $this->isd = 2241;
        
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
         
        $this->addPrimarySystem(0, new Reactor(7, 15, 0, 2));
        $this->addPrimarySystem(1, new CnC(6, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 20, 4, 9));
        $this->addPrimarySystem(3, new Engine(7, 13, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(6, 2, 2));
        $this->addPrimarySystem(5, new Thruster(5, 15, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(5, 15, 0, 5, 4));
        
        
        
        $this->addFrontSystem(7, new Thruster(5, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(5, 10, 0, 3, 1));
        $this->addFrontSystem(9, new HeavyArray(3, 8, 4, 240, 120));
        $this->addFrontSystem(10, new HeavyArray(3, 8, 4, 240, 120));
        $this->addFrontSystem(11, new PlasmaAccelerator(4, 10, 5, 300, 60));
        $this->addFrontSystem(12, new BallisticTorpedo(4, 5, 6, 300, 60));
        
        
        $this->addAftSystem(13, new Thruster(4, 8, 0, 5, 2));
        $this->addAftSystem(14, new Thruster(4, 8, 0, 5, 2));
        $this->addAftSystem(15, new JumpEngine(6, 16, 3, 16));
    
        

        
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(16, new Structure( 5, 50));
        $this->addAftSystem(17, new Structure( 4, 46));
        $this->addPrimarySystem(19, new Structure( 6, 30));
        
        $this->hitChart = array(
                0=> array(
                    7 => "Structure",
                    10 => "Thruster",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    3 => "Thruster",
                    4 => "Plasma Accelerator",
                    5 => "Ballistic Torpedo",
                    9 => "Heavy Array",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    5 => "Thruster",
                    9 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
			),
		); 
    }

}



?>
