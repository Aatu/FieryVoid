<?php declare(strict_types=1);
class Babylon5Refit extends StarBaseSixSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 3000;
		//$this->faction = "Earth Alliance (defenses)";
        $this->faction = "Earth Alliance";       
		$this->phpclass = "Babylon5Refit";
		$this->shipClass = "Babylon 5 Battle Station";
			$this->occurence = "common";
			$this->variantOf = 'Babylon 5 Diplomatic Station';
		$this->fighters = array("heavy"=>48); 
		$this->customFighter = array("Thunderbolt"=>48);
	    $this->notes = 'Thunderbolt capable.';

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

		$this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 27, 0, 0)); 
		$this->addPrimarySystem(2, new Scanner(6, 20, 4, 8));
		$this->addPrimarySystem(3, new Scanner(6, 20, 4, 8));
		$this->addPrimarySystem(4, new Hangar(6, 26, 12));
		$this->addPrimarySystem(5, new Hangar(6, 26, 12));
		$this->addPrimarySystem(6, new CargoBay(6, 25));
		$this->addPrimarySystem(7, new HeavyPulse(6, 6, 4, 0, 360));
		$this->addPrimarySystem(8, new HeavyPulse(6, 6, 4, 0, 360));
		$this->addPrimarySystem(9, new HeavyPulse(6, 6, 4, 0, 360));
		$this->addPrimarySystem(10, new HeavyPulse(6, 6, 4, 0, 360));
		$this->addPrimarySystem(11, new EnergyMine(6, 5, 4, 0, 360));
		$this->addPrimarySystem(12, new EnergyMine(6, 5, 4, 0, 360));

		//$this->addFrontSystem(new Hangar(5, 8));
		//$this->addFrontSystem(new CargoBay(5, 25));
		//$this->addFrontSystem(new SubReactorUniversal(5, 20, 0, 0));
		$this->addFrontSystem(13, new InterceptorMkII(5, 4, 1, 300, 60));
		$this->addFrontSystem(14, new InterceptorMkII(5, 4, 1, 300, 60));
		$this->addFrontSystem(15, new StdParticleBeam(5, 4, 1, 300, 60));
		$this->addFrontSystem(16, new StdParticleBeam(5, 4, 1, 300, 60));

			$hangar = new Hangar(5, 8, 1, 0, 'shuttles');
			$hangar->startArc = 300;
			$hangar->endArc = 60;
			$this->addFrontSystem(17, $hangar);		
			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 300;
			$cargoBay->endArc = 60;
			$this->addFrontSystem(18, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 20, 0, 0);
			$subReactor->startArc = 300;
			$subReactor->endArc = 60;
			$this->addFrontSystem(19, $subReactor);			

        //$this->addAftSystem(new CargoBay(5, 25));
        //$this->addAftSystem(new SubReactorUniversal(5, 20, 0, 0));
        $this->addAftSystem(20, new InterceptorMkII(5, 4, 1, 120, 240));
        $this->addAftSystem(21, new InterceptorMkII(5, 4, 1, 120, 240));
        $this->addAftSystem(22, new StdParticleBeam(5, 4, 1, 120, 240));
        $this->addAftSystem(23, new StdParticleBeam(5, 4, 1, 120, 240));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 120;
			$cargoBay->endArc = 240;
			$this->addAftSystem(24, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 20, 0, 0);
			$subReactor->startArc = 120;
			$subReactor->endArc = 240;
			$this->addAftSystem(25, $subReactor);
		
		//$this->addLeftFrontSystem(new SubReactorUniversal(5, 18, 0, 0));
		//$this->addLeftFrontSystem(new CargoBay(5, 25));
		$this->addLeftFrontSystem(26, new InterceptorMkII(3, 5, 1, 240, 360));
		$this->addLeftFrontSystem(27, new InterceptorMkII(3, 5, 1, 240, 360));
		$this->addLeftFrontSystem(28, new QuadParticleBeam(5, 8, 4, 240, 360));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 240;
			$cargoBay->endArc = 360;
			$this->addLeftFrontSystem(29, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 20, 0, 0);
			$subReactor->startArc = 240;
			$subReactor->endArc = 360;
			$this->addLeftFrontSystem(30, $subReactor);

		//$this->addLeftAftSystem(new SubReactorUniversal(5, 18, 0, 0));
		//$this->addLeftAftSystem(new CargoBay(5, 25));
		$this->addLeftAftSystem(31, new InterceptorMkII(5, 4, 1, 180, 300));
		$this->addLeftAftSystem(32, new InterceptorMkII(5, 4, 1, 180, 300));
		$this->addLeftAftSystem(33, new QuadParticleBeam(5, 8, 4, 180, 300));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 300;
			$this->addLeftAftSystem(34, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 20, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 300;
			$this->addLeftAftSystem(35, $subReactor);

		//$this->addRightFrontSystem(new SubReactorUniversal(5, 18, 0, 0));
		//$this->addRightFrontSystem(new CargoBay(5, 25));
		$this->addRightFrontSystem(36, new InterceptorMkII(5, 4, 1, 0, 120));
		$this->addRightFrontSystem(37, new InterceptorMkII(5, 4, 1, 0, 120));
		$this->addRightFrontSystem(38, new QuadParticleBeam(5, 8, 4, 0, 120));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 120;
			$this->addRightFrontSystem(39, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 20, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 120;
			$this->addRightFrontSystem(40, $subReactor);

		//$this->addRightAftSystem(new SubReactorUniversal(5, 18, 0, 0));
		//$this->addRightAftSystem(new CargoBay(5, 25));
		$this->addRightAftSystem(41, new InterceptorMkII(5, 4, 1, 60, 180));
		$this->addRightAftSystem(42, new InterceptorMkII(5, 4, 1, 60, 180));
		$this->addRightAftSystem(43, new QuadParticleBeam(5, 8, 4, 60, 180));

			$cargoBay = new CargoBay(3, 25);
			$cargoBay->startArc = 60;
			$cargoBay->endArc = 180;
			$this->addRightAftSystem(44, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 20, 0, 0);
			$subReactor->startArc = 60;
			$subReactor->endArc = 180;
			$this->addRightAftSystem(45, $subReactor);

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
		/*replaced by TAGed versions!	
        $this->addFrontSystem(new Structure( 5, 130));
        $this->addAftSystem(new Structure( 5, 130));
        $this->addLeftFrontSystem(new Structure( 5, 150));
        $this->addLeftAftSystem(new Structure( 5, 150));
        $this->addRightFrontSystem(new Structure( 5, 150));
        $this->addRightAftSystem(new Structure( 5, 150));        
		$this->addPrimarySystem(new Structure( 6, 180));
		*/
		$this->addPrimarySystem(47, new Structure( 6, 180));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(48, Structure::createAsOuter(5, 130, 300, 60));
		$this->addAftSystem(49, Structure::createAsOuter(5, 130, 120, 240));
		$this->addLeftFrontSystem(50, Structure::createAsOuter(5, 150, 240, 360));
		$this->addLeftAftSystem(51, Structure::createAsOuter(5, 150, 180, 300));
		$this->addRightFrontSystem(52, Structure::createAsOuter(5, 150, 0, 120));
		$this->addRightAftSystem(53, Structure::createAsOuter(5, 150, 60, 180));

	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
					11 => "Energy Mine",
					13 => "Heavy Pulse Cannon",
                    15 => "Scanner",
                    17 => "Hangar",
					18 => "Cargo Bay",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    1 => "TAG:Standard Particle Beam",
					3 => "TAG:Interceptor II",
					4 => "TAG:Hangar",
					6 => "TAG:Cargo Bay",
					7 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    1 => "TAG:Standard Particle Beam",
					3 => "TAG:Interceptor II",
					6 => "TAG:Cargo Bay",
					7 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    1 => "TAG:Quad Particle Beam",
                    3 => "TAG:Interceptor II",
                    6 => "TAG:Cargo Bay",
					7 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    1 => "TAG:Quad Particle Beam",
                    3 => "TAG:Interceptor II",
                    6 => "TAG:Cargo Bay",
					7 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    1 => "TAG:Quad Particle Beam",
                    3 => "TAG:Interceptor II",
                    6 => "TAG:Cargo Bay",
					7 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    1 => "TAG:Quad Particle Beam",
                    3 => "TAG:Interceptor II",
                    6 => "TAG:Cargo Bay",
					7 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
            	),
           	);

    }
}
