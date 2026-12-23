<?php declare(strict_types=1);
class NovaAlpha extends BaseShip{
    
    function __construct(int $id, int $userid, string $name, int $movement){
        parent::__construct($id, $userid, $name, $movement);
        
		$this->pointCost = 950;
		$this->faction = "Earth Alliance";
        $this->phpclass = "NovaAlpha";
        $this->imagePath = "img/ships/nova.png";
        $this->shipClass = "Nova Dreadnought (Alpha)";
        $this->shipSizeClass = 3;
        $this->canvasSize = 280;
        $this->limited = 33;
        $this->fighters=array("normal"=>24);
	$this->variantOf = "Nova Dreadnought (Beta)";
	$this->isd = 2215;
	    
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1.33;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        
        $this->addPrimarySystem(0, new Reactor(5, 30, 0, -5));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 6, 4));
		$this->addPrimarySystem(4, new JumpEngine(5, 20, 3, 24));
		$this->addPrimarySystem(5, new Hangar(5, 26, 12));
                
        $this->addFrontSystem(6, new InterceptorMkI(2, 4, 1, 240, 60));
        $this->addFrontSystem(7, new InterceptorMkI(2, 4, 1, 300, 120));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));        
        $this->addFrontSystem(10, new MediumLaser(4, 6, 5, 300, 0));
        $this->addFrontSystem(11, new MediumLaser(4, 6, 5, 300, 0));        
        $this->addFrontSystem(12, new MediumLaser(4, 6, 5, 0, 60));
        $this->addFrontSystem(13, new MediumLaser(4, 6, 5, 0, 60));

        $this->addAftSystem(14, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(4, 6, 0, 1, 2));
        $this->addAftSystem(17, new Thruster(4, 6, 0, 1, 2));       
        $this->addAftSystem(18, new MediumLaser(4, 6, 5, 180, 300));
        $this->addAftSystem(19, new MediumLaser(4, 6, 5, 180, 300));        
        $this->addAftSystem(20, new MediumLaser(4, 6, 5, 60, 180));
        $this->addAftSystem(21, new MediumLaser(4, 6, 5, 60, 180));
        $this->addAftSystem(22, new InterceptorMkI(2, 4, 1, 120, 300));
        $this->addAftSystem(23, new InterceptorMkI(2, 4, 1, 60, 240));
        
        $this->addLeftSystem(24, new MediumLaser(4, 6, 5, 240, 0));
		$this->addLeftSystem(25, new MediumLaser(4, 6, 5, 240, 0));
        $this->addLeftSystem(26, new MediumLaser(4, 6, 5, 240, 0));
        $this->addLeftSystem(27, new MediumLaser(4, 6, 5, 240, 0));
        $this->addLeftSystem(28, new MediumLaser(4, 6, 5, 240, 0));        
		$this->addLeftSystem(29, new Thruster(3, 13, 0, 4, 3));

		$this->addRightSystem(30, new MediumLaser(4, 6, 5, 0, 120));
        $this->addRightSystem(31, new MediumLaser(4, 6, 5, 0, 120));
        $this->addRightSystem(32, new MediumLaser(4, 6, 5, 0, 120));
        $this->addRightSystem(33, new MediumLaser(4, 6, 5, 0, 120));
        $this->addRightSystem(34, new MediumLaser(4, 6, 5, 0, 120));        
		$this->addRightSystem(35, new Thruster(3, 13, 0, 5, 4));

        $this->addFrontSystem(36, new Structure(5, 60));
        $this->addAftSystem(37, new Structure(4, 50));
        $this->addLeftSystem(38, new Structure(4, 60));
        $this->addRightSystem(39, new Structure(4, 60));
        $this->addPrimarySystem(41, new Structure(5, 55));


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
                        7 => "Medium Laser",
                        10 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Medium Laser",
                        12 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        11 => "Medium Laser",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        11 => "Medium Laser",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
        
        
    }

}
