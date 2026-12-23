<?php declare(strict_types=1);
class MakarSraeloonRefit2Rail extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 800;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Makar Federation";
		$this->phpclass = "MakarSraeloonRefit2Rail";
		$this->shipClass = "Sraeloon Station (2108)";
		$this->imagePath = "img/ships/Nexus/makar_base.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 2108;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->fighters = array("normal"=>24);

		$this->forwardDefense = 18;
		$this->sideDefense = 18;

		$this->addPrimarySystem(0, new Reactor(4, 35, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 24, 0, 0));
		$this->addPrimarySystem(2, new ELINTScanner(4, 16, 5, 6));
		$this->addPrimarySystem(3, new ELINTScanner(4, 16, 5, 6));
		$this->addPrimarySystem(4, new Hangar(4, 6, 6));
		$this->addPrimarySystem(5, new HKControlNode(4, 15, 3, 4));
		$this->addPrimarySystem(6, new NexusPlasmaCharge(4, 7, 4, 0, 360));
		$this->addPrimarySystem(7, new NexusWaterCaster(4, 4, 1, 0, 360));
		$this->addPrimarySystem(8, new NexusWaterCaster(4, 4, 1, 0, 360));
		$this->addPrimarySystem(9, new NexusLightChargeCannon(4, 4, 1, 0, 360));
		$this->addPrimarySystem(10, new NexusLightChargeCannon(4, 4, 1, 0, 360));
		
		$this->addFrontSystem(11, new NexusLightXRayLaser(4, 3, 1, 270, 90));
		$this->addFrontSystem(12, new EWRangedDualHeavyRocketLauncher(4, 8, 4, 270, 90));
		$this->addFrontSystem(13, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addFrontSystem(14, new FighterRail(4, 3, 3, 0, 'normal'));

			$cargoBay = new CargoBay(4, 26);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(15, $cargoBay);
			$hangar = new Hangar(4, 1, 1);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(16, $hangar);

		$this->addAftSystem(17, new NexusLightXRayLaser(4, 3, 1, 90, 270));
		$this->addAftSystem(18, new EWRangedDualHeavyRocketLauncher(4, 8, 4, 90, 270));
		$this->addAftSystem(19, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addAftSystem(20, new FighterRail(4, 3, 3, 0, 'normal'));

			$cargoBay = new CargoBay(4, 26);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(21, $cargoBay);
			$hangar = new Hangar(4, 1, 1);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(22, $hangar);
					
		$this->addLeftSystem(23, new NexusLightXRayLaser(4, 3, 1, 180, 360));
		$this->addLeftSystem(24, new EWRangedDualHeavyRocketLauncher(4, 8, 4, 180, 360));
		$this->addLeftSystem(25, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addLeftSystem(26, new FighterRail(4, 3, 3, 0, 'normal'));

			$cargoBay = new CargoBay(4, 26);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(27, $cargoBay);
			$hangar = new Hangar(4, 1, 1);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(28, $hangar);
		
		$this->addRightSystem(29, new NexusLightXRayLaser(4, 3, 1, 0, 180));
		$this->addRightSystem(30, new EWRangedDualHeavyRocketLauncher(4, 8, 4, 0, 180));
		$this->addRightSystem(31, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addRightSystem(32, new FighterRail(4, 3, 3, 0, 'normal'));

			$cargoBay = new CargoBay(4, 26);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(33, $cargoBay);
			$hangar = new Hangar(4, 1, 1);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(34, $hangar);
		
		/*replaced by TAGed versions!		
		$this->addFrontSystem(new Structure( 4, 70));
		$this->addAftSystem(new Structure( 4, 70));
		$this->addLeftSystem(new Structure( 4, 70));
		$this->addRightSystem(new Structure( 4, 70));
		$this->addPrimarySystem(new Structure( 4, 98));
		*/
		$this->addPrimarySystem(36, new Structure( 4, 98));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(37, Structure::createAsOuter(4, 70, 270,90));
		$this->addAftSystem(38, Structure::createAsOuter(4, 70, 90, 270));
		$this->addLeftSystem(39, Structure::createAsOuter(4, 70, 180, 360));
		$this->addRightSystem(40, Structure::createAsOuter(4, 70, 0, 180));	
		
		$this->hitChart = array(			
			0=> array(
				8 => "Structure",
				9 => "Light Charge Cannon",
				10 => "Water Caster",
				14 => "Plasma Charge",
				15 => "Hangar",
				17 => "ELINT Scanner",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				2 => "TAG:Ranged Dual Heavy Rocket Launcher",
				4 => "TAG:Light X-Ray Laser",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Ranged Dual Heavy Rocket Launcher",
				4 => "TAG:Light X-Ray Laser",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Ranged Dual Heavy Rocket Launcher",
				4 => "TAG:Light X-Ray Laser",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Ranged Dual Heavy Rocket Launcher",
				4 => "TAG:Light X-Ray Laser",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>