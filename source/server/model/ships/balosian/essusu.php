<?php declare(strict_types=1);

class Essusu extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 300;
		$this->faction = "Balosian Underdwellers";
        $this->phpclass = "Essusu";
        $this->imagePath = "img/ships/essusu.png";
        $this->shipClass = "Essusu Patrol Boat";
        $this->agile = true;
        $this->canvasSize = 100;
		$this->isd = 2228;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 70;
        
         
        $this->addPrimarySystem(0, new Reactor(4, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(4, 1, 1));
		$this->addPrimarySystem(5, new Thruster(2, 10, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(2, 10, 0, 4, 4));

        $this->addFrontSystem(7, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(8, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 180, 60));
        $this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 300, 180));
		$this->addFrontSystem(11, new IonCannon(3, 6, 4, 300, 60));
		
        $this->addAftSystem(12, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(13, new Thruster(2, 10, 0, 5, 2));
		$this->addAftSystem(14, new StdParticleBeam(2, 4, 1, 120, 0));
        $this->addAftSystem(15, new StdParticleBeam(2, 4, 1, 0, 240));
       
        $this->addPrimarySystem(17, new Structure( 4, 33));
		
		$this->hitChart = array(
            0=> array(
					8 => "Thruster",
					11 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
                    8 => "Ion Cannon",
                    12 => "Standard Particle Beam",
                    17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    10 => "Standard Particle Beam",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
