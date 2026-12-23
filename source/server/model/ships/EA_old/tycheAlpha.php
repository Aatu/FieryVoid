<?php declare(strict_types=1);
class TycheAlpha extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 350;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "TycheAlpha";
        $this->imagePath = "img/ships/tyche_revised.png";
        $this->shipClass = "Tyche Cruiser (Alpha)";
        $this->shipSizeClass = 3;
//			$this->canvasSize = 175; //img has 200px per side
 		$this->unofficial = 'S'; //HRT design released after AoG demise
       
        $this->isd = 2148;

        $this->forwardDefense = 14;
        $this->sideDefense = 15;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;

        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 2, 4));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 4, 4));
        $this->addPrimarySystem(4, new Hangar(3, 2, 1));
        $this->addPrimarySystem(5, new LtBlastCannon(2, 4, 1, 0, 360));
        $this->addPrimarySystem(6, new LtBlastCannon(2, 4, 1, 0, 360));

        $this->addFrontSystem(7, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(11, new LtBlastCannon(2, 4, 1, 240, 60));
        $this->addFrontSystem(12, new LtBlastCannon(2, 4, 1, 300, 120));

        $this->addAftSystem(13, new Thruster(3, 7, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 7, 0, 2, 2));
        $this->addAftSystem(15, new LtBlastCannon(2, 4, 1, 60, 300));
        $this->addAftSystem(16, new MedBlastCannon(2, 5, 2, 60, 300));

        $this->addLeftSystem(17, new Thruster(3, 11, 0, 3, 3));
        $this->addLeftSystem(18, new MedBlastCannon(2, 5, 2, 180, 360));

        $this->addRightSystem(19, new Thruster(3, 11, 0, 3, 4));
        $this->addRightSystem(20, new MedBlastCannon(2, 5, 2, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 3, 42));
        $this->addAftSystem(22, new Structure( 4, 28));
        $this->addLeftSystem(23, new Structure( 3, 45));
        $this->addRightSystem(24, new Structure( 3, 45));
        $this->addPrimarySystem(26, new Structure( 4, 36));
		
        $this->hitChart = array(
        	0=> array(
        		10 => "Structure",
        		12 => "Light Blast Cannon",
        		14 => "Scanner",
				16 => "Engine",
        		17 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		5 => "Thruster",
        		8 => "Medium Plasma Cannon",
        		11 => "Light Blast Cannon",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		7 => "Thruster",
        		9 => "Medium Blast Cannon",
        		10 => "Light Blast Cannon",
        		18 => "Structure",
        		20 => "Primary",           			
        	),
        	3=> array(
        		6 => "Thruster",
        		10 => "Medium Blast Cannon",
        		18 => "Structure",
        		20 => "Primary",           			
        	),			
        	4=> array(
        		6 => "Thruster",
        		10 => "Medium Blast Cannon",
        		18 => "Structure",
        		20 => "Primary",           			
        	),			
		);		
		
    }
}

?>
