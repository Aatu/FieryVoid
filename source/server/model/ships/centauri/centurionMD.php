<?php declare(strict_types=1);
class CenturionMD extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
        $this->pointCost = 800;
        $this->faction = "Centauri Republic";
        $this->phpclass = "CenturionMD";
	    $this->isd = 2202;
        $this->imagePath = "img/ships/centurion.png";
        $this->shipClass = "Centurion Attack Cruiser (Mass Driver)";
        $this->shipSizeClass = 3;

       $this->variantOf = "Centurion Attack Cruiser";		
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        $this->iniativebonus = 10; //2 *5
        
         
        $this->addPrimarySystem(0, new Reactor(7, 22, 0, -9));
        $this->addPrimarySystem(1, new CnC(7, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 20, 4, 10));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(7, 2, 1));


        $this->addFrontSystem(5, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(6, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(7, new TwinArray(3, 6, 2, 300, 180));
        $this->addFrontSystem(8, new TwinArray(3, 6, 2, 300, 180));
        $this->addFrontSystem(9, new MassDriver(4, 18, 9, 330, 30));
        $this->addFrontSystem(10, new Thruster(6, 10, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(6, 10, 0, 3, 1));
		
		
        $this->addAftSystem(12, new JumpEngine(6, 25, 3, 16));
        $this->addAftSystem(13, new Thruster(5, 14, 0, 6, 2));
        $this->addAftSystem(14, new Thruster(5, 14, 0, 6, 2));
	
		
        $this->addLeftSystem(15, new BattleLaser(4, 6, 6, 240, 0));
        $this->addLeftSystem(16, new MatterCannon(4, 7, 4, 240, 0));
        $this->addLeftSystem(17, new Thruster(5, 15, 0, 5, 3));

        $this->addRightSystem(18, new BattleLaser(4, 6, 6, 0, 120));
        $this->addRightSystem(19, new MatterCannon(4, 7, 4, 0, 120));
        $this->addRightSystem(20, new Thruster(5, 15, 0, 5, 4));

        
        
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
                    5 => "Mass Driver",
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
                    6 => "Battle Laser",
                    9 => "Matter Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    6 => "Battle Laser",
                    9 => "Matter Cannon",
                    18 => "Structure",
                    20 => "Primary",
            )
        );	    
	    
    }
}

?>