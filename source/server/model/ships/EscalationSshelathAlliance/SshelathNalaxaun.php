<?php declare(strict_types=1);
class SshelathNalaxaun extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 365;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathNalaxaun";
        $this->imagePath = "img/ships/EscalationWars/SshelathAraunax.png";
        $this->shipClass = "Nalaxaun Heavy Frigate";
			$this->variantOf = "Araunax Attack Frigate";
			$this->occurence = "uncommon";		
		$this->unofficial = true;
        $this->canvasSize = 60;
	    $this->isd = 1983;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 50;
        
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(4, 1, 1));
        $this->addPrimarySystem(5, new Thruster(2, 13, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(2, 13, 0, 4, 4));        
        
		$this->addFrontSystem(7, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(9, new EWElectronPolarizer(3, 8, 5, 300, 360));
		$this->addFrontSystem(10, new EWElectronPolarizer(3, 8, 5, 0, 60));
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 4, 1));
	    
		$this->addAftSystem(13, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 90, 270));
        $this->addAftSystem(15, new Thruster(3, 14, 0, 5, 2));    
        $this->addAftSystem(16, new Thruster(3, 14, 0, 5, 2));    
       
        $this->addPrimarySystem(18, new Structure(4, 60));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Scanner",
			14 => "Engine",
			16 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			3 => "Thruster",
			7 => "Electron Polarizer",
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
