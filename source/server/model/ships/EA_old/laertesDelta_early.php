<?php declare(strict_types=1);
class LaertesDelta_early extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 350;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "LaertesDelta_early";
        $this->imagePath = "img/ships/laertes.png";
        $this->shipClass = "Laertes Police Corvette (Delta)";
			$this->variantOf = "Laertes Police Corvette (Gamma)";
			$this->occurence = "common";
        $this->canvasSize = 100;
 		$this->unofficial = 'S'; //HRT design released after AoG demise
        
        $this->isd = 2198;

        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 4, 5));
		$this->addPrimarySystem(3, new Hangar(3, 2, 1));
		$this->addPrimarySystem(4, new Thruster(3, 10, 0, 3, 3));
		$this->addPrimarySystem(5, new Thruster(3, 10, 0, 3, 4));
		
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(8, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addFrontSystem(10, new InterceptorMkI(2, 4, 1, 270, 90));
        $this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addFrontSystem(12, new MediumPlasma(3, 5, 3, 300, 60));
		
        $this->addAftSystem(13, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(15, new Engine(3, 11, 0, 6, 2));
        $this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addAftSystem(17, new InterceptorMkI(2, 4, 1, 90, 270));
        $this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 0, 180));
	
        $this->addPrimarySystem(20, new Structure( 4, 40));
		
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
					7 => "Medium Plasma Cannon",
					8 => "Interceptor I",
                    10 => "Standard Particle Beam",
					17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Standard Particle Beam",
					9 => "Interceptor I",
                    10 => "Engine",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );				
    }

}



?>
