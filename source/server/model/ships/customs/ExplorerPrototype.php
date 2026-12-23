<?php declare(strict_types=1);
class ExplorerPrototype extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1250;
        $this->faction = "Custom Ships";
        $this->phpclass = "ExplorerPrototype";
        $this->imagePath = "img/ships/ExplorerPrototype.png";
			$this->canvasSize = 300; //img has 300px per side
        $this->shipClass = "Prototype Explorer Ship (Beta)";
        $this->fighters = array("heavy"=>24);
			$this->occurence = "unique";
//			$this->limited = 10;
		$this->isd = 2259;
		$this->unofficial = true; 
		
	    $this->notes .= "<br>This is a custom ship only intended for use in a specific scenario, please do not use unless you've agreed it with your opponent first!";		
	    
	    
        $this->Enormous = true;
        $this->forwardDefense = 18;
        $this->sideDefense = 20;
		
        
        $this->turncost = 2;
        $this->turndelaycost = 2;
        $this->accelcost = 8;
        $this->rollcost = 5; //4+6
        $this->pivotcost = 99; //cannot pivot   

        $this->iniativebonus = 0;


		
         
        $this->addPrimarySystem(0, new Reactor(6, 35, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 28, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(6, 36, 9, 12));
        $this->addPrimarySystem(3, new Engine(6, 30, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(6, 30));
			$cargo = new CargoBay(5,50);
			$cargo->displayName = "Cargo Bay A";
			$this->addPrimarySystem(5, $cargo);
			$cargo = new CargoBay(5,50);
			$cargo->displayName = "Cargo Bay B";
			$this->addPrimarySystem(6, $cargo);
		$this->addPrimarySystem(7, new JumpEngine(6, 25, 5, 20));
        
        $this->addFrontSystem(8, new Thruster(3, 25, 0, 6, 1));
        $this->addFrontSystem(9, new Thruster(3, 25, 0, 6, 1));
        $this->addFrontSystem(10, new ConnectionStrut(4));
		$this->addFrontSystem(11, new HLPA(4, 0, 0, 300, 0));
		$this->addFrontSystem(12, new HLPA(4, 0, 0, 0, 60));
        $this->addFrontSystem(13, new InterceptorMkII(2, 4, 2, 240, 60));
        $this->addFrontSystem(14, new InterceptorMkII(2, 4, 2, 300, 120));
		
        $this->addAftSystem(15, new Thruster(4, 12, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(4, 12, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(4, 12, 0, 2, 2));
        $this->addAftSystem(18, new Thruster(4, 12, 0, 2, 2));
        $this->addAftSystem(19, new Thruster(4, 12, 0, 2, 2));
        $this->addAftSystem(20, new Thruster(4, 12, 0, 2, 2));
        $this->addAftSystem(21, new ConnectionStrut(4));
		$this->addAftSystem(22, new InterceptorMkII(2, 4, 2, 120, 300));
        $this->addAftSystem(23, new InterceptorMkII(2, 4, 2, 60, 240));
        
		$this->addLeftSystem(24, new Thruster(3, 30, 0, 8, 3));
	    $this->addLeftSystem(25, new ConnectionStrut(4));
		$this->addLeftSystem(26, new InterceptorMkII(2, 4, 2, 180, 0));
		$this->addLeftSystem(27, new InterceptorMkII(2, 4, 2, 180, 0));
		$this->addLeftSystem(28, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(29, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(30, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(31, new StdParticleBeam(2, 4, 1, 180, 0));

		$this->addRightSystem(32, new Thruster(3, 30, 0, 8, 4));
	    $this->addRightSystem(33, new ConnectionStrut(4));
		$this->addRightSystem(34, new InterceptorMkII(2, 4, 2, 0, 180));
		$this->addRightSystem(35, new InterceptorMkII(2, 4, 2, 0, 180));
		$this->addRightSystem(36, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(37, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(38, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(39, new StdParticleBeam(2, 4, 1, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(40, new Structure( 4, 128));
        $this->addAftSystem(41, new Structure( 4, 120));
        $this->addLeftSystem(42, new Structure( 4, 160));
        $this->addRightSystem(43, new Structure( 4, 160));
        $this->addPrimarySystem(45, new Structure( 6, 128));
        $this->hitChart = array(
                0=> array(
                        6 => "Structure",
                        8 => "Cargo Bay A",
                        10 => "Cargo Bay B",
						11 => "Jump Engine",
						13 => "ELINT Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Heavy Laser-Pulse Array",
                        9 => "Interceptor II",
                        16 => "Structure",
						18 => "Connection Strut",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Interceptor II",
                        16 => "Structure",
						18 => "Connection Strut",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
						8 => "Standard Particle Beam",
						12 => "Interceptor II",
                        16 => "Structure",
						18 => "Connection Strut",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
						8 => "Standard Particle Beam",
						12 => "Interceptor II",
                        16 => "Structure",
						18 => "Connection Strut",
                        20 => "Primary",
                ),
        );
    }
}

?>
