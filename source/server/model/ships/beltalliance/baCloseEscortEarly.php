<?php declare(strict_types=1);
class BACloseEscortEarly extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 240;
        $this->faction = "Belt Alliance";
        $this->phpclass = "BACloseEscortEarly";
        $this->imagePath = "img/ships/BACloseEscort2.png";
        $this->shipClass = "BA Close Escort (early)";
			$this->occurence = "common";
			$this->variantOf = 'BA Close Escort';

        $this->isd = 2226;

	$this->canvasSize = 100;
	$this->agile = true;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 65;

        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 4, 2));
		$this->addPrimarySystem(4, new CargoBay(3, 40));
		$this->addPrimarySystem(5, new Hangar(3, 1, 1));
		$this->addPrimarySystem(6, new Thruster(2, 8, 0, 3, 3));
		$this->addPrimarySystem(7, new Thruster(2, 8, 0, 3, 4));
		
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(9, new BAInterceptorPrototype(2, 4, 1, 270, 90));
		$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 240, 60));
		$this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 240, 120));
		$this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 300, 120)); 
		
        $this->addAftSystem(13, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(15, new BAInterceptorPrototype(2, 4, 1, 90, 270));
		$this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 120, 300));
		$this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 60, 240)); 
	
        $this->addPrimarySystem(19, new Structure(3, 36));
        
		$this->hitChart = array(
                0=> array(
                        5 => "Thruster",
                        9 => "Cargo Bay",
                        12 => "Engine",
                        15 => "Scanner",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        10 => "Standard Particle Beam",
                        11 => "BA Interceptor Prototype",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        10 => "Standard Particle Beam",
                        11 => "BA Interceptor Prototype",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>
