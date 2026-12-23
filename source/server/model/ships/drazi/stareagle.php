<?php declare(strict_types=1);
class Stareagle extends MediumShipLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
		$this->faction = "Drazi Freehold";
        $this->phpclass = "Stareagle";
        $this->imagePath = "img/ships/drazi/DraziStareagle.png";
        $this->shipClass = "Stareagle Frigate";
        $this->agile = true;
        $this->canvasSize = 100;
		$this->isd = 2118;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 11;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.25;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 1;
		$this->iniativebonus = 70;

        $this->addFrontSystem(0, new ParticleBlaster(4, 8, 5, 240, 120));
        $this->addPrimarySystem(1, new Reactor(5, 10, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 10, 3, 6));
        $this->addPrimarySystem(4, new Engine(5, 10, 0, 7, 2));
		$this->addPrimarySystem(5, new Hangar(4, 1, 1));
		$this->addAftSystem(6, new Thruster(4, 10, 0, 4, 1));
		$this->addAftSystem(7, new Thruster(5, 14, 0, 7, 2));
		
        $this->addLeftSystem(8, new Thruster(4, 11, 0, 4, 3));
        $this->addLeftSystem(9, new StdParticleBeam(4, 4, 1, 240, 60));
        $this->addLeftSystem(10, new StdParticleBeam(4, 4, 1, 240, 60));
		
        $this->addRightSystem(11, new Thruster(4, 11, 0, 4, 4));
        $this->addRightSystem(12, new StdParticleBeam(4, 4, 1, 300, 120));
        $this->addRightSystem(13, new StdParticleBeam(4, 4, 1, 300, 120));
		
        $this->addPrimarySystem(15, new Structure( 5, 36));
    
            $this->hitChart = array(
        		0=> array(
        				8=> "Structure",
					10 => "2:Thruster",
        				12 => "1:Particle Blaster",
					14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				5 => "Thruster",
        				9 => "Standard Particle Beam",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
        				9 => "Standard Particle Beam",
        				20 => "Primary",
        		),
        );
    
    }

}

?>
