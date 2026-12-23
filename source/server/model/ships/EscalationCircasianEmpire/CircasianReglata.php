<?php declare(strict_types=1);
class CircasianReglata extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianReglata";
        $this->imagePath = "img/ships/EscalationWars/CircasianReglata.png";
        $this->shipClass = "Reglata Bombardment Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
		$this->limited = 10;


	$this->isd = 1950;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(3, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 13, 4, 6));
        $this->addPrimarySystem(3, new Engine(3, 13, 0, 8, 4));
		$this->addPrimarySystem(4, new Hangar(3, 2, 2));
		$this->addPrimarySystem(5, new CargoBay(3, 16));
   
        $this->addFrontSystem(6, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(8, new EWRocketLauncher(2, 4, 1, 300, 60));
        $this->addFrontSystem(9, new EWRocketLauncher(2, 4, 1, 300, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 300, 120));

        $this->addAftSystem(12, new LightParticleBeamShip(2, 2, 1, 120, 300));
        $this->addAftSystem(13, new Thruster(2, 9, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(2, 9, 0, 2, 2));
        $this->addAftSystem(15, new EWRocketLauncher(2, 4, 1, 120, 240));
        $this->addAftSystem(16, new Thruster(2, 9, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(2, 9, 0, 2, 2));
        $this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 60, 240));

		$this->addLeftSystem(19, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addLeftSystem(20, new EWDualRocketLauncher(3, 6, 2, 240, 360));
        $this->addLeftSystem(21, new EWHeavyRocketLauncher(3, 6, 2, 240, 360));
        $this->addLeftSystem(22, new EWHeavyRocketLauncher(3, 6, 2, 240, 360));
        $this->addLeftSystem(23, new Thruster(2, 13, 0, 4, 3));
		
		$this->addRightSystem(24, new LightParticleBeamShip(2, 2, 1, 0, 120));
        $this->addRightSystem(25, new EWDualRocketLauncher(3, 6, 2, 0, 120));
        $this->addRightSystem(26, new EWHeavyRocketLauncher(3, 6, 2, 0, 120));
        $this->addRightSystem(27, new EWHeavyRocketLauncher(3, 6, 2, 0, 120));
        $this->addRightSystem(28, new Thruster(2, 13, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure(3, 44));
        $this->addAftSystem(30, new Structure(3, 48));
        $this->addLeftSystem(31, new Structure(3, 36));
        $this->addRightSystem(32, new Structure(3, 36));
        $this->addPrimarySystem(34, new Structure(3, 40));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Cargo Bay",
					12 => "Scanner",
					14 => "Engine",
					16 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Rocket Launcher",
					9 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					7 => "Rocket Launcher",
					9 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Dual Rocket Launcher",
					9 => "Heavy Rocket Launcher",
					10 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Dual Rocket Launcher",
					9 => "Heavy Rocket Launcher",
					10 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
