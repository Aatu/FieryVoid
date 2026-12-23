<?php declare(strict_types=1);

class Sussha extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "Balosian Underdwellers";
        $this->phpclass = "Sussha";
        $this->imagePath = "img/ships/sussha.png";
        $this->shipClass = "Sussha frigate";
        $this->agile = true;
        $this->canvasSize = 100;
		$this->isd = 2221;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(5, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(4, 1, 1));
		$this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
		$this->addPrimarySystem(7, new StdParticleBeam(2, 4, 1, 0, 0));

        $this->addFrontSystem(8, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(10, new StdParticleBeam(3, 4, 1, 180, 60));
        $this->addFrontSystem(11, new StdParticleBeam(3, 4, 1, 300, 180));
		$this->addFrontSystem(12, new Assaultlaser(3, 6, 4, 300, 60));
		$this->addFrontSystem(13, new IonCannon(3, 6, 4, 240, 0));
        $this->addFrontSystem(14, new IonCannon(3, 6, 4, 0, 120));

        $this->addAftSystem(15, new Thruster(3, 12, 0, 5, 2));
        $this->addAftSystem(16, new Thruster(3, 12, 0, 5, 2));
       
        $this->addPrimarySystem(18, new Structure( 5, 50));
		
		$this->hitChart = array(
            0=> array(
					7 => "Thruster",
					9 => "Standard Particle Beam",
					12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
					5 => "Assault Laser",
                    8 => "Ion Cannon",
                    11 => "Standard Particle Beam",
                    17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    8 => "Thruster",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
