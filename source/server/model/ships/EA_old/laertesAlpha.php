<?php declare(strict_types=1);
class LaertesAlpha extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 250;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "LaertesAlpha";
        $this->imagePath = "img/ships/laertes.png";
        $this->shipClass = "Laertes Police Corvette (Alpha)";
			$this->variantOf = "Laertes Police Corvette (Gamma)";
			$this->occurence = "common";
        $this->canvasSize = 100;
 		$this->unofficial = 'S'; //HRT design released after AoG demise
        
        $this->isd = 2130;

        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 4));
		$this->addPrimarySystem(3, new Hangar(3, 2, 1));
		$this->addPrimarySystem(4, new Thruster(3, 8, 0, 2, 3));
		$this->addPrimarySystem(5, new Thruster(3, 8, 0, 2, 4));
		
        $this->addFrontSystem(6, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(8, new MedBlastCannon(3, 5, 2, 300, 60));
        $this->addFrontSystem(9, new LtBlastCannon(2, 4, 1, 240, 60));
        $this->addFrontSystem(10, new LtBlastCannon(2, 4, 1, 300, 120));
        $this->addFrontSystem(11, new MedBlastCannon(3, 5, 2, 300, 60));
		
        $this->addAftSystem(12, new Thruster(3, 6, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 6, 0, 2, 2));
        $this->addAftSystem(14, new Engine(3, 11, 0, 4, 2));
        $this->addAftSystem(15, new LtBlastCannon(2, 4, 1, 180, 360));
        $this->addAftSystem(16, new LtBlastCannon(2, 4, 1, 0, 180));
	
        $this->addPrimarySystem(18, new Structure( 3, 40));

        $this->hitChart = array(
            0=> array(
                    11 => "Thruster",
                    14 => "Scanner",
					16 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
					8 => "Medium Blast Cannon",
                    10 => "Light Blast Cannon",
					17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Light Blast Cannon",
                    10 => "Engine",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );		
    }

}



?>
