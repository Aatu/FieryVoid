<?php declare(strict_types=1);
class BrixadiiPursuitFrigate2108 extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 380;
        $this->faction = "Nexus Brixadii Clans";
        $this->phpclass = "BrixadiiPursuitFrigate2108";
        $this->imagePath = "img/ships/Nexus/brixadii_pursuit_frigate.png";
			$this->canvasSize = 100; //img has 200px per side
        $this->shipClass = "Kren'ix Pursuit Frigate (2108)";
		$this->unofficial = true;
   		$this->isd = 2108;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 12;
        
		$this->agile = true;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14*5;
         
        $this->addPrimarySystem(0, new Reactor(4, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 4, 5));
        $this->addPrimarySystem(3, new Engine(4, 9, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
        $this->addPrimarySystem(5, new Thruster(2, 7, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 7, 0, 3, 3));
        $this->addPrimarySystem(7, new Thruster(2, 7, 0, 3, 4));
        $this->addPrimarySystem(8, new Thruster(2, 7, 0, 3, 4));
      
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(11, new ScatterPulsar(2, 4, 2, 240, 60));
		$this->addFrontSystem(12, new EnergyPulsar(2, 6, 3, 300, 60));
		$this->addFrontSystem(13, new HvyParticleProjector(3, 8, 4, 300, 60));
		$this->addFrontSystem(14, new EnergyPulsar(2, 6, 3, 300, 60));
		$this->addFrontSystem(15, new ScatterPulsar(2, 4, 2, 300, 120));
		$this->addFrontSystem(16, new NexusKineticBoxLauncher(0, 4, 0, 300, 60));
                
        $this->addAftSystem(17, new Thruster(3, 14, 0, 5, 2));
        $this->addAftSystem(18, new Thruster(3, 14, 0, 5, 2));
        $this->addAftSystem(19, new ScatterPulsar(1, 4, 2, 120, 360));
        $this->addAftSystem(20, new ScatterPulsar(1, 4, 2, 0, 240));
		$this->addAftSystem(21, new NexusChaffLauncher(2, 2, 1, 0, 360));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(23, new Structure( 4, 40));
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
                    4 => "Thruster",
					6 => "Kinetic Box Launcher",
                    8 => "Energy Pulsar",
					10 => "Scatter Pulsar",
					12 => "Heavy Particle Projector",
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
