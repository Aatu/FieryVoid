<?php
class BrixadiiWarshipEscort extends BaseShipNoAft{
    
    function __construct($id, $userid, $name,  $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 555;
		$this->faction = "Nexus Brixadii Clans";
        $this->phpclass = "BrixadiiWarshipEscort";
        $this->imagePath = "img/ships/Nexus/brixadii_warship.png";
			$this->canvasSize = 165; //img has 200px per side
        $this->shipClass = "Ostrex Warship Escort";
			$this->variantOf = "Kraxen Warship (2108)";
			$this->occurence = "uncommon";
			$this->limited = 10;
		$this->unofficial = true;
		$this->isd = 2108;
         
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 10;
         
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(2, 4, 4));
		$this->addPrimarySystem(5, new NexusChaffLauncher(2, 2, 1, 0, 360));
		$this->addPrimarySystem(6, new NexusChaffLauncher(2, 2, 1, 0, 360));
		$this->addAftSystem(7, new Thruster(4, 15, 0, 5, 2));
		$this->addAftSystem(8, new Thruster(4, 15, 0, 5, 2));

        $this->addFrontSystem(9, new Thruster(3, 14, 0, 5, 1));
        $this->addFrontSystem(10, new Thruster(3, 14, 0, 5, 1));
		$this->addFrontSystem(11, new EnergyPulsar(3, 6, 3, 240, 60));
		$this->addFrontSystem(12, new EnergyPulsar(3, 6, 3, 240, 60));
		$this->addFrontSystem(13, new ScatterPulsar(2, 4, 2, 270, 90));
		$this->addFrontSystem(14, new ScatterPulsar(2, 4, 2, 270, 90));
		$this->addFrontSystem(15, new EnergyPulsar(3, 6, 3, 300, 120));
		$this->addFrontSystem(16, new EnergyPulsar(3, 6, 3, 300, 120));
        
		$this->addLeftSystem(17, new Thruster(3, 10, 0, 4, 3));
		$this->addLeftSystem(18, new Thruster(3, 10, 0, 4, 3));
		$this->addLeftSystem(19, new NexusAntifighterLauncher(1, 6, 0, 0, 360));
		$this->addLeftSystem(20, new ScatterPulsar(2, 4, 2, 180, 360));
		$this->addLeftSystem(21, new ScatterPulsar(2, 4, 2, 180, 360));
		$this->addLeftSystem(22, new EnergyPulsar(3, 6, 3, 180, 360));
		$this->addLeftSystem(23, new NexusChaffLauncher(1, 2, 1, 180, 360));
		$this->addLeftSystem(24, new AegisSensorPod(0, 0, 0, 0, 360, 3));
		
		$this->addRightSystem(25, new Thruster(3, 10, 0, 4, 4));
		$this->addRightSystem(26, new Thruster(3, 10, 0, 4, 4));
		$this->addRightSystem(27, new NexusAntifighterLauncher(1, 6, 0, 0, 180));
		$this->addRightSystem(28, new ScatterPulsar(2, 4, 2, 0, 180));
		$this->addRightSystem(29, new ScatterPulsar(2, 4, 2, 0, 180));
		$this->addRightSystem(30, new EnergyPulsar(3, 6, 3, 0, 180));
		$this->addRightSystem(31, new NexusChaffLauncher(1, 2, 1, 0, 180));
		$this->addRightSystem(32, new AegisSensorPod(0, 0, 0, 0, 360, 3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(33, new Structure( 5, 55));
        $this->addLeftSystem(34, new Structure( 4, 60));
        $this->addRightSystem(35, new Structure( 4, 60));
        $this->addPrimarySystem(37, new Structure( 5, 44));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "Chaff Launcher",
                    12 => "2:Thruster",
					14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
					8 => "Energy Pulsar",
					10 => "Scatter Pulsar",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
					5 => "Aegis Sensor Pod",
					7 => "Scatter Pulsar",
					9 => "Energy Pulsar",
					10 => "Chaff Launcher",
					11 => "Anti-fighter Launcher",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    3 => "Thruster",
					5 => "Aegis Sensor Pod",
					7 => "Scatter Pulsar",
					9 => "Energy Pulsar",
					10 => "Chaff Launcher",
					11 => "Anti-fighter Launcher",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>