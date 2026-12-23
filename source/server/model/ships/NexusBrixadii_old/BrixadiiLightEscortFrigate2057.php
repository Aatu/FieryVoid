<?php declare(strict_types=1);
class BrixadiiLightEscortFrigate2057 extends MediumShip{
    /*Brixadii Light Escort Frigate, initial deployment 2108 (Nexus) */
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 330;
        $this->faction = "Nexus Brixadii Clans (early)";
        $this->phpclass = "BrixadiiLightEscortFrigate2057";
        $this->imagePath = "img/ships/Nexus/brixadii_light_escort.png";
			$this->canvasSize = 100; //img has 100px per side
        $this->shipClass = "Ostren Light Escort Frigate";
		$this->variantOf = "Kren'ix Pursuit Frigate";
		$this->occurence = "common";
		$this->unofficial = true;
       	$this->isd = 2056;
		
		$this->agile = true;
		$this->forwardDefense = 10;
		$this->sideDefense = 12;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14*5;

		$this->addPrimarySystem(0, new Reactor(4, 9, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
		$this->addPrimarySystem(2, new Scanner(3, 10, 4, 5));
		$this->addPrimarySystem(3, new Engine(4, 9, 0, 9, 3));
		$this->addPrimarySystem(4, new Hangar(1, 2, 2));
		$this->addPrimarySystem(5, new Thruster(2, 7, 0, 3, 3));
		$this->addPrimarySystem(6, new Thruster(2, 7, 0, 3, 3));
		$this->addPrimarySystem(7, new Thruster(2, 7, 0, 3, 4));
		$this->addPrimarySystem(8, new Thruster(2, 7, 0, 3, 4));
      
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 180, 60));
		$this->addFrontSystem(12, new NexusParticleBolter(2, 6, 2, 240, 60));
		$this->addFrontSystem(13, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(14, new NexusKineticBoxLauncher(0, 4, 0, 240, 60));
		$this->addFrontSystem(15, new NexusKineticBoxLauncher(0, 4, 0, 300, 120));
		$this->addFrontSystem(16, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(17, new NexusParticleBolter(2, 6, 2, 300, 120));
		$this->addFrontSystem(18, new LightParticleBeamShip(2, 2, 1, 300, 180));
		
		$this->addAftSystem(19, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(20, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(21, new LightParticleBeamShip(2, 2, 1, 120, 360));
        $this->addAftSystem(22, new LightParticleBeamShip(2, 2, 1, 0, 240));
		$this->addAftSystem(23, new NexusChaffLauncher(2, 2, 1, 0, 360));
		
		$this->addPrimarySystem(25, new Structure(3, 40));
        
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
				7 => "Kinetic Box Launcher",
				9 => "Particle Bolter",
				12 => "Light Particle Beam",
				17 => "Structure",
				20 => "Primary",
            ),
            2=> array(
				7 => "Thruster",
				9 => "Chaff Launcher",
				11 => "Light Particle Beam",
				17 => "Structure",
				20 => "Primary",
            ),
        );
    }
}

?>
