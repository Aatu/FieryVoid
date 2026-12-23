<?php declare(strict_types=1);
class CircasianMukantaSmallBase extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 400;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Escalation Wars Circasian Empire";
		$this->phpclass = "CircasianMukantaSmallBase";
		$this->shipClass = "Mukanta Small Base";
		$this->imagePath = "img/ships/EscalationWars/CircasianMukanta.png";
		$this->fighters = array("light"=>6); 


		$this->shipSizeClass = 3; 
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 18;
		$this->sideDefense = 18;


		$this->canvasSize = 200; 
		$this->unofficial = true;
		

	$this->isd = 1927;

		$this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
		$this->addPrimarySystem(1, new CnC(3, 15, 0, 0)); 
		$this->addPrimarySystem(2, new Scanner(3, 12, 3, 5));
		$this->addPrimarySystem(3, new Hangar(3, 6, 6));
		//$this->addPrimarySystem(new CargoBay(3, 20));

		$this->addFrontSystem(4, new EWRangedDualRocketLauncher(2, 6, 2, 270, 90));
		$this->addFrontSystem(5, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(6, new LightParticleBeamShip(2, 2, 1, 270, 90));
		//$this->addFrontSystem(new Hangar(2, 1));
		//$this->addFrontSystem(new CargoBay(2, 30));
		
			$cargoBay = new CargoBay(2, 30);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(7, $cargoBay);
			$hangar = new Hangar(2, 1, 1);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(8, $hangar);
						
		$this->addAftSystem(9, new EWRangedDualRocketLauncher(2, 6, 2, 90, 270));
		$this->addAftSystem(10, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(11, new LightParticleBeamShip(2, 2, 1, 90, 270));
		//$this->addAftSystem(new Hangar(2, 1));
		//$this->addAftSystem(new CargoBay(2, 30));
		
			$cargoBay = new CargoBay(2, 30);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(12, $cargoBay);
			$hangar = new Hangar(2, 1, 1);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(13, $hangar);
						
		$this->addLeftSystem(14, new EWRangedDualRocketLauncher(2, 6, 2, 180, 360));
		$this->addLeftSystem(15, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 360));
		//$this->addLeftSystem(new Hangar(2, 1));
		//$this->addLeftSystem(new CargoBay(2, 30));
		
			$cargoBay = new CargoBay(2, 30);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(17, $cargoBay);
			$hangar = new Hangar(2, 1, 1);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(18, $hangar);
				
		$this->addRightSystem(19, new EWRangedDualRocketLauncher(2, 6, 2, 0, 180));
		$this->addRightSystem(20, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(21, new LightParticleBeamShip(2, 2, 1, 0, 180));
		//$this->addRightSystem(new Hangar(2, 1));
		//$this->addRightSystem(new CargoBay(2, 30));
		
			$cargoBay = new CargoBay(2, 30);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(22, $cargoBay);
			$hangar = new Hangar(2, 1, 1);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(23, $hangar);
		
		/*replaced by TAGed versions!
		$this->addFrontSystem(new Structure( 2, 50));
		$this->addAftSystem(new Structure( 2, 50));
		$this->addLeftSystem(new Structure( 2, 50));
		$this->addRightSystem(new Structure( 2, 50));
		$this->addPrimarySystem(new Structure( 3, 64));
		*/
		$this->addPrimarySystem(25, new Structure( 3, 64));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(26, Structure::createAsOuter(2, 50, 270,90));
		$this->addAftSystem(27, Structure::createAsOuter(2, 50, 90, 270));
		$this->addLeftSystem(28, Structure::createAsOuter(2, 50, 180, 360));
		$this->addRightSystem(29, Structure::createAsOuter(2, 50, 0, 180));

		$this->hitChart = array(			
			0=> array(
				11 => "Structure",
				14 => "Scanner",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				1 => "TAG:Light Particle Beam",
				2 => "TAG:Ranged Dual Rocket Launcher",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				1 => "TAG:Light Particle Beam",
				2 => "TAG:Ranged Dual Rocket Launcher",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				1 => "TAG:Light Particle Beam",
				2 => "TAG:Ranged Dual Rocket Launcher",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				1 => "TAG:Light Particle Beam",
				2 => "TAG:Ranged Dual Rocket Launcher",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);



		
		}
    }
?>
