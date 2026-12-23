<?php declare(strict_types=1);
class KutaiPlasma extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
        $this->pointCost = 500;
        $this->faction = "Centauri Republic";
        $this->phpclass = "KutaiPlasma";
        $this->imagePath = "img/ships/kutai.png";
        $this->shipClass = "Kutai Plasma Gunship";
        $this->variantOf = "Kutai Gunship";
	    $this->isd = 2047;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
        // ???: Unreliable should be implemented.
         
        $this->addPrimarySystem(0, new Reactor(6, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 13, 5, 7));
        $this->addPrimarySystem(3, new Engine(6, 15, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(6, 1, 1));
        $this->addPrimarySystem(5, new Thruster(4, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(4, 10, 0, 4, 4));
        
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(9, new TwinArray(3, 6, 2, 240,120));
        $this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 240, 0));
	$this->addFrontSystem(11, new MediumPlasma(3, 5, 3, 0, 120));
        $this->addFrontSystem(12, new HeavyPlasma(4, 8, 5, 240, 0));
        $this->addFrontSystem(13, new HeavyPlasma(4, 8, 5, 0, 120));
       
	$this->addAftSystem(14, new TwinArray(3, 6, 2, 60, 300));  
        $this->addAftSystem(15, new MediumPlasma(3, 5, 3, 180, 300));
	$this->addAftSystem(16, new MediumPlasma(3, 5, 3, 60, 180));
        $this->addAftSystem(17, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(18, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(19, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(20, new Thruster(4, 8, 0, 2, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 5, 52));
        $this->addAftSystem(22, new Structure( 5, 48));
        $this->addPrimarySystem(24, new Structure( 6, 36 ));
    
	$this->hitChart = array(
                0=> array(
                    8 => "Structure",
                    10 => "Thruster",
                    13 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    4 => "Thruster",
                    6 => "Medium Plasma Cannon",
		    9 => "Heavy Plasma Cannon",
                    11 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    4 => "Thruster",
                    7 => "Medium Plasma Cannon",
                    9 => "Twin array",
		    18 => "Structure",
                    20 => "Primary",
		),
	);     
    
    
    }
}
?>
