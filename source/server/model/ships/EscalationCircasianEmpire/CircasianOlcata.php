<?php declare(strict_types=1);
class CircasianOlcata extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 225;
        $this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianOlcata";
        $this->imagePath = "img/ships/EscalationWars/CircasianOlcata.png";
        $this->shipClass = "Olcata Frigate";
		$this->unofficial = true;
        $this->agile = true;
        $this->canvasSize = 75;
	    $this->isd = 1942;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 10;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
        
         
        $this->addPrimarySystem(0, new Reactor(3, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 2, 4));
        $this->addPrimarySystem(3, new Engine(3, 7, 0, 5, 2));
        $this->addPrimarySystem(4, new Hangar(3, 1, 1));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 2, 3));
        $this->addPrimarySystem(6, new Thruster(2, 8, 0, 2, 4));        
        
        $this->addFrontSystem(7, new LightLaser(3, 4, 3, 240, 360));
        $this->addFrontSystem(8, new LightLaser(3, 4, 3, 0, 120));
		$this->addFrontSystem(9, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addFrontSystem(10, new LightParticleBeamShip(1, 2, 1, 300, 120));
        $this->addFrontSystem(11, new Thruster(2, 8, 0, 3, 1));
	    
		$this->addAftSystem(12, new LightLaser(1, 4, 3, 180, 300));
		$this->addAftSystem(13, new LightLaser(1, 4, 3, 60, 180));
        $this->addAftSystem(14, new Thruster(2, 13, 0, 5, 2));    
       
        $this->addPrimarySystem(16, new Structure(3, 30));


	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Thruster",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			7 => "Light Laser",
			10 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			9 => "Light Laser",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
