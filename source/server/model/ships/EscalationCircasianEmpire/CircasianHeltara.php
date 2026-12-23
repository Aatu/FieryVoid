<?php declare(strict_types=1);
class CircasianHeltara extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianHeltara";
        $this->imagePath = "img/ships/EscalationWars/CircasianKolanis.png";
        $this->shipClass = "Heltara Siege Cruiser";
			$this->variantOf = "Kolanis Cruiser";
			$this->occurence = "rare";
			$this->unofficial = true;
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side

	$this->isd = 1972;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 15, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 15, 5, 8));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 9, 3));
		$this->addPrimarySystem(4, new Hangar(4, 4, 1));
   
        $this->addFrontSystem(5, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(7, new EWHeavyRocketLauncher(3, 6, 2, 300, 60));
        $this->addFrontSystem(8, new EWHeavyRocketLauncher(3, 6, 2, 300, 60));

        $this->addAftSystem(9, new Thruster(2, 12, 0, 3, 2));
        $this->addAftSystem(10, new Thruster(2, 12, 0, 3, 2));
        $this->addAftSystem(11, new Thruster(2, 12, 0, 3, 2));

		$this->addLeftSystem(12, new LightParticleBeamShip(1, 2, 1, 240, 360));
		$this->addLeftSystem(13, new LightParticleBeamShip(1, 2, 1, 180, 300));
		$this->addLeftSystem(14, new HvyParticleCannon(3, 12, 9, 330, 30));
        $this->addLeftSystem(15, new Thruster(2, 15, 0, 4, 3));

		$this->addRightSystem(16, new LightParticleBeamShip(1, 2, 1, 0, 120));
		$this->addRightSystem(17, new LightParticleBeamShip(1, 2, 1, 60, 180));
		$this->addRightSystem(18, new HvyParticleCannon(3, 12, 9, 330, 30));
        $this->addRightSystem(19, new Thruster(2, 15, 0, 4, 4));

        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure(3, 36));
        $this->addAftSystem(21, new Structure(3, 38));
        $this->addLeftSystem(22, new Structure(3, 42));
        $this->addRightSystem(23, new Structure(3, 42));
        $this->addPrimarySystem(25, new Structure(4, 40));
		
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
					5 => "Thruster",
					9 => "Heavy Rocket Launcher",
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
					9 => "Heavy Particle Cannon",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					9 => "Heavy Particle Cannon",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
