<?php declare(strict_types=1);
class CircasianLuscanRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 175;
        $this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianLuscanRefit";
        $this->imagePath = "img/ships/EscalationWars/CircasianLuscan.png";
        $this->shipClass = "Luscan Assault Frigate (1935 Refit)";
			$this->variantOf = "Luscan Assault Frigate";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->canvasSize = 75;
	    $this->isd = 1935;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.50;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
        
         
        $this->addPrimarySystem(0, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 9, 2, 4));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 5, 2));
        $this->addPrimarySystem(4, new Hangar(2, 2, 2));
        $this->addPrimarySystem(5, new Thruster(2, 11, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(2, 11, 0, 5, 4));        
        
		$this->addFrontSystem(7, new LightParticleCannon(2, 6, 5, 300, 60));
		$this->addFrontSystem(8, new LightParticleBeamShip(1, 2, 1, 180, 60));
		$this->addFrontSystem(9, new LightParticleBeamShip(1, 2, 1, 300, 180));
        $this->addFrontSystem(10, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(11, new Thruster(2, 6, 0, 2, 1));
	    
        $this->addAftSystem(12, new Thruster(3, 10, 0, 5, 2));    
		$this->addAftSystem(13, new CargoBay(2, 12));
		$this->addAftSystem(14, new CargoBay(2, 12));
       
        $this->addPrimarySystem(16, new Structure(3, 48));


	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Scanner",
			14 => "Engine",
			16 => "Hangar",
			18 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			6 => "Light Particle Cannon",
			9 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			9 => "Cargo Bay",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
