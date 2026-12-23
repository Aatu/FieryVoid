<?php declare(strict_types=1);
class hephaestus extends SmallStarBaseFourSections
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 1000;
		$this->base = true;
		$this->smallBase = true; //"small" as in 4 outer sections
		$this->faction = "Earth Alliance";
		$this->phpclass = "hephaestus";
		$this->shipClass = "Hephaestus Small Base (Zeta)";
		$this->imagePath = "img/ships/hephaestus.png";
		$this->canvasSize = 200;
		$this->fighters = array("heavy"=>24);
		$this->isd = 2190;

		$this->shipSizeClass = 3;
		$this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 18;
		$this->sideDefense = 18;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(600); //pass magazine capacity - class-B launchers hold 60 rounds each!
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 600); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H      
	    $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L	


		$cnc = new CnC(4, 15, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
		$this->addPrimarySystem(1, $cnc);

		$this->addPrimarySystem(2, new Scanner(4, 14, 3, 5));
		$this->addPrimarySystem(3, new Scanner(4, 14, 3, 5));		
		$this->addPrimarySystem(4, new CargoBay(4, 36));
		$this->addPrimarySystem(5, new Reactor(4, 9, 0, 0));

		$this->addFrontSystem(6, new ParticleCannon(4, 8, 7, 270, 90));
		$this->addFrontSystem(7, new AmmoMissileRackS(4, 6, 0, 270, 90, $ammoMagazine, true));
		$this->addFrontSystem(8, new StdParticleBeam(4, 4, 1, 270, 90));
		$this->addFrontSystem(9, new StdParticleBeam(4, 4, 1, 270, 90));
		$this->addFrontSystem(10, new InterceptorMkI(4, 4, 1, 270, 90));
		$this->addFrontSystem(11, new InterceptorMkI(4, 4, 1, 270, 90));

			$hangar = new Hangar(4, 7, 6);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(12, $hangar);		
			$cargoBay = new CargoBay(4, 18);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(13, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 12);
			$subReactor->startArc = 270;
			$subReactor->endArc = 90;
			$this->addFrontSystem(14, $subReactor);
						


		$this->addAftSystem(15, new ParticleCannon(4, 8, 7, 90, 270));
		$this->addAftSystem(16, new AmmoMissileRackS(4, 6, 0, 90, 270, $ammoMagazine, true));
		$this->addAftSystem(17, new StdParticleBeam(4, 4, 1, 90, 270));
		$this->addAftSystem(18, new StdParticleBeam(4, 4, 1, 90, 270));
		$this->addAftSystem(19, new InterceptorMkI(4, 4, 1, 90, 270));
		$this->addAftSystem(20, new InterceptorMkI(4, 4, 1, 90, 270));

			$hangar = new Hangar(4, 7, 6);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(21, $hangar);		
			$cargoBay = new CargoBay(4, 18);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(22, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 12);
			$subReactor->startArc = 90;
			$subReactor->endArc = 270;
			$this->addAftSystem(23, $subReactor);
						


		$this->addLeftSystem(24, new ParticleCannon(4, 8, 7, 180, 360));
		$this->addLeftSystem(25, new AmmoMissileRackS(4, 6, 0, 180, 360, $ammoMagazine, true));
		$this->addLeftSystem(26, new StdParticleBeam(4, 4, 1, 180, 360));
		$this->addLeftSystem(27, new StdParticleBeam(4, 4, 1, 180, 360));
		$this->addLeftSystem(28, new InterceptorMkI(4, 4, 1, 180, 360));
		$this->addLeftSystem(29, new InterceptorMkI(4, 4, 1, 180, 360));

			$hangar = new Hangar(4, 7, 6);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(30, $hangar);		
			$cargoBay = new CargoBay(4, 18);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(31, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 12);
			$subReactor->startArc = 180;
			$subReactor->endArc = 360;
			$this->addLeftSystem(32, $subReactor);
						


		$this->addRightSystem(33, new ParticleCannon(4, 8, 7, 0, 180));
		$this->addRightSystem(34, new AmmoMissileRackS(4, 6, 0, 0, 180, $ammoMagazine, true));
		$this->addRightSystem(35, new StdParticleBeam(4, 4, 1, 0, 180));
		$this->addRightSystem(36, new StdParticleBeam(4, 4, 1, 0, 180));
		$this->addRightSystem(37, new InterceptorMkI(4, 4, 1, 0, 180));
		$this->addRightSystem(38, new InterceptorMkI(4, 4, 1, 0, 180));

			$hangar = new Hangar(4, 7, 6);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(39, $hangar);		
			$cargoBay = new CargoBay(4, 18);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(40, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 12);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(41, $subReactor);
		

		$this->addPrimarySystem(43, new Structure( 4, 80));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(44, Structure::createAsOuter(4, 80, 270,90));
		$this->addAftSystem(45, Structure::createAsOuter(4, 80, 90, 270));
		$this->addLeftSystem(46, Structure::createAsOuter(4, 80, 180, 360));
		$this->addRightSystem(47, Structure::createAsOuter(4, 80, 0, 180));		
		
		$this->hitChart = array(
			0=> array(
				10 => "Structure",
				14 => "Cargo Bay",
				16 => "Scanner",
				18 => "Reactor",
				20 => "TAG:C&C",
			),
			1=> array(
				1 => "TAG:Standard Particle Beam",
				2 => "TAG:Interceptor I",
				3 => "TAG:Class-S Missile Rack",
				4 => "TAG:Particle Cannon",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Hangar",				
				10 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				1 => "TAG:Standard Particle Beam",
				2 => "TAG:Interceptor I",
				3 => "TAG:Class-S Missile Rack",
				4 => "TAG:Particle Cannon",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Hangar",				
				10 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				1 => "TAG:Standard Particle Beam",
				2 => "TAG:Interceptor I",
				3 => "TAG:Class-S Missile Rack",
				4 => "TAG:Particle Cannon",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Hangar",				
				10 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				1 => "TAG:Standard Particle Beam",
				2 => "TAG:Interceptor I",
				3 => "TAG:Class-S Missile Rack",
				4 => "TAG:Particle Cannon",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Hangar",				
				10 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
		
	}
}


?>