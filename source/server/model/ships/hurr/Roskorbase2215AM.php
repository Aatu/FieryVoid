<?php declare(strict_types=1);
class Roskorbase2215AM extends SmallStarBaseFourSections
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 1940;
		$this->base = true;
		$this->smallBase = true; //"small" as in 4 outer sections
		$this->faction = "Hurr Republic";
		$this->phpclass = "Roskorbase2215AM";
		$this->shipClass = "Roskor Command Post (2215)";
		$this->imagePath = "img/ships/HurrRoskor.png";
		$this->canvasSize = 256;
		$this->fighters = array("normal"=>48);
		$this->isd = 2215;
		$this->occurence = "common";
		$this->variantOf = "Roskor Command Post (2240)";

		$this->shipSizeClass = 3;
		$this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 19;
		$this->sideDefense = 19;


        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(272); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 272); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        //$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
		//Hurr developed their missiles from Dilgar tech - they have L,H,F and A missiles (even if only after Dilgar War)
		//they developed P missiles as well (just before Show era), but they remain very rare (tabletop limit of 1 per ship (2 per dedicated missile ship)). I opted to skip these missiles instead. 
		
		

		$this->addPrimarySystem(1, new Reactor(5, 20, 0, 0));
//		$this->addPrimarySystem(new ProtectedCnC(6, 36, 0, 0)); //3x 5/12

		$cnc = new CnC(5, 12, 0, 0); //regular, not Pak C&C - no point with a starbase...
		$cnc->startArc = 0;
		$cnc->endArc = 360;
		$this->addPrimarySystem(2, $cnc);
		$this->addPrimarySystem(3, new SecondaryCnC(5, 12, 0, 0));//all-around by default
		$this->addPrimarySystem(4, new SecondaryCnC(5, 12, 0, 0));//all-around by default
	
		$this->addPrimarySystem(5, new Scanner(5, 16, 4, 5));
		$this->addPrimarySystem(6, new Scanner(5, 16, 4, 5));
		$this->addPrimarySystem(7, new Hangar(5, 2, 1));
		$this->addPrimarySystem(8, new ReloadRack(5, 9));		
		$this->addPrimarySystem(9, new HeavyPlasma(5, 8, 5, 0, 360));
		$this->addPrimarySystem(10, new HeavyPlasma(5, 8, 5, 0, 360));
		$this->addPrimarySystem(11, new HeavyPlasma(5, 8, 5, 0, 360));
		$this->addPrimarySystem(12, new HeavyPlasma(5, 8, 5, 0, 360));

		//$this->addFrontSystem(new Hangar(4, 12));
		//$this->addFrontSystem(new CargoBay(4, 24));
		//$this->addFrontSystem(new SubReactorUniversal(4, 20, 0, 0));
		$this->addFrontSystem(13, new AmmoMissileRackSO(4, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(14, new AmmoMissileRackSO(4, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(15, new AmmoMissileRackSO(4, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(16, new AmmoMissileRackSO(4, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(17, new StdParticleBeam(4, 4, 1, 270, 90));
		$this->addFrontSystem(18, new StdParticleBeam(4, 4, 1, 270, 90));
		$this->addFrontSystem(19, new StdParticleBeam(4, 4, 1, 270, 90));

			$hangar = new Hangar(4, 12);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(20, $hangar);
			$cargoBay = new CargoBay(4, 24);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(21, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = 270;
			$subReactor->endArc = 90;
			$this->addFrontSystem(22, $subReactor);

		//$this->addAftSystem(new Hangar(4, 12));
		//$this->addAftSystem(new CargoBay(4, 24));
		//$this->addAftSystem(new SubReactorUniversal(4, 20, 0, 0));
		$this->addAftSystem(23, new AmmoMissileRackSO(4, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(24, new AmmoMissileRackSO(4, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(25, new AmmoMissileRackSO(4, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(26, new AmmoMissileRackSO(4, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(27, new StdParticleBeam(4, 4, 1, 90, 270));
		$this->addAftSystem(28, new StdParticleBeam(4, 4, 1, 90, 270));
		$this->addAftSystem(29, new StdParticleBeam(4, 4, 1, 90, 270));

			$hangar = new Hangar(4, 12);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(30, $hangar);
			$cargoBay = new CargoBay(4, 24);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(31, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = 90;
			$subReactor->endArc = 270;
			$this->addAftSystem(32, $subReactor);

		//$this->addLeftSystem(new Hangar(4, 12));
		//$this->addLeftSystem(new CargoBay(4, 24));
		//$this->addLeftSystem(new SubReactorUniversal(4, 20, 0, 0));
		$this->addLeftSystem(33, new AmmoMissileRackSO(4, 0, 0, 180, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(34, new AmmoMissileRackSO(4, 0, 0, 180, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(35, new AmmoMissileRackSO(4, 0, 0, 180, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(36, new AmmoMissileRackSO(4, 0, 0, 180, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(37, new StdParticleBeam(4, 4, 1, 180, 360));
		$this->addLeftSystem(38, new StdParticleBeam(4, 4, 1, 180, 360));
		$this->addLeftSystem(39, new StdParticleBeam(4, 4, 1, 180, 360));

			$hangar = new Hangar(4, 12);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(40, $hangar);
			$cargoBay = new CargoBay(4, 24);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(41, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 360;
			$this->addLeftSystem(42, $subReactor);		

		//$this->addRightSystem(new Hangar(4, 12));
		//$this->addRightSystem(new CargoBay(4, 24));
		//$this->addRightSystem(new SubReactorUniversal(4, 20, 0, 0));
		$this->addRightSystem(43, new AmmoMissileRackSO(4, 0, 0, 0, 180, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(44, new AmmoMissileRackSO(4, 0, 0, 0, 180, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(45, new AmmoMissileRackSO(4, 0, 0, 0, 180, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(46, new AmmoMissileRackSO(4, 0, 0, 0, 180, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(47, new StdParticleBeam(4, 4, 1, 0, 180));
		$this->addRightSystem(48, new StdParticleBeam(4, 4, 1, 0, 180));
		$this->addRightSystem(49, new StdParticleBeam(4, 4, 1, 0, 180));

			$hangar = new Hangar(4, 12);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(50, $hangar);
			$cargoBay = new CargoBay(4, 24);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(51, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(52, $subReactor);

		/*replaced by TAGed versions!				
		$this->addFrontSystem(new Structure( 4, 100));
		$this->addAftSystem(new Structure( 4, 100));
		$this->addLeftSystem(new Structure( 4, 100));
		$this->addRightSystem(new Structure( 4, 100));
		$this->addPrimarySystem(new Structure( 5, 180));		
		*/
		$this->addPrimarySystem(54, new Structure( 5, 180));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(55, Structure::createAsOuter(4, 100, 270,90));
		$this->addAftSystem(56, Structure::createAsOuter(4, 100, 90, 270));
		$this->addLeftSystem(57, Structure::createAsOuter(4, 100, 180, 360));
		$this->addRightSystem(58, Structure::createAsOuter(4, 100, 0, 180));		
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				13 => "Heavy Plasma Cannon",
				15 => "Scanner",
				16 => "Hangar",
				18 => "Reactor",
				20 => "TAG:C&C",
			),
			1=> array(
				3 => "TAG:Standard Particle Beam",
				7 => "TAG:Class-SO Missile Rack",
				8 => "TAG:Hangar",
				10 => "TAG:Cargo Bay",
				11 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				3 => "TAG:Standard Particle Beam",
				7 => "TAG:Class-SO Missile Rack",
				8 => "TAG:Hangar",
				10 => "TAG:Cargo Bay",
				11 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				3 => "TAG:Standard Particle Beam",
				7 => "TAG:Class-SO Missile Rack",
				8 => "TAG:Hangar",
				10 => "TAG:Cargo Bay",
				11 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				3 => "TAG:Standard Particle Beam",
				7 => "TAG:Class-SO Missile Rack",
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