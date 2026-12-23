<?php declare(strict_types=1);
class SshelathSkavna extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 350;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathSkavna";
        $this->imagePath = "img/ships/EscalationWars/SshelathSkavna.png";
        $this->shipClass = "Skavna Torpedo Frigate";
		$this->unofficial = true;
        $this->canvasSize = 90;
	    $this->isd = 1978;

	    $this->notes = 'Atmospheric capable';
        
        $this->forwardDefense = 13;
        $this->sideDefense = 11;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
        
        $this->addPrimarySystem(0, new Reactor(4, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
        $this->addPrimarySystem(3, new Hangar(4, 1, 1));
        $this->addPrimarySystem(4, new Engine(4, 11, 0, 10, 2));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(2, 10, 0, 4, 4));        

		$this->addFrontSystem(7, new EWGatlingLaser(2, 7, 4, 240, 60));
        $this->addFrontSystem(8, new EWEMTorpedo(3, 6, 5, 300, 60));
        $this->addFrontSystem(9, new EWEMTorpedo(3, 6, 5, 300, 60));
		$this->addFrontSystem(10, new EWGatlingLaser(2, 7, 4, 300, 120));
        $this->addFrontSystem(11, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(12, new Thruster(2, 8, 0, 2, 1));
	    
		$this->addAftSystem(13, new NexusLightLaserCutter(2, 4, 3, 180, 300));
		$this->addAftSystem(14, new NexusLightLaserCutter(2, 4, 3, 60, 180));
        $this->addAftSystem(15, new Thruster(3, 15, 0, 10, 2));    
       
        $this->addPrimarySystem(17, new Structure(4, 42));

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
			4 => "Thruster",
			6 => "EM Torpedo",
			8 => "Gatling Laser",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			9 => "Light Laser Cutter",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
