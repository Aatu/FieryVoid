<?php declare(strict_types=1);
class SalbezBezrakRefit extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 950;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Sal-bez Coalition";
		$this->phpclass = "SalbezBezrakRefit";
		$this->shipClass = "Bez'rak Combat Station";
		$this->imagePath = "img/ships/Nexus/salbez_combatBase3.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 2127;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->fighters = array("normal"=>12);
		$this->customFighter = array("Ok-chn"=>12);
        $this->notes = 'Ok-chn capable.';

		$this->forwardDefense = 17;
		$this->sideDefense = 17;

		$this->addPrimarySystem(0, new Reactor(4, 28, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 24, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 18, 7, 6));
		$this->addPrimarySystem(3, new Scanner(4, 18, 7, 6));
		$this->addPrimarySystem(4, new Hangar(4, 6, 6));
		$this->addPrimarySystem(5, new NexusImprovedParticleBeam(4, 3, 1, 0, 360));
		$this->addPrimarySystem(6, new NexusImprovedParticleBeam(4, 3, 1, 0, 360));
		
		$this->addFrontSystem(7, new MediumLaser(4, 6, 5, 270, 90));
		$this->addFrontSystem(8, new MediumLaser(4, 6, 5, 270, 90));
		$this->addFrontSystem(9, new NexusImprovedParticleBeam(4, 3, 1, 270, 90));
		$this->addFrontSystem(10, new NexusImprovedParticleBeam(4, 3, 1, 270, 90));
		$this->addFrontSystem(11, new NexusRangedSwarmTorpedo(4, 5, 2, 270, 90));
		//$this->addFrontSystem(new Hangar(4, 3));
		//$this->addFrontSystem(new CargoBay(4, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(12, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(13, $hangar);
					
		$this->addAftSystem(14, new MediumLaser(4, 6, 5, 90, 270));
		$this->addAftSystem(15, new MediumLaser(4, 6, 5, 90, 270));
		$this->addAftSystem(16, new NexusImprovedParticleBeam(4, 3, 1, 90, 270));
		$this->addAftSystem(17, new NexusImprovedParticleBeam(4, 3, 1, 90, 270));
		$this->addAftSystem(18, new NexusRangedSwarmTorpedo(4, 5, 2, 90, 270));
		//$this->addAftSystem(new Hangar(4, 3));
		//$this->addAftSystem(new CargoBay(4, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(19, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(20, $hangar);
								
		$this->addLeftSystem(21, new MediumLaser(4, 6, 5, 180, 360));
		$this->addLeftSystem(22, new MediumLaser(4, 6, 5, 180, 360));
		$this->addLeftSystem(23, new NexusImprovedParticleBeam(4, 3, 1, 180, 360));
		$this->addLeftSystem(24, new NexusImprovedParticleBeam(4, 3, 1, 180, 360));
		$this->addLeftSystem(25, new NexusRangedSwarmTorpedo(4, 5, 2, 180, 360));
		//$this->addLeftSystem(new Hangar(4, 3));
		//$this->addLeftSystem(new CargoBay(4, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(26, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(27, $hangar);
		
		$this->addRightSystem(28, new MediumLaser(4, 6, 5, 0, 180));
		$this->addRightSystem(29, new MediumLaser(4, 6, 5, 0, 180));
		$this->addRightSystem(30, new NexusImprovedParticleBeam(4, 3, 1, 0, 180));
		$this->addRightSystem(31, new NexusImprovedParticleBeam(4, 3, 1, 0, 180));
		$this->addRightSystem(32, new NexusRangedSwarmTorpedo(4, 5, 2, 0, 180));
		//$this->addRightSystem(new Hangar(4, 3));
		//$this->addRightSystem(new CargoBay(4, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(33, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(34, $hangar);
		
		/*replaced by TAGed versions!			
		$this->addFrontSystem(new Structure( 4, 60));
		$this->addAftSystem(new Structure( 4, 60));
		$this->addLeftSystem(new Structure( 4, 60));
		$this->addRightSystem(new Structure( 4, 60));
		$this->addPrimarySystem(new Structure( 4, 98));
		*/
		$this->addPrimarySystem(36, new Structure( 4, 98));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(37, Structure::createAsOuter(4, 60, 270,90));
		$this->addAftSystem(38, Structure::createAsOuter(4, 60, 90, 270));
		$this->addLeftSystem(39, Structure::createAsOuter(4, 60, 180, 360));
		$this->addRightSystem(40, Structure::createAsOuter(4, 60, 0, 180));	
		
		$this->hitChart = array(			
			0=> array(
				10 => "Structure",
				12 => "Improved Particle Beam",
				14 => "Hangar",
				16 => "Scanner",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				3 => "TAG:Medium Laser",
				5 => "TAG:Improved Particle Beam",
				7 => "TAG:Ranged Swarm Torpedo",
				10 => "TAG:Cargo Bay",
				12 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				3 => "TAG:Medium Laser",
				5 => "TAG:Improved Particle Beam",
				7 => "TAG:Ranged Swarm Torpedo",
				10 => "TAG:Cargo Bay",
				12 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				3 => "TAG:Medium Laser",
				5 => "TAG:Improved Particle Beam",
				7 => "TAG:Ranged Swarm Torpedo",
				10 => "TAG:Cargo Bay",
				12 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				3 => "TAG:Medium Laser",
				5 => "TAG:Improved Particle Beam",
				7 => "TAG:Ranged Swarm Torpedo",
				10 => "TAG:Cargo Bay",
				12 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>