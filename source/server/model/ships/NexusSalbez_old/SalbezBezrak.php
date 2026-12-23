<?php declare(strict_types=1);
class SalbezBezrak extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 775;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Sal-bez Coalition (early)";
		$this->phpclass = "SalbezBezrak";
		$this->shipClass = "Bez'rak Armed Station";
		$this->imagePath = "img/ships/Nexus/salbez_combatBase3.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 2081;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->fighters = array("normal"=>12);

		$this->forwardDefense = 17;
		$this->sideDefense = 17;

		$this->addPrimarySystem(0, new Reactor(4, 23, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 20, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 18, 6, 5));
		$this->addPrimarySystem(3, new Scanner(4, 18, 6, 5));
		$this->addPrimarySystem(4, new Hangar(4, 6, 6));
		$this->addPrimarySystem(5, new CargoBay(4, 10));
		$this->addPrimarySystem(6, new LightParticleBeamShip(4, 2, 1, 0, 360));
		$this->addPrimarySystem(7, new LightParticleBeamShip(4, 2, 1, 0, 360));
		
		$this->addFrontSystem(8, new LaserCutter(3, 6, 4, 270, 90));
		$this->addFrontSystem(9, new LaserCutter(3, 6, 4, 270, 90));
		$this->addFrontSystem(10, new LightParticleBeamShip(3, 2, 1, 270, 90));
		$this->addFrontSystem(11, new LightParticleBeamShip(3, 2, 1, 270, 90));
		$this->addFrontSystem(12, new NexusRangedBoltTorpedo(3, 5, 2, 270, 90));
		//$this->addFrontSystem(new Hangar(3, 3));
		//$this->addFrontSystem(new CargoBay(3, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(13, $cargoBay);
			$hangar = new Hangar(3, 3, 3);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(14, $hangar);
					
		$this->addAftSystem(15, new LaserCutter(3, 6, 4, 90, 270));
		$this->addAftSystem(16, new LaserCutter(3, 6, 4, 90, 270));
		$this->addAftSystem(17, new LightParticleBeamShip(3, 2, 1, 90, 270));
		$this->addAftSystem(18, new LightParticleBeamShip(3, 2, 1, 90, 270));
		$this->addAftSystem(19, new NexusRangedBoltTorpedo(3, 5, 2, 90, 270));
		//$this->addAftSystem(new Hangar(3, 3));
		//$this->addAftSystem(new CargoBay(3, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(20, $cargoBay);
			$hangar = new Hangar(3, 3, 3);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(21, $hangar);
								
		$this->addLeftSystem(22, new LaserCutter(3, 6, 4, 180, 360));
		$this->addLeftSystem(23, new LaserCutter(3, 6, 4, 180, 360));
		$this->addLeftSystem(24, new LightParticleBeamShip(3, 2, 1, 180, 360));
		$this->addLeftSystem(25, new LightParticleBeamShip(3, 2, 1, 180, 360));
		$this->addLeftSystem(26, new NexusRangedBoltTorpedo(3, 5, 2, 180, 360));
		//$this->addLeftSystem(new Hangar(3, 3));
		//$this->addLeftSystem(new CargoBay(3, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(27, $cargoBay);
			$hangar = new Hangar(3, 3, 3);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(28, $hangar);
		
		$this->addRightSystem(29, new LaserCutter(3, 6, 4, 0, 180));
		$this->addRightSystem(30, new LaserCutter(3, 6, 4, 0, 180));
		$this->addRightSystem(31, new LightParticleBeamShip(3, 2, 1, 0, 180));
		$this->addRightSystem(32, new LightParticleBeamShip(3, 2, 1, 0, 180));
		$this->addRightSystem(33, new NexusRangedBoltTorpedo(3, 5, 2, 0, 180));
		//$this->addRightSystem(new Hangar(3, 3));
		//$this->addRightSystem(new CargoBay(3, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(34, $cargoBay);
			$hangar = new Hangar(3, 3, 3);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(35, $hangar);
		
		/*replaced by TAGed versions!		
		$this->addFrontSystem(new Structure( 3, 60));
		$this->addAftSystem(new Structure( 3, 60));
		$this->addLeftSystem(new Structure( 3, 60));
		$this->addRightSystem(new Structure( 3, 60));
		$this->addPrimarySystem(new Structure( 4, 98));
		*/
		$this->addPrimarySystem(37, new Structure( 4, 98));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(38, Structure::createAsOuter(3, 60, 270,90));
		$this->addAftSystem(39, Structure::createAsOuter(3, 60, 90, 270));
		$this->addLeftSystem(40, Structure::createAsOuter(3, 60, 180, 360));
		$this->addRightSystem(41, Structure::createAsOuter(3, 60, 0, 180));	
				
		$this->hitChart = array(			
			0=> array(
				10 => "Structure",
				11 => "Cargo Bay",
				12 => "Light Particle Beam",
				14 => "Hangar",
				16 => "Scanner",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				2 => "TAG:Laser Cutter",
				4 => "TAG:Light Particle Beam",
				5 => "TAG:Ranged Bolt Torpedo",
				7 => "TAG:Cargo Bay",
				9 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Laser Cutter",
				4 => "TAG:Light Particle Beam",
				5 => "TAG:Ranged Bolt Torpedo",
				7 => "TAG:Cargo Bay",
				9 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Laser Cutter",
				4 => "TAG:Light Particle Beam",
				5 => "TAG:Ranged Bolt Torpedo",
				7 => "TAG:Cargo Bay",
				9 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Laser Cutter",
				4 => "TAG:Light Particle Beam",
				5 => "TAG:Ranged Bolt Torpedo",
				7 => "TAG:Cargo Bay",
				9 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>