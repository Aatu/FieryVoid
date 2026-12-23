<?php declare(strict_types=1);
class AltarianMagnus extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 600;
        $this->faction = "Centauri Republic";
        $this->phpclass = "AltarianMagnus";
        $this->imagePath = "img/ships/altarian.png";
        $this->shipClass = "Altarian Magnus Destroyer Leader";
        $this->variantOf = "Altarian Destroyer";
        $this->fighters = array("medium"=>6);
        $this->occurence = "rare";
        $this->isd = 2208;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
        
         
        $this->addPrimarySystem(0, new Reactor(6, 17, 0, -2));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(5, 7));
        $this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
        
        
        
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(9, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(10, new BattleLaser(3, 6, 6, 300, 60));
        $this->addFrontSystem(11, new TwinArray(3, 6, 2, 300, 180));
        $this->addFrontSystem(12, new MatterCannon(4, 7, 4, 240, 0));
        $this->addFrontSystem(13, new MatterCannon(4, 7, 4, 0, 120));
        
        $this->addAftSystem(14, new MatterCannon(4, 7, 4, 120, 240));
        $this->addAftSystem(15, new Thruster(4, 14, 0, 6, 2));
        $this->addAftSystem(16, new Thruster(4, 14, 0, 6, 2));
        $this->addAftSystem(17, new JumpEngine(3, 10, 3, 20));
        $this->addAftSystem(18, new TwinArray(3, 6, 2, 120, 0));
        $this->addAftSystem(19, new TwinArray(3, 6, 2, 0, 240));
        

        
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 4, 60));
        $this->addAftSystem(21, new Structure( 4, 60));
        $this->addPrimarySystem(23, new Structure( 6, 46));
        
        $this->hitChart = array(
                0=> array(
                    6 => "Structure",
                    9 => "Thruster",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    3 => "Thruster",
                    5 => "Matter Cannon",
                    7 => "Battle Laser",
                    9 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    4 => "Thruster",
                    6 => "Matter Cannon",
                    8 => "Twin Array",
                    9 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
			),
		);   
        
        
    }

}



?>
