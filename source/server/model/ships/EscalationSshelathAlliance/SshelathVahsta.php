<?php declare(strict_types=1);
class SshelathVahsta extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 150;
        $this->faction = "Escalation Wars Support Units";
        $this->phpclass = "SshelathVahsta";
        $this->imagePath = "img/ships/EscalationWars/SshelathVahsta.png";
        $this->shipClass = "Sshel'ath Vahsta Hauler";
		$this->unofficial = true;
        $this->canvasSize = 85;
	    $this->isd = 1932;

	    $this->notes = 'Antiquated Sensors (cannot be boosted)';
        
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
        $this->addPrimarySystem(2, new Scanner(3, 7, 2, 3));
        $this->addPrimarySystem(3, new Engine(3, 7, 0, 4, 1));
        $this->addPrimarySystem(4, new Hangar(2, 2, 1));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 8, 0, 3, 4));   
		$this->addPrimarySystem(7, new CargoBay(1, 14));
		$this->addPrimarySystem(8, new CargoBay(1, 14));
        
		$this->addFrontSystem(9, new EWDefenseLaser(1, 2, 1, 240, 60));
		$this->addFrontSystem(10, new EWDefenseLaser(1, 2, 1, 300, 120));
		$this->addFrontSystem(11, new LightLaser(1, 4, 3, 270, 90));
        $this->addFrontSystem(12, new Thruster(2, 6, 0, 1, 1));
        $this->addFrontSystem(13, new Thruster(2, 6, 0, 1, 1));
	    
		$this->addAftSystem(14, new EWDefenseLaser(1, 2, 1, 120, 300));
		$this->addAftSystem(15, new EWDefenseLaser(1, 2, 1, 60, 240));
        $this->addAftSystem(16, new Thruster(2, 12, 0, 4, 2));    
       
        $this->addPrimarySystem(18, new Structure(3, 40));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			6 => "Thruster",
			10 => "Cargo Bay",
			12 => "Scanner",
			14 => "Engine",
			16 => "Hangar",
			18 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			6 => "Light Laser",
			9 => "Defense Laser",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			10 => "Defense Laser",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
