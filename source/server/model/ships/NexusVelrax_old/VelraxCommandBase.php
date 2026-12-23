<?php declare(strict_types=1);
class VelraxCommandBase extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 800;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Velrax Republic (early)";
		$this->phpclass = "VelraxCommandBase";
		$this->shipClass = "Toreshk Command Base";
		$this->imagePath = "img/ships/Nexus/velraxBase.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 2061;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->fighters = array("normal"=>24, "superheavy"=>4);

		$this->forwardDefense = 18;
		$this->sideDefense = 18;

		$this->addPrimarySystem(0, new Reactor(4, 35, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 24, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 16, 6, 5));
		$this->addPrimarySystem(3, new Scanner(4, 16, 6, 5));
		$this->addPrimarySystem(4, new Hangar(4, 6, 3));
		$this->addPrimarySystem(5, new CargoBay(4, 21));
		$this->addPrimarySystem(6, new NexusStableDart(4, 4, 1, 0, 360));
		$this->addPrimarySystem(7, new NexusStableDart(4, 4, 1, 0, 360));
		$this->addPrimarySystem(8, new NexusStableDart(4, 4, 1, 0, 360));
		
		$this->addFrontSystem(9, new NexusHeavyLaserSpear(3, 6, 4, 270, 90));
		$this->addFrontSystem(10, new NexusRangedPlasmaWave(3, 7, 4, 270, 90));
		$this->addFrontSystem(11, new NexusTwinIonGun(3, 4, 4, 270, 90));
		$this->addFrontSystem(12, new NexusTwinIonGun(3, 4, 4, 270, 90));
		//$this->addFrontSystem(new Hangar(3, 9));
		//$this->addFrontSystem(new CargoBay(3, 24));

			$cargoBay = new CargoBay(3, 24);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(13, $cargoBay);
			$hangar = new Hangar(3, 9, 6);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(14, $hangar);
			$catapult = new Catapult(3, 6);
			$catapult->startArc = 90;
			$catapult->endArc = 270;
			$this->addFrontSystem(15, $catapult);

		$this->addAftSystem(16, new NexusHeavyLaserSpear(3, 6, 4, 90, 270));
		$this->addAftSystem(17, new NexusRangedPlasmaWave(3, 7, 4, 90, 270));
		$this->addAftSystem(18, new NexusTwinIonGun(3, 4, 4, 90, 270));
		$this->addAftSystem(19, new NexusTwinIonGun(3, 4, 4, 90, 270));
		//$this->addAftSystem(new Hangar(3, 6));
		//$this->addAftSystem(new CargoBay(3, 24));
					
			$cargoBay = new CargoBay(3, 24);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(20, $cargoBay);
			$hangar = new Hangar(3, 9, 6);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(21, $hangar);
			$catapult = new Catapult(3, 6);
			$catapult->startArc = 90;
			$catapult->endArc = 270;
			$this->addAftSystem(22, $catapult);

		$this->addLeftSystem(23, new NexusHeavyLaserSpear(3, 6, 4, 180, 360));
		$this->addLeftSystem(24, new NexusRangedPlasmaWave(3, 7, 4, 180, 360));
		$this->addLeftSystem(25, new NexusTwinIonGun(3, 4, 4, 180, 360));
		$this->addLeftSystem(26, new NexusTwinIonGun(3, 4, 4, 180, 360));
		//$this->addLeftSystem(new Hangar(3, 6));
		//$this->addLeftSystem(new CargoBay(3, 24));
						
			$cargoBay = new CargoBay(3, 24);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(27, $cargoBay);
			$hangar = new Hangar(3, 9, 6);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(28, $hangar);
			$catapult = new Catapult(3, 6);
			$catapult->startArc = 180;
			$catapult->endArc = 360;
			$this->addLeftSystem(29, $catapult);
					
		$this->addRightSystem(30, new NexusHeavyLaserSpear(3, 6, 4, 0, 180));
		$this->addRightSystem(31, new NexusRangedPlasmaWave(3, 7, 4, 0, 180));
		$this->addRightSystem(32, new NexusTwinIonGun(3, 4, 4, 0, 180));
		$this->addRightSystem(33, new NexusTwinIonGun(3, 4, 4, 0, 180));
		//$this->addRightSystem(new Hangar(3, 6));
		//$this->addRightSystem(new CargoBay(3, 24));

			$cargoBay = new CargoBay(3, 24);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(34, $cargoBay);
			$hangar = new Hangar(3, 9, 6);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(35, $hangar);
			$catapult = new Catapult(3, 6);
			$catapult->startArc = 0;
			$catapult->endArc = 180;
			$this->addRightSystem(36, $catapult);
				
		/*replaced by TAGed versions!		
		$this->addFrontSystem(new Structure( 3, 70));
		$this->addAftSystem(new Structure( 3, 70));
		$this->addLeftSystem(new Structure( 3, 70));
		$this->addRightSystem(new Structure( 3, 70));
		$this->addPrimarySystem(new Structure( 4, 86));
		*/
		$this->addPrimarySystem(38, new Structure( 4, 86));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(39, Structure::createAsOuter(3, 70, 270,90));
		$this->addAftSystem(40, Structure::createAsOuter(3, 70, 90, 270));
		$this->addLeftSystem(41, Structure::createAsOuter(3, 70, 180, 360));
		$this->addRightSystem(42, Structure::createAsOuter(3, 70, 0, 180));	
									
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
				3 => "TAG:Heavy Laser Spear",
				5 => "TAG:Twin Ion Gun",
				7 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Catapult",
				12 => "TAG:Ranged Plasma Wave",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				3 => "TAG:Heavy Laser Spear",
				5 => "TAG:Twin Ion Gun",
				7 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Catapult",
				12 => "TAG:Ranged Plasma Wave",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				3 => "TAG:Heavy Laser Spear",
				5 => "TAG:Twin Ion Gun",
				7 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Catapult",
				12 => "TAG:Ranged Plasma Wave",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				3 => "TAG:Heavy Laser Spear",
				5 => "TAG:Twin Ion Gun",
				7 => "TAG:Hangar",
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