<?php declare(strict_types=1);
class SshelathVahskalRefitRail extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 175;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathVahskalRefitRail";
        $this->imagePath = "img/ships/EscalationWars/SshelathVahskal.png";
        $this->shipClass = "Vahskal Patrol Carrier (1944 Refit)";
			$this->variantOf = "Vahskal Patrol Carrier";
			$this->occurence = "common";		
		$this->unofficial = true;
        $this->canvasSize = 85;
	    $this->isd = 1944;
		
	    $this->notes = 'Antiquated Sensors (cannot be boosted)';
        $this->fighters = array("normal"=>12);
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
        
        $this->addPrimarySystem(0, new Reactor(3, 7, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 5, 0, 0));
        $this->addPrimarySystem(2, new AntiquatedScanner(3, 7, 2, 3));
        $this->addPrimarySystem(3, new Engine(3, 7, 0, 4, 1));
        $this->addPrimarySystem(4, new Hangar(2, 2, 1));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 8, 0, 3, 4));   
		$this->addPrimarySystem(7, new FighterRail(3, 3, 3, 0, 'normal'));
		$this->addPrimarySystem(8, new FighterRail(3, 3, 3, 0, 'normal'));
		$this->addPrimarySystem(9, new FighterRail(3, 3, 3, 0, 'normal'));
		$this->addPrimarySystem(10, new FighterRail(3, 3, 3, 0, 'normal'));
        
		$this->addFrontSystem(11, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addFrontSystem(12, new LightParticleBeamShip(1, 2, 1, 300, 120));
		$this->addFrontSystem(13, new LightLaser(1, 4, 3, 270, 90));
        $this->addFrontSystem(14, new Thruster(2, 6, 0, 1, 1));
        $this->addFrontSystem(15, new Thruster(2, 6, 0, 1, 1));
	    
		$this->addAftSystem(16, new LightParticleBeamShip(1, 2, 1, 120, 300));
		$this->addAftSystem(17, new LightParticleBeamShip(1, 2, 1, 60, 240));
        $this->addAftSystem(18, new Thruster(2, 12, 0, 4, 2));    
       
        $this->addPrimarySystem(20, new Structure(3, 52));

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
			5 => "Thruster",
			6 => "Light Laser",
			9 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			10 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
