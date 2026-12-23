<?php declare(strict_types=1);
class BrixadiiSurveyor2057 extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Nexus Brixadii Clans (early)";
        $this->phpclass = "BrixadiiSurveyor2057";
        $this->imagePath = "img/ships/Nexus/brixadii_surveyor.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Taxilon Surveyor (2057)";
			$this->variantOf = "Taxilon Surveyor";
			$this->occurence = "common";
			$this->limited = 10;
			$this->unofficial = true;
        $this->isd = 2057;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 13;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 8*5;
         
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 10, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(4, 10, 5, 8));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
        $this->addPrimarySystem(5, new Thruster(3, 7, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(3, 7, 0, 3, 3));
        $this->addPrimarySystem(7, new Thruster(3, 7, 0, 3, 4));
        $this->addPrimarySystem(8, new Thruster(3, 7, 0, 3, 4));
      
        $this->addFrontSystem(9, new Thruster(3, 14, 0, 6, 1));
    	$this->addFrontSystem(10, new HvyParticleProjector(3, 8, 4, 240, 0));
        $this->addFrontSystem(11, new HvyParticleProjector(3, 8, 4, 0, 120));
        $this->addFrontSystem(12, new LightParticleBeamShip(1, 2, 1, 180, 60));
        $this->addFrontSystem(13, new LightParticleBeamShip(1, 2, 1, 300, 180));
                
        $this->addAftSystem(14, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(3, 14, 0, 4, 2));
		$this->addAftSystem(16, new NexusChaffLauncher(1, 2, 1, 0, 360));
		$this->addAftSystem(17, new NexusParticleBolter(2, 6, 2, 180, 360));
		$this->addAftSystem(18, new NexusParticleBolter(2, 6, 2, 0, 180));
		$this->addAftSystem(19, new NexusChaffLauncher(1, 2, 1, 0, 360));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 3, 50));
        $this->addAftSystem(21, new Structure( 3, 45));
        $this->addPrimarySystem(23, new Structure( 4, 40));

        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
                    11 => "Thruster",
                    13 => "ELINT Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    8 => "Heavy Particle Projector",
                    10 => "Light Particle Beam",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    7 => "Thruster",
					9 => "Chaff Launcher",
                    11 => "Particle Bolter",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
