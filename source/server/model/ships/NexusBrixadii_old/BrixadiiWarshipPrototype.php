<?php declare(strict_types=1);
class BrixadiiWarshipPrototype extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 470;
		$this->faction = "Nexus Brixadii Clans (early)";
        $this->phpclass = "BrixadiiWarshipPrototype";
        $this->imagePath = "img/ships/Nexus/brixadii_warship.png";
			$this->canvasSize = 165; //img has 200px per side
        $this->shipClass = "Kraxen Warship Prototype";
			$this->variantOf = "Kraxen Warship";
			$this->occurence = "unique";		
		$this->unofficial = true;
		$this->isd = 2053;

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
        $this->addPrimarySystem(2, new Scanner(4, 16, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(2, 4, 4));
		$this->addAftSystem(5, new JumpEngine(4, 12, 5, 40));
		$this->addAftSystem(6, new Thruster(4, 15, 0, 5, 2));
		$this->addAftSystem(7, new Thruster(4, 15, 0, 5, 2));

        $this->addFrontSystem(8, new Thruster(3, 14, 0, 5, 1));
        $this->addFrontSystem(9, new Thruster(3, 14, 0, 5, 1));
		$this->addFrontSystem(10, new NexusParticleBolter(3, 6, 2, 240, 60));
		$this->addFrontSystem(11, new NexusParticleBolter(3, 6, 2, 300, 120));
		$this->addFrontSystem(12, new HvyParticleProjector(3, 8, 4, 300, 60));
        
		$this->addLeftSystem(13, new Thruster(3, 10, 0, 4, 3));
		$this->addLeftSystem(14, new Thruster(3, 10, 0, 4, 3));
		$this->addLeftSystem(15, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(16, new NexusParticleBolter(2, 6, 2, 180, 360));
		$this->addLeftSystem(17, new HvyParticleProjector(3, 8, 4, 240, 360));

		$this->addRightSystem(18, new Thruster(3, 10, 0, 4, 4));
		$this->addRightSystem(19, new Thruster(3, 10, 0, 4, 4));
		$this->addRightSystem(20, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(21, new NexusParticleBolter(2, 6, 2, 0, 180));
		$this->addRightSystem(22, new HvyParticleProjector(3, 8, 4, 0, 120));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 55));
        $this->addLeftSystem(24, new Structure( 4, 60));
        $this->addRightSystem(25, new Structure( 4, 60));
        $this->addPrimarySystem(27, new Structure( 5, 44));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "2:Jump Engine",
                    12 => "2:Thruster",
					14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
					8 => "Heavy Particle Projector",
					10 => "Particle Bolter",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					6 => "Heavy Particle Projector",
					7 => "Light Particle Beam",
					9 => "Particle Bolter",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    4 => "Thruster",
					6 => "Heavy Particle Projector",
					7 => "Light Particle Beam",
					9 => "Particle Bolter",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>