<?php declare(strict_types=1);
class ProtectorateCivilianBase extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 450;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Minbari Protectorate";
		$this->phpclass = "ProtectorateCivilianBase";
		$this->shipClass = "Civilian Base";
		$this->imagePath = "img/ships/MinbariCivBase.png";
		$this->canvasSize = 200;
		$this->fighters = array("heavy"=>6, "flyers"=>4); 

		$this->shipSizeClass = 3; 
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->unofficial = true;
		$this->isd = 2240;

		$this->forwardDefense = 18;
		$this->sideDefense = 18;


		$this->canvasSize = 280; 

		$this->addFrontSystem(0, new Structure( 3, 50));
		$this->addAftSystem(1, new Structure( 3, 50));
		$this->addLeftSystem(2, new Structure( 3, 50));
		$this->addRightSystem(3, new Structure( 3, 50));
		$this->addPrimarySystem(5, new Structure( 5, 70));
		
		$this->hitChart = array(			
			0=> array(
				9 => "Structure",
				13 => "Cargo Bay",
				14 => "Hangar",
				16 => "Scanner",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				2 => "TAG:Fusion Cannon",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				9 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Fusion Cannon",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				9 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Fusion Cannon",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				9 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Fusion Cannon",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				9 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
		);


		$this->addPrimarySystem(6, new Reactor(5, 9, 0, 0));
		$this->addPrimarySystem(7, new CnC(5, 15, 0, 0)); 
		$this->addPrimarySystem(8, new Scanner(5, 14, 3, 6));
		$this->addPrimarySystem(9, new Hangar(5, 6));
		$this->addPrimarySystem(10, new CargoBay(5, 36));

		$this->addFrontSystem(11, new FusionCannon(3, 8, 1, 270, 90));
		$this->addFrontSystem(12, new FusionCannon(3, 8, 1, 270, 90));
		//$this->addFrontSystem(new Hangar(3, 1));
		//$this->addFrontSystem(new CargoBay(3, 36));
		//$this->addFrontSystem(new SubReactorUniversal(3, 6, 0, 0));

			$hangar = new Hangar(3, 1);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(13, $hangar);
			$cargoBay = new CargoBay(3, 36);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(14, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 6, 0, 0);
			$subReactor->startArc = 270;
			$subReactor->endArc = 90;
			$this->addFrontSystem(15, $subReactor);	

		$this->addAftSystem(16, new FusionCannon(3, 8, 1, 90, 270));
		$this->addAftSystem(17, new FusionCannon(3, 8, 1, 90, 270));
		//$this->addAftSystem(new Hangar(3, 1));
		//$this->addAftSystem(new CargoBay(3, 36));
		//$this->addAftSystem(new SubReactorUniversal(3, 6, 0, 0));

			$hangar = new Hangar(3, 1);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(18, $hangar);
			$cargoBay = new CargoBay(3, 36);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(19, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 6, 0, 0);
			$subReactor->startArc = 90;
			$subReactor->endArc = 270;
			$this->addAftSystem(20, $subReactor);		
		
		$this->addRightSystem(21, new FusionCannon(3, 8, 1, 0, 180));
		$this->addRightSystem(22, new FusionCannon(3, 8, 1, 0, 180));
		//$this->addRightSystem(new Hangar(3, 1));
		//$this->addRightSystem(new CargoBay(3, 36));
		//$this->addRightSystem(new SubReactorUniversal(3, 6, 0, 0));

			$hangar = new Hangar(3, 1);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(23, $hangar);
			$cargoBay = new CargoBay(3, 36);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(24, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 6, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(25, $subReactor);
		
		$this->addLeftSystem(26, new FusionCannon(3, 8, 1, 180, 0));
		$this->addLeftSystem(27, new FusionCannon(3, 8, 1, 180, 0));
		//$this->addLeftSystem(new Hangar(3, 1));
		//$this->addLeftSystem(new CargoBay(3, 36));
		//$this->addLeftSystem(new SubReactorUniversal(3, 6, 0, 0));

			$hangar = new Hangar(3, 1);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(28, $hangar);
			$cargoBay = new CargoBay(3, 36);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(29, $cargoBay);
			$subReactor = new SubReactorUniversal(3, 6, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 360;
			$this->addLeftSystem(30, $subReactor);		
		}
    }
?>
