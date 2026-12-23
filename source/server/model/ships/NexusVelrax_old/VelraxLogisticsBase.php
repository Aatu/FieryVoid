<?php declare(strict_types=1);
class VelraxLogisticsBase extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 525;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Velrax Republic (early)";
		$this->phpclass = "VelraxLogisticsBase";
		$this->shipClass = "Ushrist Logistics Base";
		$this->imagePath = "img/ships/Nexus/velraxBase.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 2033;

        $this->notes = 'Fielded Hisskar Intra-System Transports prior to Ivren War';

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->fighters = array("normal"=>12, "superheavy"=>4);

		$this->forwardDefense = 18;
		$this->sideDefense = 18;

		$this->addPrimarySystem(0, new Reactor(3, 35, 0, 0));
		$this->addPrimarySystem(1, new CnC(3, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(3, 16, 5, 5));
		$this->addPrimarySystem(3, new Hangar(3, 6, 3));
		$this->addPrimarySystem(4, new CargoBay(3, 39));
		$this->addPrimarySystem(5, new NexusStableDart(3, 4, 1, 0, 360));
		$this->addPrimarySystem(6, new NexusStableDart(3, 4, 1, 0, 360));
		$this->addPrimarySystem(7, new NexusStableDart(3, 4, 1, 0, 360));
		
		$this->addFrontSystem(8, new NexusLaserSpear(3, 5, 3, 270, 90));
		$this->addFrontSystem(9, new NexusRangedPlasmaWave(3, 7, 4, 270, 90));
		$this->addFrontSystem(10, new NexusTwinIonGun(3, 4, 4, 270, 90));
		$this->addFrontSystem(11, new NexusTwinIonGun(3, 4, 4, 270, 90));
		//$this->addFrontSystem(new Hangar(3, 6));
		//$this->addFrontSystem(new CargoBay(3, 36));

			$cargoBay = new CargoBay(3, 36);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(12, $cargoBay);
			$hangar = new Hangar(3, 6, 3);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(13, $hangar);
			$catapult = new Catapult(3, 6);
			$catapult->startArc = 270;
			$catapult->endArc = 90;
			$this->addFrontSystem(14, $catapult);

		$this->addAftSystem(15, new NexusLaserSpear(3, 5, 3, 90, 270));
		$this->addAftSystem(16, new NexusRangedPlasmaWave(3, 7, 4, 90, 270));
		$this->addAftSystem(17, new NexusTwinIonGun(3, 4, 4, 90, 270));
		$this->addAftSystem(18, new NexusTwinIonGun(3, 4, 4, 90, 270));
		//$this->addAftSystem(new Hangar(3, 6));
		//$this->addAftSystem(new CargoBay(3, 36));
					
			$cargoBay = new CargoBay(3, 36);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(19, $cargoBay);
			$hangar = new Hangar(3, 6, 3);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(20, $hangar);
			$catapult = new Catapult(3, 6);
			$catapult->startArc = 90;
			$catapult->endArc = 270;
			$this->addAftSystem(21, $catapult);
			
		$this->addLeftSystem(22, new NexusLaserSpear(3, 5, 3, 180, 360));
		$this->addLeftSystem(23, new NexusRangedPlasmaWave(3, 7, 4, 180, 360));
		$this->addLeftSystem(24, new NexusTwinIonGun(3, 4, 4, 180, 360));
		$this->addLeftSystem(25, new NexusTwinIonGun(3, 4, 4, 180, 360));
		//$this->addLeftSystem(new Hangar(3, 6));
		//$this->addLeftSystem(new CargoBay(3, 36));
						
			$cargoBay = new CargoBay(3, 36);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(26, $cargoBay);
			$hangar = new Hangar(3, 6, 3);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(27, $hangar);
			$catapult = new Catapult(3, 6);
			$catapult->startArc = 180;
			$catapult->endArc = 360;
			$this->addLeftSystem(28, $catapult);
					
		$this->addRightSystem(29, new NexusLaserSpear(3, 5, 3, 0, 180));
		$this->addRightSystem(30, new NexusRangedPlasmaWave(3, 7, 4, 0, 180));
		$this->addRightSystem(31, new NexusTwinIonGun(3, 4, 4, 0, 180));
		$this->addRightSystem(32, new NexusTwinIonGun(3, 4, 4, 0, 180));
		//$this->addRightSystem(new Hangar(3, 6));
		//$this->addRightSystem(new CargoBay(3, 36));

			$cargoBay = new CargoBay(3, 36);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(33, $cargoBay);
			$hangar = new Hangar(3, 6, 3);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(34, $hangar);
			$catapult = new Catapult(3, 6);
			$catapult->startArc = 0;
			$catapult->endArc = 180;
			$this->addRightSystem(35, $catapult);
				
		/*replaced by TAGed versions!		
		$this->addFrontSystem(new Structure( 3, 70));
		$this->addAftSystem(new Structure( 3, 70));
		$this->addLeftSystem(new Structure( 3, 70));
		$this->addRightSystem(new Structure( 3, 70));
		$this->addPrimarySystem(new Structure( 3, 86));
		*/
		$this->addPrimarySystem(37, new Structure( 3, 86));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(38, Structure::createAsOuter(3, 70, 270,90));
		$this->addAftSystem(39, Structure::createAsOuter(3, 70, 90, 270));
		$this->addLeftSystem(40, Structure::createAsOuter(3, 70, 180, 360));
		$this->addRightSystem(41, Structure::createAsOuter(3, 70, 0, 180));	
											
		$this->hitChart = array(			
			0=> array(
				9 => "Structure",
				11 => "Dart Interceptor",
				12 => "Hangar",
				15 => "Cargo Bay",
				17 => "Scanner",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				2 => "TAG:Laser Spear",
				4 => "TAG:Twin Ion Gun",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Catapult",
				12 => "TAG:Ranged Plasma Wave",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Laser Spear",
				4 => "TAG:Twin Ion Gun",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Catapult",
				12 => "TAG:Ranged Plasma Wave",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Laser Spear",
				4 => "TAG:Twin Ion Gun",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Catapult",
				12 => "TAG:Ranged Plasma Wave",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Laser Spear",
				4 => "TAG:Twin Ion Gun",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Catapult",
				12 => "TAG:Ranged Plasma Wave",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>