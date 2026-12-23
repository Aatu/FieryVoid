<?php declare(strict_types=1);
class Babylon5 extends StarBaseSixSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 1000;
		//$this->faction = "Earth Alliance (defenses)";
        $this->faction = "Earth Alliance";       
		$this->phpclass = "Babylon5";
		$this->shipClass = "Babylon 5 Diplomatic Station";
		$this->fighters = array("heavy"=>24); 

        $this->isd = 2259;
		$this->shipSizeClass = 3; //Enormous is not implemented
        $this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->nonRotating = true; //some bases do not rotate - this attribute is used in combination with $base or $smallBase

		$this->forwardDefense = 20;
		$this->sideDefense = 24;

		$this->imagePath = "img/ships/Babylon5.png";
		$this->canvasSize = 512; //Enormous Starbase

		$this->locations = array(41, 42, 2, 32, 31, 1);

		$this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 27, 0, 0)); 
		$this->addPrimarySystem(2, new Scanner(4, 20, 4, 7));
		$this->addPrimarySystem(3, new Scanner(4, 20, 4, 7));
		$this->addPrimarySystem(4, new Hangar(4, 26, 12, 0, 'fighters'));
		$this->addPrimarySystem(5, new CargoBay(4, 25));

		//$this->addFrontSystem(new Hangar(3, 8));
		//$this->addFrontSystem(new CargoBay(3, 25));
		//$this->addFrontSystem(new SubReactorUniversal(3, 18, 0, 0));
		$this->addFrontSystem(6, new InterceptorMkI(3, 4, 1, 300, 60));
		$this->addFrontSystem(7, new StdParticleBeam(3, 4, 1, 300, 60));

			$hangar = new Hangar(3, 8, 1, 0, 'shuttles');
			$hangar->startArc = 300;
			$hangar->endArc = 60;
			$this->addFrontSystem(8, $hangar);		
			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 300;
			$cargoBay->endArc = 60;
			$this->addFrontSystem(9, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 18, 0, 0);
			$subReactor->startArc = 300;
			$subReactor->endArc = 60;
			$this->addFrontSystem(10, $subReactor);		

        //$this->addAftSystem(new CargoBay(3, 25));
        //$this->addAftSystem(new SubReactorUniversal(3, 18, 0, 0));
        $this->addAftSystem(11, new InterceptorMkI(3, 4, 1, 120, 240));
        $this->addAftSystem(12, new StdParticleBeam(3, 4, 1, 120, 240));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 120;
			$cargoBay->endArc = 240;
			$this->addAftSystem(13, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 18, 0, 0);
			$subReactor->startArc = 120;
			$subReactor->endArc = 240;
			$this->addAftSystem(14, $subReactor);			

		//$this->addLeftFrontSystem(new SubReactorUniversal(3, 18, 0, 0));
		//$this->addLeftFrontSystem(new CargoBay(3, 25));
		$this->addLeftFrontSystem(15, new InterceptorMkI(3, 4, 1, 240, 360));
		$this->addLeftFrontSystem(16, new QuadParticleBeam(3, 8, 4, 240, 360));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 240;
			$cargoBay->endArc = 360;
			$this->addLeftFrontSystem(17, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 18, 0, 0);
			$subReactor->startArc = 240;
			$subReactor->endArc = 360;
			$this->addLeftFrontSystem(18, $subReactor);

		//$this->addLeftAftSystem(new SubReactorUniversal(3, 18, 0, 0));
		//$this->addLeftAftSystem(new CargoBay(3, 25));
		$this->addLeftAftSystem(19, new InterceptorMkI(3, 4, 1, 180, 300));
		$this->addLeftAftSystem(20, new QuadParticleBeam(3, 8, 4, 180, 300));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 300;
			$this->addLeftAftSystem(21, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 18, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 300;
			$this->addLeftAftSystem(22, $subReactor);

		//$this->addRightFrontSystem(new SubReactorUniversal(3, 18, 0, 0));
		//$this->addRightFrontSystem(new CargoBay(3, 25));
		$this->addRightFrontSystem(23, new InterceptorMkI(3, 4, 1, 0, 120));
		$this->addRightFrontSystem(24, new QuadParticleBeam(3, 8, 4, 0, 120));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 120;
			$this->addRightFrontSystem(25, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 18, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 120;
			$this->addRightFrontSystem(26, $subReactor);

		//$this->addRightAftSystem(new SubReactorUniversal(3, 18, 0, 0));
		//$this->addRightAftSystem(new CargoBay(3, 25));
		$this->addRightAftSystem(27, new InterceptorMkI(3, 4, 1, 60, 180));
		$this->addRightAftSystem(28, new QuadParticleBeam(3, 8, 4, 60, 180));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 60;
			$cargoBay->endArc = 180;
			$this->addRightAftSystem(29, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 18, 0, 0);
			$subReactor->startArc = 60;
			$subReactor->endArc = 180;
			$this->addRightAftSystem(30, $subReactor);

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
		/*replaced by TAGed versions!		
        $this->addFrontSystem(new Structure( 3, 130));
        $this->addAftSystem(new Structure( 3, 130));
        $this->addLeftFrontSystem(new Structure( 3, 150));
        $this->addLeftAftSystem(new Structure( 3, 150));
        $this->addRightFrontSystem(new Structure( 3, 150));
        $this->addRightAftSystem(new Structure( 3, 150));        
		$this->addPrimarySystem(new Structure( 4, 180));
		*/
		$this->addPrimarySystem(32, new Structure( 4, 180));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(33, Structure::createAsOuter(3, 130, 300,60));
		$this->addAftSystem(34, Structure::createAsOuter(3, 130, 120, 240));
		$this->addLeftFrontSystem(35, Structure::createAsOuter(3, 150, 240, 360));
		$this->addLeftAftSystem(36, Structure::createAsOuter(3, 150, 180, 300));
		$this->addRightFrontSystem(37, Structure::createAsOuter(3, 150, 0, 120));
		$this->addRightAftSystem(38, Structure::createAsOuter(3, 150, 60, 180));

	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    13 => "Structure",
                    15 => "Scanner",
                    17 => "Hangar",
					18 => "Cargo Bay",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    1 => "TAG:Standard Particle Beam",
					2 => "TAG:Interceptor I",
					3 => "TAG:Hangar",
					5 => "TAG:Cargo Bay",
					6 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    1 => "TAG:Standard Particle Beam",
					2 => "TAG:Interceptor I",
					5 => "TAG:Cargo Bay",
					6 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    4 => "TAG:Quad Particle Beam",
                    2 => "TAG:Interceptor I",
                    5 => "TAG:Cargo Bay",
					6 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    4 => "TAG:Quad Particle Beam",
                    2 => "TAG:Interceptor I",
                    5 => "TAG:Cargo Bay",
					6 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    4 => "TAG:Quad Particle Beam",
                    2 => "TAG:Interceptor I",
                    5 => "TAG:Cargo Bay",
					6 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    4 => "TAG:Quad Particle Beam",
                    2 => "TAG:Interceptor I",
                    5 => "TAG:Cargo Bay",
					6 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
            	),
           	);

    }
}
