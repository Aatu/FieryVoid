<?php declare(strict_types=1);
class CraytanOlipan extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 450;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Craytan Union (early)";
		$this->phpclass = "CraytanOlipan";
		$this->shipClass = "Olipan Supply Post";
		$this->imagePath = "img/ships/Nexus/craytan_olipan.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 1999;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

        $this->fighters = array("assault shuttles"=>12);

		$this->forwardDefense = 19;
		$this->sideDefense = 19;

		$this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 16, 5, 5));
		$this->addPrimarySystem(3, new Hangar(4, 6, 6));
		$this->addPrimarySystem(4, new CargoBay(4, 42));
		$this->addPrimarySystem(5, new Magazine(4, 24));
		
		$this->addFrontSystem(6, new NexusCIDS(4, 4, 2, 270, 90));
		$this->addFrontSystem(7, new NexusCIDS(4, 4, 2, 270, 90));
		$this->addFrontSystem(8, new NexusMedSentryGun(4, 6, 2, 270, 90));
		$this->addFrontSystem(9, new NexusMedSentryGun(4, 6, 2, 270, 90));
		//$this->addFrontSystem(new Hangar(4, 3));
		//$this->addFrontSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(10, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(11, $hangar);
					
		$this->addAftSystem(12, new NexusCIDS(4, 4, 2, 90, 270));
		$this->addAftSystem(13, new NexusCIDS(4, 4, 2, 90, 270));
		$this->addAftSystem(14, new NexusMedSentryGun(4, 6, 2, 90, 270));
		$this->addAftSystem(15, new NexusMedSentryGun(4, 6, 2, 90, 270));
		//$this->addAftSystem(new Hangar(4, 3));
		//$this->addAftSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(16, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(17, $hangar);
								
		$this->addLeftSystem(18, new NexusCIDS(4, 4, 2, 180, 360));
		$this->addLeftSystem(19, new NexusCIDS(4, 4, 2, 180, 360));
		$this->addLeftSystem(20, new NexusMedSentryGun(4, 6, 2, 180, 360));
		$this->addLeftSystem(21, new NexusMedSentryGun(4, 6, 2, 180, 360));
		//$this->addLeftSystem(new Hangar(4, 3));
		//$this->addLeftSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(22, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(23, $hangar);
		
		$this->addRightSystem(24, new NexusCIDS(4, 4, 2, 0, 180));
		$this->addRightSystem(25, new NexusCIDS(4, 4, 2, 0, 180));
		$this->addRightSystem(26, new NexusMedSentryGun(4, 6, 2, 0, 180));
		$this->addRightSystem(27, new NexusMedSentryGun(4, 6, 2, 0, 180));
		//$this->addRightSystem(new Hangar(4, 3));
		//$this->addRightSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(28, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(29, $hangar);
		
		/*replaced by TAGed versions!			
		$this->addFrontSystem(new Structure( 4, 64));
		$this->addAftSystem(new Structure( 4, 64));
		$this->addLeftSystem(new Structure( 4, 64));
		$this->addRightSystem(new Structure( 4, 64));
		$this->addPrimarySystem(new Structure( 4, 80));
		*/
		$this->addPrimarySystem(31, new Structure( 4, 80));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(32, Structure::createAsOuter(4, 64, 270,90));
		$this->addAftSystem(33, Structure::createAsOuter(4, 64, 90, 270));
		$this->addLeftSystem(34, Structure::createAsOuter(4, 64, 180, 360));
		$this->addRightSystem(35, Structure::createAsOuter(4, 64, 0, 180));	
		
		$this->hitChart = array(			
			0=> array(
				7 => "Structure",
				9 => "Magazine",
				12 => "Cargo Bay",
				14 => "Hangar",
				16 => "Scanner",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "TAG:Cargo Bay",
				6 => "TAG:Close-In Defense System",
				8 => "TAG:Medium Sentry Gun",
				10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
				
			),
			2=> array(
				4 => "TAG:Cargo Bay",
				6 => "TAG:Close-In Defense System",
				8 => "TAG:Medium Sentry Gun",
				10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				4 => "TAG:Cargo Bay",
				6 => "TAG:Close-In Defense System",
				8 => "TAG:Medium Sentry Gun",
				10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "TAG:Cargo Bay",
				6 => "TAG:Close-In Defense System",
				8 => "TAG:Medium Sentry Gun",
				10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>