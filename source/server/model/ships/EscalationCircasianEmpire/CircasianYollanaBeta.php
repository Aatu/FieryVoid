<?php declare(strict_types=1);
class CircasianYollanaBeta extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 275;
        $this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianYollanaBeta";
        $this->imagePath = "img/ships/EscalationWars/CircasianYollana.png";
        $this->shipClass = "Yollana Patrol Frigate (1930 Refit)";
			$this->variantOf = "Yollana Patrol Frigate";
			$this->occurence = "common";		
		$this->unofficial = true;
        $this->agile = true;
        $this->canvasSize = 60;
	    $this->isd = 1930;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 9;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 2, 4));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(3, 1, 1));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(2, 8, 0, 5, 4));        
        
		$this->addFrontSystem(7, new LightParticleCannon(3, 6, 5, 300, 60));
		$this->addFrontSystem(8, new LightParticleCannon(3, 6, 5, 300, 60));
        $this->addFrontSystem(9, new LightParticleBeamShip(1, 2, 1, 240, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(1, 2, 1, 300, 120));
        $this->addFrontSystem(11, new Thruster(2, 6, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(2, 6, 0, 3, 1));
	    
        $this->addAftSystem(13, new LightParticleBeamShip(1, 2, 1, 120, 300));
        $this->addAftSystem(14, new LightParticleBeamShip(1, 2, 1, 60, 240));
        $this->addAftSystem(15, new Thruster(3, 6, 0, 3, 2));    
        $this->addAftSystem(16, new Thruster(3, 6, 0, 3, 2));    
        $this->addAftSystem(17, new Thruster(3, 6, 0, 3, 2));    
        $this->addAftSystem(18, new Thruster(3, 6, 0, 3, 2));    
       
        $this->addPrimarySystem(20, new Structure(3, 36));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Thruster",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			7 => "Light Particle Cannon",
			9 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
