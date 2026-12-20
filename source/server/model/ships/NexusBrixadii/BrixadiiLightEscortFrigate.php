<?php declare(strict_types=1);
class BrixadiiLightEscortFrigate extends MediumShip{
    /*Brixadii Light Escort Frigate, initial deployment 2108 (Nexus) */
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 395;
        $this->faction = "Nexus Brixadii Clans";
        $this->phpclass = "BrixadiiLightEscortFrigate";
        $this->imagePath = "img/ships/Nexus/brixadii_light_escort.png";
			$this->canvasSize = 100; //img has 100px per side
        $this->shipClass = "Ostren Light Escort Frigate (2108)";
			$this->variantOf = "Kren'ix Pursuit Frigate (2108)";
			$this->occurence = "common";
		$this->unofficial = true;
       	$this->isd = 2108;
		
		$this->agile = true;
		$this->forwardDefense = 10;
		$this->sideDefense = 12;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14*5;

		$this->addPrimarySystem(new Reactor(4, 9, 0, 0));
		$this->addPrimarySystem(new CnC(4, 8, 0, 0));
		$this->addPrimarySystem(new Scanner(3, 10, 4, 5));
		$this->addPrimarySystem(new Engine(4, 9, 0, 10, 3));
		$this->addPrimarySystem(new Hangar(1, 2, 2));
		$this->addPrimarySystem(new Thruster(2, 7, 0, 3, 3));
		$this->addPrimarySystem(new Thruster(2, 7, 0, 3, 3));
		$this->addPrimarySystem(new Thruster(2, 7, 0, 3, 4));
		$this->addPrimarySystem(new Thruster(2, 7, 0, 3, 4));
      
        $this->addFrontSystem(new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(new ScatterPulsar(2, 4, 2, 180, 60));
		$this->addFrontSystem(new LightBolter(3, 6, 2, 240, 60));
		$this->addFrontSystem(new NexusAntifighterLauncher(0, 4, 0, 240, 60));
		$this->addFrontSystem(new ScatterPulsar(2, 4, 2, 270, 90));
		$this->addFrontSystem(new NexusAntifighterLauncher(0, 4, 0, 300, 120));
		$this->addFrontSystem(new LightBolter(1, 6, 2, 300, 120));
		$this->addFrontSystem(new ScatterPulsar(2, 4, 2, 300, 180));
		
		$this->addAftSystem(new Thruster(3, 14, 0, 5, 2));
        $this->addAftSystem(new Thruster(3, 14, 0, 5, 2));
        $this->addAftSystem(new ScatterPulsar(2, 4, 2, 120, 360));
        $this->addAftSystem(new ScatterPulsar(2, 4, 2, 0, 240));
		$this->addAftSystem(new NexusChaffLauncher(2, 2, 1, 0, 360));
		
		$this->addPrimarySystem(new Structure(4, 40));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;

		//d20 hit chart
        $this->hitChart = array(
            0=> array(
				9 => "Thruster",
				10 => "Hangar",
				13 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
            ),
            1=> array(
				5 => "Thruster",
				7 => "Anti-fighter Launcher",
				9 => "Light Bolter",
				12 => "Scatter Pulsar",
				17 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				7 => "Thruster",
				9 => "Chaff Launcher",
				11 => "Scatter Pulsar",
				17 => "Structure",
				20 => "Primary",
            ),
        );
    }
}

?>
