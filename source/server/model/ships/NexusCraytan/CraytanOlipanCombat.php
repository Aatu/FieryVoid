<?php declare(strict_types=1);
class CraytanOlipanCombat extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 900;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Nexus Craytan Union";
		$this->phpclass = "CraytanOlipanCombat";
		$this->shipClass = "Olipan Combat Base";
		$this->imagePath = "img/ships/Nexus/craytan_olipanRefit.png";
		$this->canvasSize = 140; 
		$this->unofficial = true;
		$this->isd = 2130;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

        $this->fighters = array("assault shuttles"=>6, "normal"=>18);

		$this->forwardDefense = 19;
		$this->sideDefense = 19;

		$this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 24, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 16, 6, 6));
		$this->addPrimarySystem(3, new Scanner(5, 16, 6, 6));
		$this->addPrimarySystem(4, new Hangar(5, 12, 12));
		$this->addPrimarySystem(5, new Magazine(5, 24));
		$this->addPrimarySystem(6, new NexusAssaultCannonBattery(5, 16, 10, 0, 360));
		
		$this->addFrontSystem(7, new NexusACIDS(4, 6, 2, 270, 90));
		$this->addFrontSystem(8, new NexusACIDS(4, 6, 2, 270, 90));
		$this->addFrontSystem(9, new NexusMedEnhPlasma(4, 6, 4, 270, 90));
		$this->addFrontSystem(10, new NexusHeavyEnhPlasma(4, 9, 5, 270, 90));
		//$this->addFrontSystem(new Hangar(4, 3));
		//$this->addFrontSystem(new CargoBay(4, 25));

			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(11, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(12, $hangar);
					
		$this->addAftSystem(13, new NexusACIDS(4, 6, 2, 90, 270));
		$this->addAftSystem(14, new NexusACIDS(4, 6, 2, 90, 270));
		$this->addAftSystem(15, new NexusMedEnhPlasma(4, 6, 4, 90, 270));
		$this->addAftSystem(16, new NexusHeavyEnhPlasma(4, 9, 5, 90, 270));
		//$this->addAftSystem(new Hangar(4, 3));
		//$this->addAftSystem(new CargoBay(4, 25));

			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(17, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(18, $hangar);
					
		$this->addLeftSystem(19, new NexusACIDS(4, 6, 2, 180, 360));
		$this->addLeftSystem(20, new NexusACIDS(4, 6, 2, 180, 360));
		$this->addLeftSystem(21, new NexusMedEnhPlasma(4, 6, 4, 180, 360));
		$this->addLeftSystem(22, new NexusHeavyEnhPlasma(4, 9, 5, 180, 360));
		//$this->addLeftSystem(new Hangar(4, 3));
		//$this->addLeftSystem(new CargoBay(4, 25));

			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(23, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(24, $hangar);
		
		$this->addRightSystem(25, new NexusACIDS(4, 6, 2, 0, 180));
		$this->addRightSystem(26, new NexusACIDS(4, 6, 2, 0, 180));
		$this->addRightSystem(27, new NexusMedEnhPlasma(4, 6, 4, 0, 180));
		$this->addRightSystem(28, new NexusHeavyEnhPlasma(4, 9, 5, 0, 180));
		//$this->addRightSystem(new Hangar(4, 3));
		//$this->addRightSystem(new CargoBay(4, 25));

			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(29, $cargoBay);
			$hangar = new Hangar(4, 3, 3);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(30, $hangar);
		
		/*replaced by TAGed versions!			
		$this->addFrontSystem(new Structure( 4, 64));
		$this->addAftSystem(new Structure( 4, 64));
		$this->addLeftSystem(new Structure( 4, 64));
		$this->addRightSystem(new Structure( 4, 64));
		$this->addPrimarySystem(new Structure( 5, 80));
		*/
		$this->addPrimarySystem(32, new Structure( 5, 80));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(33, Structure::createAsOuter(4, 64, 270,90));
		$this->addAftSystem(34, Structure::createAsOuter(4, 64, 90, 270));
		$this->addLeftSystem(35, Structure::createAsOuter(4, 64, 180, 360));
		$this->addRightSystem(36, Structure::createAsOuter(4, 64, 0, 180));	

		$this->hitChart = array(			
			0=> array(
				3 => "TAG:Cargo Bay",
				5 => "TAG:Advanced Close-In Defense System",
				7 => "TAG:Medium Enhanced Plasma",
				9 => "TAG:Heavy Enhanced Plasma",
				11 => "TAG:Hangar",
				18 => "Structure",
				20 => "C&C",
			),
			1=> array(
				3 => "TAG:Cargo Bay",
				5 => "TAG:Advanced Close-In Defense System",
				7 => "TAG:Medium Enhanced Plasma",
				9 => "TAG:Heavy Enhanced Plasma",
				11 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
				
			),
			2=> array(
				3 => "TAG:Cargo Bay",
				5 => "TAG:Advanced Close-In Defense System",
				7 => "TAG:Medium Enhanced Plasma",
				9 => "TAG:Heavy Enhanced Plasma",
				11 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				3 => "TAG:Cargo Bay",
				5 => "TAG:Advanced Close-In Defense System",
				7 => "TAG:Medium Enhanced Plasma",
				9 => "TAG:Heavy Enhanced Plasma",
				11 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				3 => "TAG:Cargo Bay",
				5 => "TAG:Advanced Close-In Defense System",
				7 => "TAG:Medium Enhanced Plasma",
				9 => "TAG:Heavy Enhanced Plasma",
				11 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>