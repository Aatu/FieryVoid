<?php declare(strict_types=1);
class SshelathSkonnaRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 275;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathSkonnaRefit";
        $this->imagePath = "img/ships/EscalationWars/SshelathSkonna.png";
        $this->shipClass = "Skonna Corvette (1944 Refit)";
			$this->variantOf = "Skonna Corvette";
			$this->occurence = "common";		
		$this->unofficial = true;
        $this->agile = true;
        $this->canvasSize = 80;
	    $this->isd = 1944;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 11;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
        
        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(2, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 3, 4));
        $this->addPrimarySystem(3, new Engine(3, 10, 0, 6, 2));
        $this->addPrimarySystem(4, new Hangar(2, 1, 1));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 2, 3));
        $this->addPrimarySystem(6, new Thruster(2, 10, 0, 2, 4));   
        
		$this->addFrontSystem(7, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addFrontSystem(8, new LightParticleBeamShip(1, 2, 1, 300, 120));
		$this->addFrontSystem(9, new NexusLightLaserCutter(2, 4, 3, 240, 360));
		$this->addFrontSystem(10, new NexusLightLaserCutter(2, 4, 3, 0, 120));
		$this->addFrontSystem(11, new Railgun(2, 9, 6, 240, 120));
        $this->addFrontSystem(12, new Thruster(2, 10, 0, 3, 1));
	    
		$this->addAftSystem(13, new LightParticleBeamShip(1, 2, 1, 120, 300));
		$this->addAftSystem(14, new LightParticleBeamShip(1, 2, 1, 60, 240));
		$this->addAftSystem(15, new NexusLightLaserCutter(2, 4, 3, 90, 270));
        $this->addAftSystem(16, new Thruster(4, 9, 0, 3, 2));    
        $this->addAftSystem(17, new Thruster(4, 9, 0, 3, 2));    
       
        $this->addPrimarySystem(19, new Structure(3, 32));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Thruster",
			13 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			3 => "Thruster",
			6 => "Railgun",
			8 => "Light Particle Beam",
			10 => "Light Laser Cutter",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			7 => "Light Laser Cutter",
			9 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
