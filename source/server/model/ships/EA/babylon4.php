<?php declare(strict_types=1);
class Babylon4 extends StarBaseSixSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 4400;
        $this->faction = "Earth Alliance";       
		$this->phpclass = "Babylon4";
		$this->shipClass = "Babylon 4 Battle Station";
		$this->fighters = array("heavy"=>72); 
		$this->unofficial = true;

        $this->isd = 2254;
		$this->shipSizeClass = 3; //Enormous is not implemented
        $this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->nonRotating = true; //some bases do not rotate - this attribute is used in combination with $base or $smallBase

		$this->forwardDefense = 22;
		$this->sideDefense = 26;

		$this->imagePath = "img/ships/Babylon4.png";
		$this->canvasSize = 512; //Enormous Starbase

		$this->locations = array(41, 42, 2, 32, 31, 1);

		$this->addPrimarySystem(0, new Reactor(6, 30, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 30, 0, 0)); 
		$this->addPrimarySystem(2, new Scanner(6, 20, 4, 8));
		$this->addPrimarySystem(3, new Scanner(6, 20, 4, 8));
		$this->addPrimarySystem(4, new Hangar(6, 36, 12, 0, 'fighters'));
		$this->addPrimarySystem(5, new Hangar(6, 36, 12, 0, 'fighters'));
		$this->addPrimarySystem(6, new CargoBay(6, 25));
		$this->addPrimarySystem(7, new HeavyLaser(6, 8, 6, 0, 360));
		$this->addPrimarySystem(8, new HeavyLaser(6, 8, 6, 0, 360));
		$this->addPrimarySystem(9, new HeavyLaser(6, 8, 6, 0, 360));
		$this->addPrimarySystem(10, new HeavyLaser(6, 8, 6, 0, 360));

		$this->addFrontSystem(11, new InterceptorMkII(5, 4, 1, 300, 60));
		$this->addFrontSystem(12, new InterceptorMkII(5, 4, 1, 300, 60));
		$this->addFrontSystem(13, new StdParticleBeam(5, 4, 1, 300, 60));
		$this->addFrontSystem(14, new StdParticleBeam(5, 4, 1, 300, 60));
		$this->addFrontSystem(15, new QuadParticleBeam(5, 8, 4, 300, 60));

			$hangar = new Hangar(5, 12, 1, 0, 'shuttles');
				$hangar->startArc = 300;
				$hangar->endArc = 60;
				$this->addFrontSystem(16, $hangar);		
			$cargoBay = new CargoBay(5, 25);
				$cargoBay->startArc = 300;
				$cargoBay->endArc = 60;
				$this->addFrontSystem(17, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 24, 0, 0);
				$subReactor->startArc = 300;
				$subReactor->endArc = 60;
				$this->addFrontSystem(18, $subReactor);		

        $this->addAftSystem(19, new StdParticleBeam(5, 4, 1, 120, 240));
        $this->addAftSystem(20, new StdParticleBeam(5, 4, 1, 120, 240));
        $this->addAftSystem(21, new InterceptorMkII(5, 4, 1, 120, 240));
        $this->addAftSystem(22, new StdParticleBeam(5, 4, 1, 120, 240));
        $this->addAftSystem(23, new InterceptorMkII(5, 4, 1, 120, 240));
        $this->addAftSystem(24, new StdParticleBeam(5, 4, 1, 120, 240));
        $this->addAftSystem(25, new StdParticleBeam(5, 4, 1, 120, 240));

			$cargoBay = new CargoBay(5, 25);
				$cargoBay->startArc = 120;
				$cargoBay->endArc = 240;
				$this->addAftSystem(26, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 24, 0, 0);
				$subReactor->startArc = 120;
				$subReactor->endArc = 240;
				$this->addAftSystem(27, $subReactor);			

        $this->addLeftFrontSystem(28, new StdParticleBeam(5, 4, 1, 240, 360));
        $this->addLeftFrontSystem(29, new StdParticleBeam(5, 4, 1, 240, 360));
		$this->addLeftFrontSystem(30, new InterceptorMkII(5, 4, 1, 240, 360));
		$this->addLeftFrontSystem(31, new InterceptorMkII(5, 4, 1, 240, 360));
		$this->addLeftFrontSystem(32, new QuadParticleBeam(5, 8, 4, 240, 360));
		$this->addLeftFrontSystem(33, new HeavyInterceptorBattery(5, 6, 3, 240, 360));

			$cargoBay = new CargoBay(5, 25);
				$cargoBay->startArc = 240;
				$cargoBay->endArc = 360;
				$this->addLeftFrontSystem(34, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 24, 0, 0);
				$subReactor->startArc = 240;
				$subReactor->endArc = 360;
				$this->addLeftFrontSystem(35, $subReactor);

        $this->addLeftAftSystem(36, new StdParticleBeam(5, 4, 1, 180, 300));
        $this->addLeftAftSystem(37, new StdParticleBeam(5, 4, 1, 180, 300));
		$this->addLeftAftSystem(38, new InterceptorMkII(5, 4, 1, 180, 300));
		$this->addLeftAftSystem(39, new InterceptorMkII(5, 4, 1, 180, 300));
		$this->addLeftAftSystem(40, new QuadParticleBeam(5, 8, 4, 180, 300));
		$this->addLeftAftSystem(41, new HeavyInterceptorBattery(5, 6, 3, 180, 300));

			$cargoBay = new CargoBay(5, 25);
				$cargoBay->startArc = 180;
				$cargoBay->endArc = 300;
				$this->addLeftAftSystem(42, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 24, 0, 0);
				$subReactor->startArc = 180;
				$subReactor->endArc = 300;
				$this->addLeftAftSystem(43, $subReactor);

        $this->addRightFrontSystem(44, new StdParticleBeam(5, 4, 1, 0, 120));
        $this->addRightFrontSystem(45, new StdParticleBeam(5, 4, 1, 0, 120));
		$this->addRightFrontSystem(46, new InterceptorMkII(5, 4, 1, 0, 120));
		$this->addRightFrontSystem(47, new InterceptorMkII(5, 4, 1, 0, 120));
		$this->addRightFrontSystem(48, new QuadParticleBeam(5, 8, 4, 0, 120));
		$this->addRightFrontSystem(49, new HeavyInterceptorBattery(5, 6, 3, 0, 120));

			$cargoBay = new CargoBay(5, 25);
				$cargoBay->startArc = 0;
				$cargoBay->endArc = 120;
				$this->addRightFrontSystem(50, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 24, 0, 0);
				$subReactor->startArc = 0;
				$subReactor->endArc = 120;
				$this->addRightFrontSystem(51, $subReactor);

        $this->addRightAftSystem(52, new StdParticleBeam(5, 4, 1, 60, 180));
        $this->addRightAftSystem(53, new StdParticleBeam(5, 4, 1, 60, 180));
		$this->addRightAftSystem(54, new InterceptorMkII(5, 4, 1, 60, 180));
		$this->addRightAftSystem(55, new InterceptorMkII(5, 4, 1, 60, 180));
		$this->addRightAftSystem(56, new QuadParticleBeam(5, 8, 4, 60, 180));
		$this->addRightAftSystem(57, new HeavyInterceptorBattery(5, 6, 3, 60, 180));

			$cargoBay = new CargoBay(5, 25);
				$cargoBay->startArc = 60;
				$cargoBay->endArc = 180;
				$this->addRightAftSystem(58, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 24, 0, 0);
				$subReactor->startArc = 60;
				$subReactor->endArc = 180;
				$this->addRightAftSystem(59, $subReactor);

		$this->addPrimarySystem(61, new Structure( 6, 270));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(62, Structure::createAsOuter(5, 130, 300,60));
		$this->addAftSystem(63, Structure::createAsOuter(5, 150, 120, 240));
		$this->addLeftFrontSystem(64, Structure::createAsOuter(5, 180, 240, 360));
		$this->addLeftAftSystem(65, Structure::createAsOuter(5, 180, 180, 300));
		$this->addRightFrontSystem(66, Structure::createAsOuter(5, 180, 0, 120));
		$this->addRightAftSystem(67, Structure::createAsOuter(5, 180, 60, 180));

	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
					13 => "Heavy Laser",
                    15 => "Scanner",
                    17 => "Hangar",
					18 => "Cargo Bay",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    1 => "TAG:Standard Particle Beam",
					2 => "TAG:Interceptor II",
					4 => "TAG:Quad Particle Beam",
					6 => "TAG:Hangar",
					8 => "TAG:Cargo Bay",
					10 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    3 => "TAG:Standard Particle Beam",
					4 => "TAG:Interceptor II",
					6 => "TAG:Cargo Bay",
					8 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    2 => "TAG:Quad Particle Beam",
                    3 => "TAG:Interceptor II",
					5 => "TAG:Heavy Interceptor Battery",
					6 => "TAG:Standard Particle Beam",
                    8 => "TAG:Cargo Bay",
					10 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    2 => "TAG:Quad Particle Beam",
                    3 => "TAG:Interceptor II",
					5 => "TAG:Heavy Interceptor Battery",
					6 => "TAG:Standard Particle Beam",
                    8 => "TAG:Cargo Bay",
					10 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    2 => "TAG:Quad Particle Beam",
                    3 => "TAG:Interceptor II",
					5 => "TAG:Heavy Interceptor Battery",
					6 => "TAG:Standard Particle Beam",
                    8 => "TAG:Cargo Bay",
					10 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    2 => "TAG:Quad Particle Beam",
                    3 => "TAG:Interceptor II",
					5 => "TAG:Heavy Interceptor Battery",
					6 => "TAG:Standard Particle Beam",
                    8 => "TAG:Cargo Bay",
					10 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
            	),
           	);

    }
}
