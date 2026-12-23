<?php declare(strict_types=1);
class BrixadiiBase2108 extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 875;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Brixadii Clans";
		$this->phpclass = "BrixadiiBase2108";
		$this->shipClass = "Kraxdonrath Combat Base";
		$this->imagePath = "img/ships/Nexus/brixadii_combat_station.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 2108;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 16;
		$this->sideDefense = 16;

		$this->addPrimarySystem(0, new Reactor(5, 32, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 20, 6, 6));
		$this->addPrimarySystem(3, new Scanner(5, 20, 6, 6));
		$this->addPrimarySystem(4, new Hangar(5, 6));
		$this->addPrimarySystem(5, new ScatterPulsar(5, 4, 2, 0, 360));
		$this->addPrimarySystem(6, new ScatterPulsar(5, 4, 2, 0, 360));
		$this->addPrimarySystem(7, new ScatterPulsar(5, 4, 2, 0, 360));
		$this->addPrimarySystem(8, new ScatterPulsar(5, 4, 2, 0, 360));
		$this->addPrimarySystem(9, new ParticleHammer(5, 12, 6, 0, 360));
		$this->addPrimarySystem(10, new ParticleHammer(5, 12, 6, 0, 360));
		
		$this->addFrontSystem(11, new HvyParticleProjector(4, 8, 4, 270, 90));
		$this->addFrontSystem(12, new NexusChaffLauncher(4, 2, 1, 270, 90));
		$this->addFrontSystem(13, new EnergyPulsar(4, 6, 3, 270, 90));
		$this->addFrontSystem(14, new EnergyPulsar(4, 6, 3, 270, 90));
		$this->addFrontSystem(15, new NexusRangedKineticBoxLauncher(4, 10, 0, 270, 90));
		//$this->addFrontSystem(new Quarters(4, 12));
		//$this->addFrontSystem(new CargoBay(4, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(16, $cargoBay);
			$quarters = new Quarters(4, 12);
			$quarters->startArc = 270;
			$quarters->endArc = 90;
			$this->addFrontSystem(17, $quarters);
							
		$this->addAftSystem(18, new HvyParticleProjector(4, 8, 4, 90, 270));
		$this->addAftSystem(19, new NexusChaffLauncher(4, 2, 1, 90, 270));
		$this->addAftSystem(20, new EnergyPulsar(4, 6, 3, 90, 270));
		$this->addAftSystem(21, new EnergyPulsar(4, 6, 3, 90, 270));
		$this->addAftSystem(22, new NexusRangedKineticBoxLauncher(4, 10, 0, 90, 270));
		//$this->addAftSystem(new Quarters(4, 12));
		//$this->addAftSystem(new CargoBay(4, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(23, $cargoBay);
			$quarters = new Quarters(4, 12);
			$quarters->startArc = 90;
			$quarters->endArc = 270;
			$this->addAftSystem(24, $quarters);
							
		$this->addLeftSystem(25, new HvyParticleProjector(4, 8, 4, 180, 360));
		$this->addLeftSystem(26, new NexusChaffLauncher(4, 2, 1, 180, 360));
		$this->addLeftSystem(27, new EnergyPulsar(4, 6, 3, 180, 360));
		$this->addLeftSystem(28, new EnergyPulsar(4, 6, 3, 180, 360));
		$this->addLeftSystem(29, new NexusRangedKineticBoxLauncher(4, 10, 0, 180, 360));
		//$this->addLeftSystem(new Quarters(4, 12));
		//$this->addLeftSystem(new CargoBay(4, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(30, $cargoBay);
			$quarters = new Quarters(4, 12);
			$quarters->startArc = 180;
			$quarters->endArc = 360;
			$this->addLeftSystem(31, $quarters);
				
		$this->addRightSystem(32, new HvyParticleProjector(4, 8, 4, 0, 180));
		$this->addRightSystem(33, new NexusChaffLauncher(4, 2, 1, 0, 180));
		$this->addRightSystem(34, new EnergyPulsar(4, 6, 3, 0, 180));
		$this->addRightSystem(35, new EnergyPulsar(4, 6, 3, 0, 180));
		$this->addRightSystem(36, new NexusRangedKineticBoxLauncher(4, 10, 0, 0, 180));
		//$this->addRightSystem(new Quarters(4, 12));
		//$this->addRightSystem(new CargoBay(4, 10));

			$cargoBay = new CargoBay(4, 10);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(37, $cargoBay);
			$quarters = new Quarters(4, 12);
			$quarters->startArc = 0;
			$quarters->endArc = 180;
			$this->addRightSystem(38, $quarters);
				
		/*replaced by TAGed versions!
		$this->addFrontSystem(new Structure( 4, 60));
		$this->addAftSystem(new Structure( 4, 60));
		$this->addLeftSystem(new Structure( 4, 60));
		$this->addRightSystem(new Structure( 4, 60));
		$this->addPrimarySystem(new Structure( 5, 88));
		*/
		$this->addPrimarySystem(40, new Structure( 5, 88));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(41, Structure::createAsOuter(4, 60, 270,90));
		$this->addAftSystem(42, Structure::createAsOuter(4, 60, 90, 270));
		$this->addLeftSystem(43, Structure::createAsOuter(4, 60, 180, 360));
		$this->addRightSystem(44, Structure::createAsOuter(4, 60, 0, 180));		
				
		$this->hitChart = array(			
			0=> array(
				6 => "Structure",
				8 => "Scatter Pulsar",
				13 => "Particle Hammer",
				14 => "Hangar",
				16 => "Scanner",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				1 => "TAG:Chaff Launcher",
				3 => "TAG:Heavy Particle Projector",
				6 => "TAG:Cargo Bay",
				8 => "TAG:Energy Pulsar",
				10 => "TAG:Ranged Kinetic Box Launcher",
				12 => "TAG:Quarters",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				1 => "TAG:Chaff Launcher",
				3 => "TAG:Heavy Particle Projector",
				6 => "TAG:Cargo Bay",
				8 => "TAG:Energy Pulsar",
				10 => "TAG:Ranged Kinetic Box Launcher",
				12 => "TAG:Quarters",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				1 => "TAG:Chaff Launcher",
				3 => "TAG:Heavy Particle Projector",
				6 => "TAG:Cargo Bay",
				8 => "TAG:Energy Pulsar",
				10 => "TAG:Ranged Kinetic Box Launcher",
				12 => "TAG:Quarters",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				1 => "TAG:Chaff Launcher",
				3 => "TAG:Heavy Particle Projector",
				6 => "TAG:Cargo Bay",
				8 => "TAG:Energy Pulsar",
				10 => "TAG:Ranged Kinetic Box Launcher",
				12 => "TAG:Quarters",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>