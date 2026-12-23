<?php declare(strict_types=1);
class BrixadiiDestroyerEscort extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Nexus Brixadii Clans (early)";
        $this->phpclass = "BrixadiiDestroyerEscort";
        $this->imagePath = "img/ships/Nexus/brixadii_battle_destroyer.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Oxendii Destroyer Escort";
			$this->variantOf = "Draxen Battle Destroyer";
			$this->occurence = "common";
			$this->unofficial = true;
        $this->isd = 2057;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;
         
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 10, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 5, 5));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
        $this->addPrimarySystem(5, new Thruster(3, 7, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(3, 7, 0, 3, 3));
        $this->addPrimarySystem(7, new Thruster(3, 7, 0, 3, 4));
        $this->addPrimarySystem(8, new Thruster(3, 7, 0, 3, 4));
      
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 180, 60));
        $this->addFrontSystem(12, new NexusParticleBolter(3, 6, 2, 240, 60));
		$this->addFrontSystem(13, new NexusKineticBoxLauncher(0, 4, 0, 240, 60));
        $this->addFrontSystem(14, new NexusParticleBolter(3, 6, 2, 270, 90));
		$this->addFrontSystem(15, new NexusKineticBoxLauncher(0, 4, 0, 300, 120));
        $this->addFrontSystem(16, new NexusParticleBolter(3, 6, 2, 300, 120));
		$this->addFrontSystem(17, new LightParticleBeamShip(2, 2, 1, 300, 180));
                
        $this->addAftSystem(18, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(19, new Thruster(3, 14, 0, 4, 2));
		$this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 120, 360));
		$this->addAftSystem(21, new NexusParticleBolter(3, 6, 2, 180, 360));
		$this->addAftSystem(22, new NexusParticleBolter(3, 6, 2, 0, 180));
		$this->addAftSystem(23, new LightParticleBeamShip(2, 2, 1, 0, 240));
		$this->addAftSystem(24, new NexusChaffLauncher(2, 2, 1, 0, 360));
		$this->addAftSystem(25, new NexusChaffLauncher(2, 2, 1, 0, 360));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 3, 50));
        $this->addAftSystem(27, new Structure( 3, 45));
        $this->addPrimarySystem(29, new Structure( 4, 40));

        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
                    11 => "Thruster",
                    13 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    7 => "Light Particle Beam",
                    10 => "Particle Bolter",
					12 => "Kinetic Box Launcher",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					7 => "Chaff Launcher",
					9 => "Light Particle Beam",
					11 => "Particle Bolter",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
