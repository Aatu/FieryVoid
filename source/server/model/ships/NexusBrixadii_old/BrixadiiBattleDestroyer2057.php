<?php declare(strict_types=1);
class BrixadiiBattleDestroyer2057 extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 440;
        $this->faction = "Nexus Brixadii Clans (early)";
        $this->phpclass = "BrixadiiBattleDestroyer2057";
        $this->imagePath = "img/ships/Nexus/brixadii_battle_destroyer.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Draxen Battle Destroyer (2057)";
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
    	$this->addFrontSystem(11, new HvyParticleProjector(3, 8, 4, 240, 0));
        $this->addFrontSystem(12, new HvyParticleProjector(3, 8, 4, 0, 120));
        $this->addFrontSystem(13, new NexusParticleBolter(2, 6, 2, 240, 60));
        $this->addFrontSystem(14, new NexusParticleBolter(2, 6, 2, 300, 120));
		$this->addFrontSystem(15, new NexusKineticBoxLauncher(0, 4, 0, 300, 60));
                
        $this->addAftSystem(16, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(18, new LightParticleBeamShip(1, 2, 1, 180, 360));
        $this->addAftSystem(19, new NexusParticleBolter(2, 6, 2, 180, 360));
        $this->addAftSystem(20, new NexusParticleBolter(2, 6, 2, 0, 180));
        $this->addAftSystem(21, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addAftSystem(22, new NexusChaffLauncher(2, 2, 1, 0, 360));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 3, 50));
        $this->addAftSystem(24, new Structure( 3, 45));
        $this->addPrimarySystem(26, new Structure( 4, 40));
        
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
                    7 => "Particle Bolter",
                    10 => "Heavy Particle Projector",
					12 => "Kinetic Box Launcher",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					7 => "Chaff Launcher",
					9 => "Particle Bolter",
					11 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
