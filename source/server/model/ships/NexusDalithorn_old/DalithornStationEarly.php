<?php declare(strict_types=1);
class DalithornStationEarly extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 650;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Dalithorn Commonwealth (early)";
		$this->phpclass = "DalithornStationEarly";
		$this->shipClass = "Caldorithorn Early Station";
			$this->variantOf = "Caldorithorn Station";
			$this->occurence = "common";
		$this->imagePath = "img/ships/Nexus/Dalithorn_Station2.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 1945;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->fighters = array("superheavy"=>4);

		$this->forwardDefense = 17;
		$this->sideDefense = 17;

		$this->addPrimarySystem(0, new Reactor(4, 25, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 25, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 14, 5, 6));
		$this->addPrimarySystem(3, new Hangar(4, 6, 6));
		$this->addPrimarySystem(4, new Magazine(4, 24));
		$this->addPrimarySystem(5, new NexusShatterGun(4, 2, 1, 0, 360));
		$this->addPrimarySystem(6, new NexusShatterGun(4, 2, 1, 0, 360));
		$this->addPrimarySystem(7, new NexusShatterGun(4, 2, 1, 0, 360));
		$this->addPrimarySystem(8, new NexusShatterGun(4, 2, 1, 0, 360));
		
		$this->addFrontSystem(9, new NexusCoilgun(4, 10, 4, 300, 60));
		$this->addFrontSystem(10, new NexusGasGun(4, 7, 2, 270, 90));
		$this->addFrontSystem(11, new NexusLightGasGun(4, 5, 1, 270, 90));
		//$this->addFrontSystem(new Catapult(4, 6));
		//$this->addFrontSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(12, $cargoBay);
			$catapult = new Catapult(4, 6);
			$catapult->startArc = 270;
			$catapult->endArc = 90;
			$this->addFrontSystem(13, $catapult);
					
		$this->addAftSystem(14, new NexusCoilgun(4, 10, 4, 120, 240));
		$this->addAftSystem(15, new NexusGasGun(4, 7, 2, 90, 270));
		$this->addAftSystem(16, new NexusLightGasGun(4, 5, 1, 90, 270));
		//$this->addAftSystem(new Catapult(4, 6));
		//$this->addAftSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(17, $cargoBay);
			$catapult = new Catapult(4, 6);
			$catapult->startArc = 90;
			$catapult->endArc = 270;
			$this->addAftSystem(18, $catapult);
								
		$this->addLeftSystem(19, new NexusCoilgun(4, 10, 4, 210, 330));
		$this->addLeftSystem(20, new NexusGasGun(4, 7, 2, 180, 360));
		$this->addLeftSystem(21, new NexusLightGasGun(4, 5, 1, 180, 360));
		//$this->addLeftSystem(new Catapult(4, 6));
		//$this->addLeftSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(22, $cargoBay);
			$catapult = new Catapult(4, 6);
			$catapult->startArc = 180;
			$catapult->endArc = 360;
			$this->addLeftSystem(23, $catapult);
		
		$this->addRightSystem(24, new NexusCoilgun(4, 10, 4, 30, 150));
		$this->addRightSystem(25, new NexusGasGun(4, 7, 2, 0, 180));
		$this->addRightSystem(26, new NexusLightGasGun(4, 5, 1, 0, 180));
		//$this->addRightSystem(new Catapult(4, 6));
		//$this->addRightSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(27, $cargoBay);
			$catapult = new Catapult(4, 6);
			$catapult->startArc = 0;
			$catapult->endArc = 180;
			$this->addRightSystem(28, $catapult);
		
		/*replaced by TAGed versions!		
		$this->addFrontSystem(new Structure( 4, 64));
		$this->addAftSystem(new Structure( 4, 64));
		$this->addLeftSystem(new Structure( 4, 64));
		$this->addRightSystem(new Structure( 4, 64));
		$this->addPrimarySystem(new Structure( 4, 80));
		*/
		$this->addPrimarySystem(30, new Structure( 4, 80));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(31, Structure::createAsOuter(4, 64, 270,90));
		$this->addAftSystem(32, Structure::createAsOuter(4, 64, 90, 270));
		$this->addLeftSystem(33, Structure::createAsOuter(4, 64, 180, 360));
		$this->addRightSystem(34, Structure::createAsOuter(4, 64, 0, 180));	
				
		$this->hitChart = array(			
			0=> array(
				8 => "Structure",
				10 => "Magazine",
				13 => "Shatter Gun",
				15 => "Hangar",
				17 => "Scanner",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				2 => "TAG:Coilgun",
				4 => "TAG:Light Gas Gun",
				5 => "TAG:Catapult",
				7 => "TAG:Gas Gun",
				10 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Coilgun",
				4 => "TAG:Light Gas Gun",
				5 => "TAG:Catapult",
				7 => "TAG:Gas Gun",
				10 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Coilgun",
				4 => "TAG:Light Gas Gun",
				5 => "TAG:Catapult",
				7 => "TAG:Gas Gun",
				10 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Coilgun",
				4 => "TAG:Light Gas Gun",
				5 => "TAG:Catapult",
				7 => "TAG:Gas Gun",
				10 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>