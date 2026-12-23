<?php declare(strict_types=1);
class SshelathTrulvaka extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 175;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathTrulvaka";
        $this->imagePath = "img/ships/EscalationWars/SshelathTrovalta.png";
        $this->shipClass = "Trulvaka Attack Frigate";
			$this->variantOf = "Trovalta Frigate";
			$this->occurence = "common";		
		$this->unofficial = true;
        $this->canvasSize = 90;
	    $this->isd = 1928;

	    $this->notes = 'Mst-as Faction';
	    $this->notes .= '<br>Atmospheric capable';
	    $this->notes .= '<br>Antiquated Sensors (cannot be boosted)';
        
        $this->forwardDefense = 12;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new AntiquatedScanner(3, 7, 2, 3));
        $this->addPrimarySystem(3, new Hangar(3, 1, 1));
        $this->addPrimarySystem(4, new Thruster(2, 10, 0, 2, 3));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 2, 4));        

		$this->addFrontSystem(6, new EWDefenseLaser(1, 2, 1, 180, 60));
		$this->addFrontSystem(7, new EWEarlyRailgun(2, 9, 6, 270, 90));
		$this->addFrontSystem(8, new EWDefenseLaser(1, 2, 1, 300, 180));
        $this->addFrontSystem(9, new Thruster(1, 4, 0, 1, 1));
        $this->addFrontSystem(10, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(1, 4, 0, 1, 1));
	    
		$this->addAftSystem(12, new EWDefenseLaser(1, 2, 1, 60, 300));
        $this->addAftSystem(13, new Engine(2, 11, 0, 8, 2));
        $this->addAftSystem(14, new Thruster(2, 12, 0, 8, 2));    
       
        $this->addPrimarySystem(16, new Structure(2, 32));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Thruster",
			12 => "Scanner",
			15 => "Hangar",
			18 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			7 => "Early Railgun",
			9 => "Defense Laser",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			7 => "Defense Laser",
			9 => "Engine",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
