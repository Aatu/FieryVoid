<?php declare(strict_types=1);
class CircasianDolinarP extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianDolinarP";
        $this->imagePath = "img/ships/EscalationWars/CircasianDolinar.png";
        $this->shipClass = "Dolinar-P Plasma Cruiser";
			$this->variantOf = "Dolinar Technology Cruiser";
			$this->occurence = "unique";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;
		$this->limited = 10;

		$this->isd = 1973;

		$this->enhancementOptionsDisabled[] = 'IMPR_REA';
		$this->enhancementOptionsDisabled[] = 'IMPR_ENG';
		
//		$this->notes = "Engine fluctuations. Rolls for engine critical every turn with +5% penalty. Effect lasts one turn.";
//		$this->notes .= "<br>Power fluctuations. Rolls for reactor critical every turn with +5% penalty. Effect lasts one turn.";
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = -20;
        
		$reactor = new Reactor(3, 25, 0, 0);
			$reactor->markPowerFlux();
			$this->addPrimarySystem(0, $reactor);
//        $this->addPrimarySystem(new Reactor(3, 23, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 4, 5));
		$engine = new Engine(3, 18, 0, 9, 3);
			$engine->markEngineFlux();
			$this->addPrimarySystem(3, $engine);
//        $this->addPrimarySystem(new Engine(3, 18, 0, 9, 3));
		$this->addPrimarySystem(4, new Hangar(4, 2, 2));
		$laboratory = new Quarters(4, 9);
			$laboratory->displayName = "Laboratory";
			$this->addPrimarySystem(5, $laboratory);
   
        $this->addFrontSystem(6, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(8, new EWHeavyRocketLauncher(2, 6, 2, 240, 360));
        $this->addFrontSystem(9, new EWHeavyRocketLauncher(2, 6, 2, 0, 120));
        $this->addFrontSystem(10, new MediumPlasma(2, 5, 3, 300, 60));
        $this->addFrontSystem(11, new MediumPlasma(2, 5, 3, 300, 60));

		$this->addAftSystem(12, new MediumPlasma(2, 5, 3, 180, 240));
		$this->addAftSystem(13, new MediumPlasma(2, 5, 3, 120, 180));
        $this->addAftSystem(14, new Thruster(2, 14, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(2, 14, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(2, 14, 0, 3, 2));

		$this->addLeftSystem(17, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(18, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(19, new MediumPlasma(3, 5, 3, 180, 360));
        $this->addLeftSystem(20, new Thruster(2, 13, 0, 5, 3));

		$this->addRightSystem(21, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addRightSystem(22, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addRightSystem(23, new MediumPlasma(3, 5, 3, 0, 180));
        $this->addRightSystem(24, new Thruster(2, 13, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure(3, 38));
        $this->addAftSystem(26, new Structure(3, 36));
        $this->addLeftSystem(27, new Structure(3, 40));
        $this->addRightSystem(28, new Structure(3, 40));
        $this->addPrimarySystem(30, new Structure(3, 40));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Scanner",
					13 => "Engine",
					15 => "Hangar",
					18 => "Reactor",
					19 => "Laboratory",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					6 => "Medium Plasma Cannon",
					9 => "Heavy Rocket Launcher",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					7 => "Thruster",
					9 => "Medium Plasma Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					5 => "Medium Plasma Cannon",
					8 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					5 => "Medium Plasma Cannon",
					8 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
