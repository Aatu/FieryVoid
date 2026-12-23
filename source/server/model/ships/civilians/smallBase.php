<?php declare(strict_types=1);
class smallBase extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 350;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Civilians";
		$this->phpclass = "smallBase";
		$this->shipClass = "Small Base";
		$this->imagePath = "img/ships/orion.png";
		$this->fighters = array("heavy"=>6);
		$this->isd = 2204; 

		$this->shipSizeClass = 3; 
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 18;
		$this->sideDefense = 18;


		$this->canvasSize = 280; 
		/*
		$this->addFrontSystem(new Structure( 2, 50));
		$this->addAftSystem(new Structure( 2, 50));
		$this->addLeftSystem(new Structure( 2, 50));
		$this->addRightSystem(new Structure( 2, 50));
		$this->addPrimarySystem(new Structure( 4, 70));

		*/
		$this->addPrimarySystem(1, new Structure( 6, 50));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(2, Structure::createAsOuter(5, 50, 270,90));
		$this->addAftSystem(3, Structure::createAsOuter(5, 50, 90, 270));
		$this->addLeftSystem(4, Structure::createAsOuter(5, 50, 180, 360));
		$this->addRightSystem(5, Structure::createAsOuter(5, 50, 0, 180));		

		$this->hitChart = array(			
			0=> array(
				9 => "Structure",
				13 => "Cargo Bay",
				14 => "Hangar",
				16 => "Scanner",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				1 => "TAG:Standard Particle Beam",
				2 => "TAG:Medium Plasma Cannon",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				1 => "TAG:Standard Particle Beam",
				2 => "TAG:Medium Plasma Cannon",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				1 => "TAG:Standard Particle Beam",
				2 => "TAG:Medium Plasma Cannon",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				1 => "TAG:Standard Particle Beam",
				2 => "TAG:Medium Plasma Cannon",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);


		$this->addPrimarySystem(6, new Reactor(4, 20, 0, 0));
		$this->addPrimarySystem(7, new CnC(4, 15, 0, 0)); 
		$this->addPrimarySystem(8, new Scanner(4, 14, 3, 4));
		$this->addPrimarySystem(9, new Hangar(4, 6, 6, 0, 'fighters', array(), true));
		$this->addPrimarySystem(10, new CargoBay(4, 36));

		$this->addFrontSystem(11, new MediumPlasma(2, 5, 3, 270, 90));
		$this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 270, 90));
		//$this->addFrontSystem(new Hangar(2, 1));
		//$this->addFrontSystem(new CargoBay(2, 36));

			$cargoBay = new CargoBay(2, 36);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(13, $cargoBay);
			$hangar = new Hangar(2, 1, 1);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(14, $hangar);	

		$this->addAftSystem(15, new MediumPlasma(2, 5, 3, 90, 270));
		$this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 90, 270));
		//$this->addAftSystem(new Hangar(2, 1));
		//$this->addAftSystem(new CargoBay(2, 36));

			$cargoBay = new CargoBay(2, 36);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(17, $cargoBay);
			$hangar = new Hangar(2, 1);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(18, $hangar);			
		
		$this->addRightSystem(19, new MediumPlasma(2, 5, 3, 0, 180));
		$this->addRightSystem(20, new StdParticleBeam(2, 4, 1, 0, 180));
		//$this->addRightSystem(new Hangar(2, 1));
		//$this->addRightSystem(new CargoBay(2, 36));

			$cargoBay = new CargoBay(2, 36);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(21, $cargoBay);
			$hangar = new Hangar(2, 1);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(22, $hangar);		

		$this->addLeftSystem(23, new MediumPlasma(2, 5, 3, 180, 0));
		$this->addLeftSystem(24, new StdParticleBeam(2, 4, 1, 180, 0));
		//$this->addLeftSystem(new Hangar(2, 1));
		//$this->addLeftSystem(new CargoBay(2, 36));

			$cargoBay = new CargoBay(2, 36);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(25, $cargoBay);
			$hangar = new Hangar(2, 1);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(26, $hangar);			
		
		}
    }
?>
