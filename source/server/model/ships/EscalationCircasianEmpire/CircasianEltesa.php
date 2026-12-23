<?php declare(strict_types=1);
class CircasianEltesa extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 375;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianEltesa";
        $this->imagePath = "img/ships/EscalationWars/CircasianTratha.png";
        $this->shipClass = "Eltesa Light Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 150; //img has 200px per side
		$this->unofficial = true;

		$this->isd = 1960;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(3, 2, 2));
   
        $this->addFrontSystem(5, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(7, new LightPlasma(2, 4, 2, 240, 60));
        $this->addFrontSystem(8, new EWRocketLauncher(3, 4, 1, 300, 60));
        $this->addFrontSystem(9, new EWRocketLauncher(3, 4, 1, 300, 60));
        $this->addFrontSystem(10, new LightPlasma(2, 4, 2, 300, 120));

        $this->addAftSystem(11, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(12, new Thruster(2, 9, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(2, 9, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(2, 6, 0, 2, 2));
		$this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 180, 300));
		$this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 60, 180));

		$this->addLeftSystem(17, new LightParticleBeamShip(1, 2, 1, 240, 120));
		$this->addLeftSystem(18, new LightParticleBeamShip(1, 2, 1, 60, 300));
        $this->addLeftSystem(19, new ParticleCannon(3, 8, 7, 300, 360));
        $this->addLeftSystem(20, new Thruster(2, 11, 0, 4, 3));

		$this->addRightSystem(21, new LightParticleBeamShip(1, 2, 1, 240, 120));
		$this->addRightSystem(22, new LightParticleBeamShip(1, 2, 1, 60, 300));
        $this->addRightSystem(23, new ParticleCannon(3, 8, 7, 0, 60));
        $this->addRightSystem(24, new Thruster(2, 11, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure(3, 30));
        $this->addAftSystem(26, new Structure(3, 32));
        $this->addLeftSystem(27, new Structure(3, 34));
        $this->addRightSystem(28, new Structure(3, 34));
        $this->addPrimarySystem(30, new Structure(4, 30));
		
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
					9 => "Light Plasma Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					7 => "Thruster",
					10 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Particle Cannon",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Particle Cannon",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
