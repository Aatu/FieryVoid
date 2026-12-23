<?php declare(strict_types=1);
class MakarSraeloonRefit extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 675;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Makar Federation (early)";
		$this->phpclass = "MakarSraeloonRefit";
		$this->shipClass = "Sraeloon Station (1963)";
			$this->variantOf = "Sraeloon Station";
			$this->occurence = "common";
		$this->imagePath = "img/ships/Nexus/makar_base.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 1963;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

//		$this->fighters = array("superheavy"=>4);
		$this->notes = 'Ramming damage is +33% greater due to large quantities of on board water.';

		$this->forwardDefense = 18;
		$this->sideDefense = 18;

		//Need this to boost the Qom Yomin ramming factor to account for all of the water on board
		//Qom Yomin manned units typically have a +33% to ram
	    $hitBonus = 0; //there is no bonus to hit
	    $rammingAttack = new RammingAttack(0, 0, 360, 465, $hitBonus, true, 0); //actual damage - NOT calculated, but designed (130)
		$this->addPrimarySystem(0, $rammingAttack);

		$this->addPrimarySystem(1, new Reactor(4, 35, 0, 0));
		$this->addPrimarySystem(2, new CnC(4, 24, 0, 0));
		$this->addPrimarySystem(3, new ELINTScanner(4, 16, 5, 5));
		$this->addPrimarySystem(4, new ELINTScanner(4, 16, 5, 5));
		$this->addPrimarySystem(5, new Hangar(4, 6, 6));
		$this->addPrimarySystem(6, new CargoBay(4, 15));
		$this->addPrimarySystem(7, new CargoBay(4, 30));
		$this->addPrimarySystem(8, new NexusWaterCaster(4, 4, 1, 0, 360));
		$this->addPrimarySystem(9, new NexusWaterCaster(4, 4, 1, 0, 360));
		$this->addPrimarySystem(10, new NexusLightChargeCannon(4, 4, 1, 0, 360));
		$this->addPrimarySystem(11, new NexusLightChargeCannon(4, 4, 1, 0, 360));
		
		$this->addFrontSystem(12, new NexusDefenseGun(4, 4, 1, 270, 90));
		$this->addFrontSystem(13, new EWRangedHeavyRocketLauncher(4, 6, 2, 270, 90));
		//$this->addFrontSystem(new Hangar(4, 1));
		//$this->addFrontSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(14, $cargoBay);
			$hangar = new Hangar(4, 1, 1);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(15, $hangar);
					
		$this->addAftSystem(16, new NexusDefenseGun(4, 4, 1, 90, 270));
		$this->addAftSystem(17, new EWRangedHeavyRocketLauncher(4, 6, 2, 90, 270));
		//$this->addAftSystem(new Hangar(4, 1));
		//$this->addAftSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(18, $cargoBay);
			$hangar = new Hangar(4, 1, 1);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(19, $hangar);
					
		$this->addLeftSystem(20, new NexusDefenseGun(4, 4, 1, 180, 360));
		$this->addLeftSystem(21, new EWRangedHeavyRocketLauncher(4, 6, 2, 180, 360));
		//$this->addLeftSystem(new Hangar(4, 1));
		//$this->addLeftSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(22, $cargoBay);
			$hangar = new Hangar(4, 1, 1);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(23, $hangar);
		
		$this->addRightSystem(24, new NexusDefenseGun(4, 4, 1, 0, 180));
		$this->addRightSystem(25, new EWRangedHeavyRocketLauncher(4, 6, 2, 0, 180));
		//$this->addRightSystem(new Hangar(4, 1));
		//$this->addRightSystem(new CargoBay(4, 36));

			$cargoBay = new CargoBay(4, 36);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(26, $cargoBay);
			$hangar = new Hangar(4, 1, 1);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(27, $hangar);
		
		/*replaced by TAGed versions!		
		$this->addFrontSystem(new Structure( 4, 64));
		$this->addAftSystem(new Structure( 4, 64));
		$this->addLeftSystem(new Structure( 4, 64));
		$this->addRightSystem(new Structure( 4, 64));
		$this->addPrimarySystem(new Structure( 4, 98));
		*/
		$this->addPrimarySystem(28, new Structure( 4, 98));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(29, Structure::createAsOuter(4, 64, 270,90));
		$this->addAftSystem(30, Structure::createAsOuter(4, 64, 90, 270));
		$this->addLeftSystem(31, Structure::createAsOuter(4, 64, 180, 360));
		$this->addRightSystem(32, Structure::createAsOuter(4, 64, 0, 180));	
						
		$this->hitChart = array(			
			0=> array(
				8 => "Structure",
				9 => "Light Charge Cannon",
				10 => "Water Caster",
				14 => "Cargo Bay",
				15 => "Hangar",
				17 => "ELINT Scanner",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				2 => "TAG:Ranged Heavy Rocket Launcher",
				4 => "TAG:Defense Gun",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Ranged Heavy Rocket Launcher",
				4 => "TAG:Defense Gun",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Ranged Heavy Rocket Launcher",
				4 => "TAG:Defense Gun",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Ranged Heavy Rocket Launcher",
				4 => "TAG:Defense Gun",
				5 => "TAG:Hangar",
				9 => "TAG:Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>