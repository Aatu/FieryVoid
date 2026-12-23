<?php declare(strict_types=1);
class BrixadiiJumpScout extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 475;
		$this->faction = "Nexus Brixadii Clans (early)";
        $this->phpclass = "BrixadiiJumpScout";
        $this->imagePath = "img/ships/Nexus/brixadii_warship.png";
			$this->canvasSize = 165; //img has 200px per side
        $this->shipClass = "Morgex Jump Scout";
			$this->variantOf = "Kraxen Warship";
			$this->occurence = "common";		
			$this->limited = 10;
		$this->unofficial = true;
		$this->isd = 2060;

	    $this->notes .= '<br>Crude Jump Drive';
		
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
        $this->addPrimarySystem(2, new ELINTScanner(4, 16, 7, 7));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(2, 4, 4));
		$this->addAftSystem(5, new JumpEngine(4, 12, 5, 40));
		$this->addAftSystem(6, new Thruster(4, 15, 0, 5, 2));
		$this->addAftSystem(7, new Thruster(4, 15, 0, 5, 2));

        $this->addFrontSystem(8, new Thruster(3, 14, 0, 5, 1));
        $this->addFrontSystem(9, new Thruster(3, 14, 0, 5, 1));
		$this->addFrontSystem(10, new NexusParticleBolter(3, 6, 2, 240, 60));
		$this->addFrontSystem(11, new NexusParticleBolter(3, 6, 2, 300, 120));
		$this->addFrontSystem(12, new CargoBay(2, 16));
		$this->addFrontSystem(13, new CargoBay(2, 16));
        
		$this->addLeftSystem(14, new Thruster(3, 10, 0, 4, 3));
		$this->addLeftSystem(15, new Thruster(3, 10, 0, 4, 3));
		$this->addLeftSystem(16, new NexusParticleBolter(3, 6, 2, 180, 360));
		$this->addLeftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(18, new NexusChaffLauncher(1, 2, 1, 180, 360));
		$this->addLeftSystem(19, new HvyParticleProjector(3, 8, 4, 240, 360));

		$this->addRightSystem(20, new Thruster(3, 10, 0, 4, 4));
		$this->addRightSystem(21, new Thruster(3, 10, 0, 4, 4));
		$this->addRightSystem(22, new NexusParticleBolter(3, 6, 2, 0, 180));
		$this->addRightSystem(23, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(24, new NexusChaffLauncher(1, 2, 1, 0, 180));
		$this->addRightSystem(25, new HvyParticleProjector(3, 8, 4, 0, 120));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 4, 55));
        $this->addLeftSystem(27, new Structure( 4, 60));
        $this->addRightSystem(28, new Structure( 4, 60));
        $this->addPrimarySystem(30, new Structure( 5, 44));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "2:Jump Engine",
                    12 => "2:Thruster",
					14 => "ELINT Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
					10 => "Cargo Bay",
					12 => "Particle Bolter",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					6 => "Heavy Particle Projector",
					8 => "Light Particle Beam",
                    10 => "Particle Bolter",
					12 => "Chaff Launcher",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    4 => "Thruster",
					6 => "Heavy Particle Projector",
					8 => "Light Particle Beam",
                    10 => "Particle Bolter",
					12 => "Chaff Launcher",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>