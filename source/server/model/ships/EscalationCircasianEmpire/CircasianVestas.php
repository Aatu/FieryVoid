<?php declare(strict_types=1);
class CircasianVestas extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 475;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianVestas";
        $this->imagePath = "img/ships/EscalationWars/CircasianKolanis.png";
        $this->shipClass = "Vestas Command Cruiser";
			$this->variantOf = "Kolanis Cruiser";
			$this->occurence = "rare";
			$this->unofficial = true;
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side

	$this->isd = 1970;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 9, 3));
		$this->addPrimarySystem(4, new Hangar(4, 4, 1));
   
        $this->addFrontSystem(5, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(2, 10, 0, 3, 1));
		$this->addFrontSystem(7, new EWRocketLauncher(3, 4, 1, 300, 60));
		$this->addFrontSystem(8, new EWRocketLauncher(3, 4, 1, 300, 60));
        $this->addFrontSystem(9, new LightParticleBeamShip(1, 2, 1, 240, 360));
        $this->addFrontSystem(10, new LightParticleBeamShip(1, 2, 1, 0, 120));
		$this->addFrontSystem(11, new LightParticleCannon(2, 6, 5, 240, 60));
		$this->addFrontSystem(12, new LightParticleCannon(2, 6, 5, 300, 120));

        $this->addAftSystem(13, new Thruster(2, 12, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(2, 12, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(2, 12, 0, 3, 2));

		$this->addLeftSystem(16, new LightParticleBeamShip(1, 2, 1, 240, 360));
		$this->addLeftSystem(17, new LightParticleBeamShip(1, 2, 1, 180, 300));
		$this->addLeftSystem(18, new ParticleCannon(3, 8, 7, 300, 360));
		$this->addLeftSystem(19, new ParticleCannon(3, 8, 7, 300, 360));
		$this->addLeftSystem(20, new EWRocketLauncher(3, 4, 1, 240, 360));
		$this->addLeftSystem(21, new EWRocketLauncher(3, 4, 1, 180, 300));
        $this->addLeftSystem(22, new Thruster(2, 15, 0, 4, 3));

		$this->addRightSystem(23, new LightParticleBeamShip(1, 2, 1, 0, 120));
		$this->addRightSystem(24, new LightParticleBeamShip(1, 2, 1, 60, 180));
		$this->addRightSystem(25, new ParticleCannon(3, 8, 7, 0, 60));
		$this->addRightSystem(26, new ParticleCannon(3, 8, 7, 0, 60));
		$this->addRightSystem(27, new EWRocketLauncher(3, 4, 1, 0, 120));
		$this->addRightSystem(28, new EWRocketLauncher(3, 4, 1, 60, 180));
        $this->addRightSystem(29, new Thruster(2, 15, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure(3, 36));
        $this->addAftSystem(31, new Structure(3, 38));
        $this->addLeftSystem(32, new Structure(3, 42));
        $this->addRightSystem(33, new Structure(3, 42));
        $this->addPrimarySystem(35, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					13 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Rocket Launcher",
					9 => "Light Particle Cannon",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					8 => "Thruster",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Particle Cannon",
					8 => "Light Particle Beam",
					11 => "Rocket Launcher",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Particle Cannon",
					8 => "Light Particle Beam",
					11 => "Rocket Launcher",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
