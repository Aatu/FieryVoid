<?php declare(strict_types=1);
class CircasianJenholen extends SmallStarBaseFourSections{
	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);
		$this->pointCost = 900;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Escalation Wars Circasian Empire";
		$this->phpclass = "CircasianJenholen";
		$this->shipClass = "Jenholen Space Station";
		$this->imagePath = "img/ships/EscalationWars/CircasianJenholen.png";
		$this->fighters = array("normal"=>12); 
		$this->shipSizeClass = 3; 
		$this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
        $this->unofficial = true;

		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->forwardDefense = 20;
		$this->sideDefense = 20;
		$this->canvasSize = 200; 
		$this->isd = 1948;
		
		$this->addPrimarySystem(1, new Structure( 4, 120)); //needs to be called first for some reason - static call apparently fails fot the first time...
		$this->addFrontSystem(2, Structure::createAsOuter(3, 110,270,90));
		$this->addAftSystem(3, Structure::createAsOuter(3, 110, 90, 270));
		$this->addLeftSystem(4, Structure::createAsOuter(3, 108, 180, 360));
		$this->addRightSystem(5, Structure::createAsOuter(3, 108, 0, 180));
		
		$this->hitChart = array(			
			0=> array(
				9 => "Structure",
				12 => "Quarters",
				15 => "Scanner",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C", 
			),
			
			1=> array(
				1 => "TAG:Light Particle Beam", 
				2 => "TAG:Light Particle Cannon",
				3 => "TAG:Light Plasma Cannon",
				5 => "TAG:Ranged Dual Rocket Launcher",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Sub Reactor",
				10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				1 => "TAG:Light Particle Beam", 
				2 => "TAG:Light Particle Cannon",
				3 => "TAG:Light Plasma Cannon",
				5 => "TAG:Ranged Dual Rocket Launcher",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Sub Reactor",
				10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Light Particle Beam",
				4 => "TAG:Ranged Dual Rocket Launcher",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Sub Reactor",
				10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Light Particle Beam",
				4 => "TAG:Ranged Dual Rocket Launcher",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Sub Reactor",
				10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),

		);

		$this->addPrimarySystem(6, new Reactor(4, 25, 0, 0));
		$this->addPrimarySystem(7, new CnC(4, 24, 0, 0)); 
		$this->addPrimarySystem(8, new Scanner(4, 16, 4, 6));
		$this->addPrimarySystem(9, new Scanner(4, 16, 4, 6));
		$this->addPrimarySystem(10, new Hangar(4, 12, 6));
		$this->addPrimarySystem(11, new Quarters(4, 15));
		$this->addPrimarySystem(12, new Quarters(4, 15));

		$this->addFrontSystem(13, new LightParticleCannon(3, 6, 5, 270, 90));
        	$this->addFrontSystem(14, new LightParticleBeamShip(3, 2, 1, 270, 90));
        	$this->addFrontSystem(15, new LightParticleBeamShip(3, 2, 1, 270, 90));
			$this->addFrontSystem(16, new EWRangedDualRocketLauncher(3, 6, 2, 270, 90)); 
			$this->addFrontSystem(17, new EWRangedDualRocketLauncher(3, 6, 2, 270, 90)); 
			$this->addFrontSystem(18, new LightPlasma(3, 4, 2, 270, 90)); 
			$this->addFrontSystem(19, new LightPlasma(3, 4, 2, 270, 90)); 
			$cargoBay = new CargoBay(3, 20);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(20, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 15, 0, 0);
			$subReactor->startArc = 270;
			$subReactor->endArc = 90;
			$this->addFrontSystem(21, $subReactor);
			$hangar = new Hangar(3, 1, 1);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(22, $hangar);

		$this->addAftSystem(23, new LightParticleCannon(3, 6, 5, 90, 270));
        	$this->addAftSystem(24, new LightParticleBeamShip(3, 2, 1, 90, 270));
        	$this->addAftSystem(25, new LightParticleBeamShip(3, 2, 1, 90, 270));
			$this->addAftSystem(26, new EWRangedDualRocketLauncher(3, 6, 2, 90, 270)); 
			$this->addAftSystem(27, new EWRangedDualRocketLauncher(3, 6, 2, 90, 270)); 
			$this->addAftSystem(28, new LightPlasma(3, 4, 2, 90, 270)); 
			$this->addAftSystem(29, new LightPlasma(3, 4, 2, 90, 270)); 
			$cargoBay = new CargoBay(3, 20);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(30, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 15, 0, 0);
			$subReactor->startArc = 90;
			$subReactor->endArc = 270;
			$this->addAftSystem(31, $subReactor);
			$hangar = new Hangar(3, 1, 1);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(32, $hangar);

		$this->addRightSystem(33, new EWRangedDualRocketLauncher(3, 6, 2, 0, 180));
			$this->addRightSystem(34, new EWRangedDualRocketLauncher(3, 6, 2, 0, 180));
        	$this->addRightSystem(35, new LightParticleBeamShip(3, 2, 1, 0, 180));
        	$this->addRightSystem(36, new LightParticleBeamShip(3, 2, 1, 0, 180));
        	$this->addRightSystem(37, new LightParticleBeamShip(3, 2, 1, 0, 180));
			$cargoBay = new CargoBay(3, 30);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(38, $cargoBay);
			$cargoBay = new CargoBay(3, 30);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(39, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 15, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(40, $subReactor);
			$hangar = new Hangar(3, 1, 1);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(41, $hangar);

		$this->addLeftSystem(42, new EWRangedDualRocketLauncher(3, 6, 2, 180, 360));
			$this->addLeftSystem(43, new EWRangedDualRocketLauncher(3, 6, 2, 180, 360));
        	$this->addLeftSystem(44, new LightParticleBeamShip(3, 2, 1, 180, 360));
        	$this->addLeftSystem(45, new LightParticleBeamShip(3, 2, 1, 180, 360));
        	$this->addLeftSystem(46, new LightParticleBeamShip(3, 2, 1, 180, 360));
			$cargoBay = new CargoBay(3, 30);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(47, $cargoBay);
			$cargoBay = new CargoBay(3, 30);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(48, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 15, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 360;
			$this->addLeftSystem(49, $subReactor);
			$hangar = new Hangar(3, 1, 1);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(50, $hangar);
		
    }
}
?>
