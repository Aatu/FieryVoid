<?php declare(strict_types=1);
class CircasianRollanBeta extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 350;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianRollanBeta";
        $this->imagePath = "img/ships/EscalationWars/CircasianRollan.png";
        $this->shipClass = "Rollan Heavy Cruiser (1930 Refit)";
			$this->variantOf = "Rollan Heavy Cruiser";
			$this->occurence = "common";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;
		$this->limited = 33;

		$this->isd = 1930;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 13, 0, 6, 4));
		$this->addPrimarySystem(4, new Hangar(3, 3, 3));
   
        $this->addFrontSystem(5, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(6, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(7, new EWRocketLauncher(2, 4, 1, 240, 360));
        $this->addFrontSystem(8, new EWRocketLauncher(2, 4, 1, 0, 120));
		$this->addFrontSystem(9, new LightLaser(2, 4, 3, 300, 60));
		$this->addFrontSystem(10, new LightLaser(2, 4, 3, 300, 60));
		$this->addFrontSystem(11, new EWDualRocketLauncher(3, 6, 2, 270, 90));
		$this->addFrontSystem(12, new LightParticleBeamShip(1, 2, 1, 240, 360));
		$this->addFrontSystem(13, new LightParticleBeamShip(1, 2, 1, 0, 120));

        $this->addAftSystem(14, new Thruster(1, 8, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(1, 8, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(2, 15, 0, 4, 2));
        $this->addAftSystem(17, new LightLaser(1, 4, 3, 90, 270));
        $this->addAftSystem(18, new LightLaser(1, 4, 3, 90, 270));
        $this->addAftSystem(19, new LightParticleCannon(3, 6, 5, 180, 240));
        $this->addAftSystem(20, new LightParticleCannon(3, 6, 5, 120, 180));

        $this->addLeftSystem(21, new EWRocketLauncher(2, 4, 1, 240, 360));
        $this->addLeftSystem(22, new LightParticleCannon(3, 6, 5, 300, 360));
        $this->addLeftSystem(23, new Thruster(2, 13, 0, 3, 3));
		$this->addLeftSystem(24, new LightParticleBeamShip(1, 2, 1, 180, 300));
		
        $this->addRightSystem(25, new EWRocketLauncher(2, 4, 1, 0, 120));
        $this->addRightSystem(26, new LightParticleCannon(3, 6, 5, 0, 60));
        $this->addRightSystem(27, new Thruster(2, 13, 0, 3, 4));
		$this->addRightSystem(28, new LightParticleBeamShip(1, 2, 1, 60, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure(3, 32));
        $this->addAftSystem(30, new Structure(3, 30));
        $this->addLeftSystem(31, new Structure(3, 34));
        $this->addRightSystem(32, new Structure(3, 34));
        $this->addPrimarySystem(34, new Structure(3, 30));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Light Laser",
					8 => "Rocket Launcher",
					10 => "Dual Rocket Launcher",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Light Particle Cannon",
					11 => "Light Laser",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Light Particle Cannon",
					10 => "Rocket Launcher",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Light Particle Cannon",
					10 => "Rocket Launcher",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
