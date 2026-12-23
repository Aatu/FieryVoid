<?php declare(strict_types=1);
class SshelathToglakaRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 250;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathToglakaRefit";
        $this->imagePath = "img/ships/EscalationWars/SshelathToglaka.png";
        $this->shipClass = "Toglaka Patrol Cutter (1960 Refit)";
			$this->variantOf = "Toglaka Patrol Cutter";
			$this->occurence = "common";		
		$this->unofficial = true;
        $this->agile = true;
        $this->canvasSize = 65;
	    $this->isd = 1960;

	    $this->notes = 'Atmospheric capable';
        
        $this->forwardDefense = 12;
        $this->sideDefense = 10;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
        
        $this->addPrimarySystem(0, new Reactor(2, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 2, 4));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 2));
        $this->addPrimarySystem(4, new Hangar(2, 2, 1));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 8, 0, 3, 4));        
        

		$this->addFrontSystem(7, new EWLightGaussCannon(3, 6, 3, 300, 60));
		$this->addFrontSystem(8, new EWLightGaussCannon(3, 6, 3, 300, 60));
		$this->addFrontSystem(9, new LightParticleBeamShip(1, 2, 1, 270, 90));
		$this->addFrontSystem(10, new LightParticleBeamShip(1, 2, 1, 270, 90));
        $this->addFrontSystem(11, new Thruster(2, 10, 0, 3, 1));
	    
		$this->addAftSystem(12, new LightParticleBeamShip(1, 2, 1, 60, 300));
        $this->addAftSystem(13, new Thruster(2, 8, 0, 3, 2));    
        $this->addAftSystem(14, new Thruster(2, 8, 0, 3, 2));    
       
        $this->addPrimarySystem(16, new Structure(3, 33));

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
			7 => "Light Gauss Cannon",
			9 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			7 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
