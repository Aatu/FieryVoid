<?php declare(strict_types=1);
class NovaMlpa extends BaseShip{
    
    function __construct(int $id, int $userid, string $name, int $movement){
        parent::__construct($id, $userid, $name, $movement);
        
		$this->pointCost = 1350;
		$this->faction = "Earth Alliance";
        $this->phpclass = "NovaMlpa";
        $this->imagePath = "img/ships/nova.png";
        $this->shipClass = "Nova Dreadnought (Beta)";
        $this->shipSizeClass = 3;
        $this->canvasSize = 280;
        $this->limited = 33;
        $this->fighters=array("normal"=>24);
	    $this->isd = 2242;
		
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1.33;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        
        $this->addPrimarySystem(0, new Reactor(6, 40, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 20, 4, 8));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 6, 3));
		$this->addPrimarySystem(4, new JumpEngine(6, 20, 3, 24));
		$this->addPrimarySystem(5, new Hangar(6, 26, 12));
        
    
        
        $this->addFrontSystem(6, new InterceptorMkI(2, 4, 1, 240, 60));
        $this->addFrontSystem(7, new InterceptorMkI(2, 4, 1, 300, 120));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 4, 1));        
        $this->addFrontSystem(10, new MLPA(4, 9, 5, 300, 0));
        $this->addFrontSystem(11, new MLPA(4, 9, 5, 300, 0));        
        $this->addFrontSystem(12, new MLPA(4, 9, 5, 0, 60));
        $this->addFrontSystem(13, new MLPA(4, 9, 5, 0, 60));
		
        $this->addAftSystem(14, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(4, 9, 0, 2, 2));        
        $this->addAftSystem(18, new MLPA(3, 9, 5, 180, 300));
        $this->addAftSystem(19, new MLPA(3, 9, 5, 180, 300));        
        $this->addAftSystem(20, new MLPA(3, 9, 5, 60, 180));
        $this->addAftSystem(21, new MLPA(3, 9, 5, 60, 180));
        $this->addAftSystem(22, new InterceptorMkI(2, 4, 1, 120, 300));
        $this->addAftSystem(23, new InterceptorMkI(2, 4, 1, 60, 240));
        
        $this->addLeftSystem(24, new MLPA(3, 9, 5, 240, 0));
	$this->addLeftSystem(25, new MLPA(3, 9, 5, 240, 0));
        $this->addLeftSystem(26, new MLPA(3, 9, 5, 240, 0));
        $this->addLeftSystem(27, new MLPA(3, 9, 5, 240, 0));
        $this->addLeftSystem(28, new MLPA(3, 9, 5, 240, 0));        
	$this->addLeftSystem(29, new Thruster(3, 15, 0, 5, 3));

	$this->addRightSystem(30, new MLPA(3, 9, 5, 0, 120));
        $this->addRightSystem(31, new MLPA(3, 9, 5, 0, 120));
        $this->addRightSystem(32, new MLPA(3, 9, 5, 0, 120));
        $this->addRightSystem(33, new MLPA(3, 9, 5, 0, 120));
        $this->addRightSystem(34, new MLPA(3, 9, 5, 0, 120));        
		$this->addRightSystem(35, new Thruster(3, 15, 0, 5, 4));
        
		
		//structures
        $this->addFrontSystem(36, new Structure(6, 60));
        $this->addAftSystem(37, new Structure(4, 50));
        $this->addLeftSystem(38, new Structure(4, 60));
        $this->addRightSystem(39, new Structure(4, 60));
        $this->addPrimarySystem(41, new Structure(6, 55));


        $this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "Jump Engine",
                        13 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        3 => "Thruster",
                        7 => "Medium Laser-Pulse Array",
                        10 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        7 => "Medium Laser-Pulse Array",
                        12 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        11 => "Medium Laser-Pulse Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        11 => "Medium Laser-Pulse Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );  
        
    }

}



?>
