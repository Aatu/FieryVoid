<?php declare(strict_types=1);
class SshelathAraunax extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 325;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathAraunax";
        $this->imagePath = "img/ships/EscalationWars/SshelathAraunax.png";
        $this->shipClass = "Araunax Attack Frigate";
		$this->unofficial = true;
        $this->canvasSize = 60;
	    $this->isd = 1956;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
        
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(4, 1, 1));
        $this->addPrimarySystem(5, new Thruster(2, 13, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(2, 13, 0, 4, 4));        

		$this->addFrontSystem(7, new EWLightGaussCannon(2, 6, 3, 270, 90));
		$this->addFrontSystem(8, new LightLaser(3, 4, 3, 240, 360));
		$this->addFrontSystem(9, new LightLaser(3, 4, 3, 240, 360));
		$this->addFrontSystem(10, new LightLaser(3, 4, 3, 0, 120));
		$this->addFrontSystem(11, new LightLaser(3, 4, 3, 0, 120));
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(13, new Thruster(3, 8, 0, 4, 1));
	    
		$this->addAftSystem(14, new EWLightGaussCannon(2, 6, 3, 90, 270));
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
			7 => "Light Laser",
			9 => "Light Gauss Cannon",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Light Gauss Cannon",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
