<?php declare(strict_types=1);
class Brostilli extends SmallStarBaseFourSections
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 3000;
		$this->base = true;
		$this->smallBase = true; //"small" as in 4 outer sections
		$this->faction = "Drazi Freehold";
		$this->phpclass = "Brostilli";
		$this->shipClass = "Brostilli Warbase";
		$this->imagePath = "img/ships/Brostilli.png";
		$this->canvasSize = 350;
		$this->fighters = array("light" => 24, "superheavy" => 4); //4 hangars for 6 fighters each, 4 catapults for 1 SHF each
		$this->isd = 2234;

		$this->shipSizeClass = 3;
		$this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->variantOf = "OBSOLETE";

		$this->forwardDefense = 21;
		$this->sideDefense = 21;

		$this->enhancementOptionsEnabled[] = 'GUNSIGHT'; //can equip particle repeaters with Gunsights

		$this->addPrimarySystem(0, new Reactor(6, 26, 0, 4));
		$cnc = new CnC(6, 20, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
		$this->addPrimarySystem(1, $cnc);
		$cnc = new SecondaryCnC(6, 20, 0, 0);//all-around by default
		$this->addPrimarySystem(2, $cnc);		
		
		$this->addPrimarySystem(3, new Scanner(6, 24, 5, 8));
		$this->addPrimarySystem(4, new Scanner(6, 24, 5, 8));
		$this->addPrimarySystem(5, new TwinArray(6, 6, 2, 0, 360));
		$this->addPrimarySystem(6, new TwinArray(6, 6, 2, 0, 360));
		$this->addPrimarySystem(7, new TwinArray(6, 6, 2, 0, 360));
		$this->addPrimarySystem(8, new TwinArray(6, 6, 2, 0, 360));
		$this->addPrimarySystem(9, new ParticleRepeater(6, 6, 4, 0, 360));
		$this->addPrimarySystem(10, new ParticleRepeater(6, 6, 4, 0, 360));

		//$this->addFrontSystem(new Hangar(5, 8));
        //$this->addFrontSystem(new Catapult(5, 6));		
		//$this->addFrontSystem(new CargoBay(5, 20));
		//$this->addFrontSystem(new SubReactorUniversal(5, 38, 0, 0));
		$this->addFrontSystem(11, new ParticleCannon(5, 8, 7, 300, 60));
		$this->addFrontSystem(12, new ParticleBlaster(5, 8, 5, 300, 60));
		$this->addFrontSystem(13, new ParticleBlaster(5, 8, 5, 300, 60));
		$this->addFrontSystem(14, new HvyParticleCannon(5, 12, 9, 0, 90));
		$this->addFrontSystem(15, new StdParticleBeam(5, 4, 1, 0, 90));
		$this->addFrontSystem(16, new StdParticleBeam(5, 4, 1, 0, 90));

			$cargoBay = new CargoBay(5, 20);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(17, $cargoBay);
			$catapult = new Catapult(5,  6);
			$catapult->startArc = 270;
			$catapult->endArc = 90;
			$this->addFrontSystem(18, $catapult);
			$hangar = new Hangar(5,  8);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(19, $hangar);						
			$subReactor = new SubReactorUniversal(5, 38, 0, 0);
			$subReactor->startArc = 270;
			$subReactor->endArc = 90;
			$this->addFrontSystem(20, $subReactor);	

		//$this->addAftSystem(new Hangar(5, 8));
        //$this->addAftSystem(new Catapult(5, 6));		
		//$this->addAftSystem(new CargoBay(5, 20));
		//$this->addAftSystem(new SubReactorUniversal(5, 38, 0, 0));
		$this->addAftSystem(21, new ParticleCannon(5, 8, 7, 120, 240));
		$this->addAftSystem(22, new ParticleBlaster(5, 8, 5, 120, 240));
		$this->addAftSystem(23, new ParticleBlaster(5, 8, 5, 120, 240));
		$this->addAftSystem(24, new HvyParticleCannon(5, 12, 9, 180, 270));
		$this->addAftSystem(25, new StdParticleBeam(5, 4, 1, 180, 270));
		$this->addAftSystem(26, new StdParticleBeam(5, 4, 1, 180, 270));

			$cargoBay = new CargoBay(5, 20);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(27, $cargoBay);
			$catapult = new Catapult(5,  6);
			$catapult->startArc = 90;
			$catapult->endArc = 270;
			$this->addAftSystem(28, $catapult);
			$hangar = new Hangar(5,  8);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(29, $hangar);						
			$subReactor = new SubReactorUniversal(5, 38, 0, 0);
			$subReactor->startArc = 90;
			$subReactor->endArc = 270;
			$this->addAftSystem(30, $subReactor);	

		//$this->addLeftSystem(new Hangar(5, 8));
        //$this->addLeftSystem(new Catapult(5, 6));		
		//$this->addLeftSystem(new CargoBay(5, 20));
		//$this->addLeftSystem(new SubReactorUniversal(5, 38, 0, 0));
		$this->addLeftSystem(31, new ParticleCannon(5, 8, 7, 210, 330));
		$this->addLeftSystem(32, new ParticleBlaster(5, 8, 5, 210, 330));
		$this->addLeftSystem(33, new ParticleBlaster(5, 8, 5, 210, 330));
		$this->addLeftSystem(34, new HvyParticleCannon(5, 12, 9, 270, 360));
		$this->addLeftSystem(35, new StdParticleBeam(5, 4, 1, 270, 360));
		$this->addLeftSystem(36, new StdParticleBeam(5, 4, 1, 270, 360));

			$cargoBay = new CargoBay(5, 20);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(37, $cargoBay);
			$catapult = new Catapult(5,  6);
			$catapult->startArc = 180;
			$catapult->endArc = 360;
			$this->addLeftSystem(38, $catapult);
			$hangar = new Hangar(5,  8);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(39, $hangar);						
			$subReactor = new SubReactorUniversal(5, 38, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 360;
			$this->addLeftSystem(40, $subReactor);			

		//$this->addRightSystem(new Hangar(5, 8));
        //$this->addRightSystem(new Catapult(5, 6));		
		//$this->addRightSystem(new CargoBay(5, 20));
		//$this->addRightSystem(new SubReactorUniversal(5, 38, 0, 0));
		$this->addRightSystem(41, new ParticleCannon(5, 8, 7, 30, 150));
		$this->addRightSystem(42, new ParticleBlaster(5, 8, 5, 30, 150));
		$this->addRightSystem(43, new ParticleBlaster(5, 8, 5, 30, 150));
		$this->addRightSystem(44, new HvyParticleCannon(5, 12, 9, 90, 180));
		$this->addRightSystem(45, new StdParticleBeam(5, 4, 1, 90, 180));
		$this->addRightSystem(46, new StdParticleBeam(5, 4, 1, 90, 180));

			$cargoBay = new CargoBay(5, 20);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(47, $cargoBay);
			$catapult = new Catapult(5,  6);
			$catapult->startArc = 0;
			$catapult->endArc = 180;
			$this->addRightSystem(48, $catapult);
			$hangar = new Hangar(5,  8);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(49, $hangar);						
			$subReactor = new SubReactorUniversal(5, 38, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(50, $subReactor);	
				
		/*replaced by TAGed versions!
		$this->addFrontSystem(new Structure( 5, 120));
		$this->addAftSystem(new Structure( 5, 120));
		$this->addLeftSystem(new Structure( 5, 120));
		$this->addRightSystem(new Structure( 5, 120));
		$this->addPrimarySystem(new Structure( 6, 120));		
		*/
		$this->addPrimarySystem(52, new Structure( 6, 120));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(53, Structure::createAsOuter(5, 120, 270,90));
		$this->addAftSystem(54, Structure::createAsOuter(5, 120, 90, 270));
		$this->addLeftSystem(55, Structure::createAsOuter(5, 120, 180, 360));
		$this->addRightSystem(56, Structure::createAsOuter(5, 120, 0, 180));		
		
		$this->hitChart = array(
			0=> array(
				10 => "Structure",
				12 => "Particle Repeater",
				14 => "Twin Array",
				16 => "Scanner",
				18 => "Reactor",
				20 => "TAG:C&C",
			),
			1=> array(
				1 => "TAG:Heavy Particle Cannon",
				3 => "TAG:Particle Blaster",
				4 => "TAG:Particle Cannon",
				6 => "TAG:Standard Particle Beam",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Sub Reactor",
				10 => "TAG:Hangar",
				11 => "TAG:Catapult",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				1 => "TAG:Heavy Particle Cannon",
				3 => "TAG:Particle Blaster",
				4 => "TAG:Particle Cannon",
				6 => "TAG:Standard Particle Beam",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Sub Reactor",
				10 => "TAG:Hangar",
				11 => "TAG:Catapult",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				1 => "TAG:Heavy Particle Cannon",
				3 => "TAG:Particle Blaster",
				4 => "TAG:Particle Cannon",
				6 => "TAG:Standard Particle Beam",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Sub Reactor",
				10 => "TAG:Hangar",
				11 => "TAG:Catapult",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				1 => "TAG:Heavy Particle Cannon",
				3 => "TAG:Particle Blaster",
				4 => "TAG:Particle Cannon",
				6 => "TAG:Standard Particle Beam",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Sub Reactor",
				10 => "TAG:Hangar",
				11 => "TAG:Catapult",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
		
	}
}


?>