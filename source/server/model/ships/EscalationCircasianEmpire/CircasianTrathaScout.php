<?php declare(strict_types=1);
class CircasianTrathaScout extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 350;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianTrathaScout";
        $this->imagePath = "img/ships/EscalationWars/CircasianTratha.png";
        $this->shipClass = "Tratha Scout Cruiser";
			$this->variantOf = "Eltesa Light Cruiser";
			$this->occurence = "rare";		
        $this->shipSizeClass = 3;
		$this->canvasSize = 150; //img has 200px per side
		$this->unofficial = true;

		$this->isd = 1966;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 4));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(4, 15, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(3, 4, 2));
		$this->addPrimarySystem(5, new JumpEngine(4, 10, 3, 36));
   
        $this->addFrontSystem(6, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(8, new LightPlasma(2, 4, 2, 240, 60));
        $this->addFrontSystem(9, new EWRocketLauncher(3, 4, 1, 300, 60));
        $this->addFrontSystem(10, new EWRocketLauncher(3, 4, 1, 300, 60));
        $this->addFrontSystem(11, new LightPlasma(2, 4, 2, 300, 120));

        $this->addAftSystem(12, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(2, 9, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(2, 9, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 2, 2));
		$this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 300));
		$this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 60, 180));

		$this->addLeftSystem(18, new LightParticleBeamShip(1, 2, 1, 240, 120));
		$this->addLeftSystem(19, new LightParticleBeamShip(1, 2, 1, 60, 300));
        $this->addLeftSystem(20, new CargoBay(1, 12));
        $this->addLeftSystem(21, new Thruster(2, 11, 0, 4, 3));

		$this->addRightSystem(22, new LightParticleBeamShip(1, 2, 1, 240, 120));
		$this->addRightSystem(23, new LightParticleBeamShip(1, 2, 1, 60, 300));
        $this->addRightSystem(24, new CargoBay(1, 12));
        $this->addRightSystem(25, new Thruster(2, 11, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure(3, 30));
        $this->addAftSystem(27, new Structure(3, 32));
        $this->addLeftSystem(28, new Structure(3, 34));
        $this->addRightSystem(29, new Structure(3, 34));
        $this->addPrimarySystem(31, new Structure(4, 30));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Jump Engine",
					13 => "ELINT Scanner",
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
					8 => "Cargo Bay",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Cargo Bay",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
