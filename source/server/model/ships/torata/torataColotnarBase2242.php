<?php declare(strict_types=1);
class TorataColotnarBase2242 extends SmallStarBaseFourSections
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 2200;
		$this->base = true;
		$this->smallBase = true; //"small" as in 4 outer sections
		$this->faction = "Torata Regency";
		$this->phpclass = "TorataColotnarBase2242";
		$this->shipClass = "Colotnar Defense Base (2242)";
		$this->variantOf = "Colotnar Defense Base";
		$this->imagePath = "img/ships/TorataColotnar.png";
		$this->canvasSize = 280;
		$this->fighters = array("heavy"=>48);
		$this->isd = 2242;

		$this->shipSizeClass = 3;
		$this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 19;
		$this->sideDefense = 19;



		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
//		$this->addPrimarySystem(new ProtectedCnC(6, 32, 0, 0)); //originally 2 systems with structure 16, armor 5 each

		$cnc = new CnC(5, 16, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
		$this->addPrimarySystem(1, $cnc);
		$cnc = new SecondaryCnC(5, 16, 0, 0);//all-around by default
		$this->addPrimarySystem(2, $cnc);

		$this->addPrimarySystem(3, new Scanner(5, 20, 5, 7));
		$this->addPrimarySystem(4, new Scanner(5, 20, 5, 7));
		$this->addPrimarySystem(5, new Hangar(5, 4, 1));
		$this->addPrimarySystem(6, new LightParticleBeamShip(2, 2, 1, 0, 360));
		$this->addPrimarySystem(7, new LightParticleBeamShip(2, 2, 1, 0, 360));
		$this->addPrimarySystem(8, new LightParticleBeamShip(2, 2, 1, 0, 360));
		$this->addPrimarySystem(9, new LightParticleBeamShip(2, 2, 1, 0, 360));
		$this->addPrimarySystem(10, new LightParticleBeamShip(2, 2, 1, 0, 360));
		$this->addPrimarySystem(11, new LightParticleBeamShip(2, 2, 1, 0, 360));

		//$this->addFrontSystem(new Hangar(4, 12));
		//$this->addFrontSystem(new CargoBay(4, 30));
		//$this->addFrontSystem(new SubReactorUniversal(4, 25, 0, 0));
		$this->addFrontSystem(12, new ParticleAccelerator(4, 8, 8, 270, 90));
		$this->addFrontSystem(13, new ParticleAccelerator(4, 8, 8, 270, 90));
		$this->addFrontSystem(14, new LaserAccelerator(4, 7, 6, 270, 90));
		$this->addFrontSystem(15, new LaserAccelerator(4, 7, 6, 270, 90));
		$this->addFrontSystem(16, new PlasmaAccelerator(4, 10, 5, 270, 90));
		$this->addFrontSystem(17, new PulseAccelerator(4, 9, 4, 270, 90));
		$this->addFrontSystem(18, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(19, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(20, new LightParticleBeamShip(2, 2, 1, 270, 90));

			$hangar = new Hangar(4, 12);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(21, $hangar);		
			$cargoBay = new CargoBay(4, 30);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(22, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 25, 0, 0);
			$subReactor->startArc = 270;
			$subReactor->endArc = 90;
			$this->addFrontSystem(23, $subReactor);
					
		//$this->addAftSystem(new Hangar(4, 12));
		//$this->addAftSystem(new CargoBay(4, 30));
		//$this->addAftSystem(new SubReactorUniversal(4, 25, 0, 0));
		$this->addAftSystem(24, new ParticleAccelerator(4, 8, 8, 90, 270));
		$this->addAftSystem(25, new ParticleAccelerator(4, 8, 8, 90, 270));
		$this->addAftSystem(26, new LaserAccelerator(4, 7, 6, 90, 270));
		$this->addAftSystem(27, new LaserAccelerator(4, 7, 6, 90, 270));
		$this->addAftSystem(28, new PlasmaAccelerator(4, 10, 5, 90, 270));
		$this->addAftSystem(29, new PulseAccelerator(4, 9, 4, 90, 270));
		$this->addAftSystem(30, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(31, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(32, new LightParticleBeamShip(2, 2, 1, 90, 270));

			$hangar = new Hangar(4, 12);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(33, $hangar);		
			$cargoBay = new CargoBay(4, 30);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(34, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 25, 0, 0);
			$subReactor->startArc = 90;
			$subReactor->endArc = 270;
			$this->addAftSystem(35, $subReactor);
				
		//$this->addLeftSystem(new Hangar(4, 12));
		//$this->addLeftSystem(new CargoBay(4, 30));
		//$this->addLeftSystem(new SubReactorUniversal(4, 25, 0, 0));
		$this->addLeftSystem(36, new ParticleAccelerator(4, 8, 8, 180, 0));
		$this->addLeftSystem(37, new ParticleAccelerator(4, 8, 8, 180, 0));
		$this->addLeftSystem(38, new LaserAccelerator(4, 7, 6, 180, 0));
		$this->addLeftSystem(39, new LaserAccelerator(4, 7, 6, 180, 0));
		$this->addLeftSystem(40, new PlasmaAccelerator(4, 10, 5, 180, 0));
		$this->addLeftSystem(41, new PulseAccelerator(4, 9, 4, 180, 0));
		$this->addLeftSystem(42, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(43, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(44, new LightParticleBeamShip(2, 2, 1, 180, 0));

			$hangar = new Hangar(4, 12);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(45, $hangar);		
			$cargoBay = new CargoBay(4, 30);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(46, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 25, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 360;
			$this->addLeftSystem(47, $subReactor);
								
		//$this->addRightSystem(new Hangar(4, 12));
		//$this->addRightSystem(new CargoBay(4, 30));
		//$this->addRightSystem(new SubReactorUniversal(4, 25, 0, 0));
		$this->addRightSystem(48, new ParticleAccelerator(4, 8, 8, 0, 180));
		$this->addRightSystem(49, new ParticleAccelerator(4, 8, 8, 0, 180));
		$this->addRightSystem(50, new LaserAccelerator(4, 7, 6, 0, 180));
		$this->addRightSystem(51, new LaserAccelerator(4, 7, 6, 0, 180));
		$this->addRightSystem(52, new PlasmaAccelerator(4, 10, 5, 0, 180));
		$this->addRightSystem(53, new PulseAccelerator(4, 9, 4, 0, 180));
		$this->addRightSystem(54, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(55, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(56, new LightParticleBeamShip(2, 2, 1, 0, 180));

			$hangar = new Hangar(4, 12);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(57, $hangar);		
			$cargoBay = new CargoBay(4, 30);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(58, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 25, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(59, $subReactor);
		
		/*replaced by TAGed versions!			
		$this->addFrontSystem(new Structure( 4, 120));
		$this->addAftSystem(new Structure( 4, 120));
		$this->addLeftSystem(new Structure( 4, 120));
		$this->addRightSystem(new Structure( 4, 120));
		$this->addPrimarySystem(new Structure( 5, 160));		
		*/
		$this->addPrimarySystem(61, new Structure( 5, 160));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(62, Structure::createAsOuter(4, 120, 270,90));
		$this->addAftSystem(63, Structure::createAsOuter(4, 120, 90, 270));
		$this->addLeftSystem(64, Structure::createAsOuter(4, 120, 180, 360));
		$this->addRightSystem(65, Structure::createAsOuter(4, 120, 0, 180));		
		
		$this->hitChart = array(
			0=> array(
				10 => "Structure",
				12 => "Light Particle Beam",
				14 => "Scanner",
				16 => "Hangar",
				18 => "Reactor",
				20 => "TAG:C&C",
			),
			1=> array(
				1 => "TAG:Light Particle Beam",
				2 => "TAG:Plasma Accelerator",
				4 => "TAG:Laser Accelerator",
				6 => "TAG:Particle Accelerator",
				7 => "TAG:Pulse Accelerator",
				8 => "TAG:Hangar",
				10 => "TAG:Cargo Bay",
				11 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				1 => "TAG:Light Particle Beam",
				2 => "TAG:Plasma Accelerator",
				4 => "TAG:Laser Accelerator",
				6 => "TAG:Particle Accelerator",
				7 => "TAG:Pulse Accelerator",
				8 => "TAG:Hangar",
				10 => "TAG:Cargo Bay",
				11 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				1 => "TAG:Light Particle Beam",
				2 => "TAG:Plasma Accelerator",
				4 => "TAG:Laser Accelerator",
				6 => "TAG:Particle Accelerator",
				7 => "TAG:Pulse Accelerator",
				8 => "TAG:Hangar",
				10 => "TAG:Cargo Bay",
				11 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				1 => "TAG:Light Particle Beam",
				2 => "TAG:Plasma Accelerator",
				4 => "TAG:Laser Accelerator",
				6 => "TAG:Particle Accelerator",
				7 => "TAG:Pulse Accelerator",
				8 => "TAG:Hangar",
				10 => "TAG:Cargo Bay",
				11 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
		
	}
}


?>