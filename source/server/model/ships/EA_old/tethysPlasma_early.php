<?php declare(strict_types=1);
class TethysPlasma_early extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
        $this->faction = "Earth Alliance (Early)";
		$this->phpclass = "TethysPlasma_early";
		$this->imagePath = "img/ships/tethys.png";
		$this->shipClass = "Tethys Plasma Boat (Epsilon)";
			$this->variantOf = "Tethys Police Cutter (Alpha)";
			$this->occurence = "common";
		$this->canvasSize = 100;

        $this->isd = 2191;

		$this->forwardDefense = 13;
		$this->sideDefense = 13;

		$this->turncost = 0.33;
		$this->turndelaycost = 0.5;
		$this->accelcost = 2;
		$this->rollcost = 1;
		$this->pivotcost = 1;
		$this->iniativebonus = 60;

		$this->addPrimarySystem(0, new Reactor(4, 9, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 10, 3, 5));
		$this->addPrimarySystem(3, new Engine(4, 11, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 2, 2));
		$this->addPrimarySystem(5, new Thruster(2, 13, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(2, 13, 0, 4, 4));
		
        $this->addFrontSystem(7, new Thruster(2, 7, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(2, 7, 0, 3, 1));
        $this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 240, 360));
        $this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(11, new InterceptorMkI(2, 4, 1, 270, 90));
        $this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(13, new MediumPlasma(3, 5, 3, 0, 120));
		
        $this->addAftSystem(14, new Thruster(3, 8, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(3, 8, 0, 4, 2));
        $this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addAftSystem(17, new InterceptorMkI(2, 4, 1, 90, 270));
        $this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 0, 180));
	
        $this->addPrimarySystem(20, new Structure( 4, 38));

		
		$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        11 => "Scanner",
                        14 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        8 => "Medium Plasma Cannon",
                        10 => "Standard Particle Beam",
                        12 => "Interceptor I",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        10 => "Standard Particle Beam",
                        12 => "Interceptor I",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
		
    }

}



?>
