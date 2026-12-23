<?php declare(strict_types=1);
class Traqintor extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 2500;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Cascor Commonwealth";
		$this->phpclass = "Traqintor";
		$this->shipClass = "Traqintor Waystation";
		$this->imagePath = "img/ships/CascorTaqintorWaystation.png";
		$this->canvasSize = 200; 
		$this->fighters = array("normal"=>48); 
		$this->isd = 2219;
		$this->variantOf = "OBSOLETE";

		$this->shipSizeClass = 3; 
		$this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 20;
		$this->sideDefense = 20;



		/*replaced by TAGed versions!
		$this->addFrontSystem(new Structure( 4, 120));
		$this->addAftSystem(new Structure( 4, 120));
		$this->addLeftSystem(new Structure( 4, 120));
		$this->addRightSystem(new Structure( 4, 120));
		*/
		$this->addPrimarySystem(1, new Structure( 5, 120));
		$this->addFrontSystem(2, Structure::createAsOuter(4, 120, 270,90));
		$this->addAftSystem(3, Structure::createAsOuter(4, 120, 90, 270));
		$this->addLeftSystem(4, Structure::createAsOuter(4, 120, 180, 360));
		$this->addRightSystem(5, Structure::createAsOuter(4, 120, 0, 180));
		
		$this->hitChart = array(			
			0=> array(
				11 => "Structure",
				13 => "Ion Torpedo",
				14 => "Hangar",
				16 => "Scanner",
				18 => "Reactor",
				20 => "TAG:C&C",
			),
			1=> array(
				2 => "TAG:Ion Torpedo",
				4 => "TAG:Ion Cannon",
				6 => "TAG:Dual Ion Bolter",
				8 => "TAG:Cargo Bay",
			    9 => "TAG:Sub Reactor",
			    10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Ion Torpedo",
				4 => "TAG:Ion Cannon",
				6 => "TAG:Dual Ion Bolter",
				8 => "TAG:Cargo Bay",
			    9 => "TAG:Sub Reactor",
			    10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Ion Torpedo",
				4 => "TAG:Ion Cannon",
				6 => "TAG:Dual Ion Bolter",
				8 => "TAG:Cargo Bay",
			    9 => "TAG:Sub Reactor",
			    10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Ion Torpedo",
				4 => "TAG:Ion Cannon",
				6 => "TAG:Dual Ion Bolter",
				8 => "TAG:Cargo Bay",
			    9 => "TAG:Sub Reactor",
			    10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);


		/* let's replace this with appropriate two C&Cs!
		$this->addPrimarySystem(new ProtectedCnC(6, 40, 0, 0)); //originally 2 systems with sructure 20, armor 5 each
		*/
		$cnc = new CnC(5, 20, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(6, $cnc);
		$cnc = new SecondaryCnC(5, 20, 0, 0);//all-around by default
        $this->addPrimarySystem(7, $cnc);
		
		$this->addPrimarySystem(8, new Reactor(5, 26, 0, 0));
		$this->addPrimarySystem(9, new Scanner(5, 18, 5, 7));
		$this->addPrimarySystem(10, new Scanner(5, 18, 5, 7));
		$this->addPrimarySystem(11, new Hangar(5, 4, 1));
		$this->addPrimarySystem(12, new IonTorpedo(5, 5, 4, 0, 360));
		$this->addPrimarySystem(13, new IonTorpedo(5, 5, 4, 0, 360));
		
		
			/*Cargo Bays, Hangars and SubReactors need to have arc defined for TAG to work*/
			/*
		$this->addFrontSystem(new Hangar(4, 6));
		$this->addFrontSystem(new Hangar(5, 6));
		$this->addFrontSystem(new CargoBay(4, 25));
		$this->addFrontSystem(new SubReactorUniversal(5, 25, 0, 0)); //combining 2 original subreacotrs, from outer section (4/20) and inter-section (5/11)
		*/
			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(14, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 270;
			$subReactor->endArc = 90;
			$this->addFrontSystem(15, $subReactor);
			$hangar = new Hangar(4, 6);			
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(16, $hangar);
			$hangar = new Hangar(5, 6);			
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(17, $hangar);
		$this->addFrontSystem(18, new DualIonBolter(5, 4, 4, 270, 360));
		$this->addFrontSystem(19, new DualIonBolter(5, 4, 4, 0, 90));
		$this->addFrontSystem(20, new IonTorpedo(4, 5, 4, 300, 60));
		$this->addFrontSystem(21, new DualIonBolter(4, 4, 4, 300, 60));
		$this->addFrontSystem(22, new IonTorpedo(4, 5, 4, 300, 60));
		$this->addFrontSystem(23, new IonCannon(4, 6, 4, 300, 60));
		$this->addFrontSystem(24, new IonCannon(4, 6, 4, 300, 60));
		
		/*
		$this->addAftSystem(new Hangar(4, 6));
		$this->addAftSystem(new Hangar(5, 6));
		$this->addAftSystem(new CargoBay(4, 25));
		$this->addAftSystem(new SubReactorUniversal(5, 25, 0, 0)); //combining 2 original subreacotrs, from outer section (4/20) and inter-section (5/11)
		*/
			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(25, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 90;
			$subReactor->endArc = 270;
			$this->addAftSystem(26, $subReactor);
			$hangar = new Hangar(4, 6);	
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(27, $hangar);
			$hangar = new Hangar(5, 6);	
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(28, $hangar);
		$this->addAftSystem(29, new DualIonBolter(5, 4, 4, 90, 180));
		$this->addAftSystem(30, new DualIonBolter(5, 4, 4, 180, 270));
		$this->addAftSystem(31, new IonTorpedo(4, 5, 4, 120, 240));
		$this->addAftSystem(32, new DualIonBolter(4, 4, 4, 120, 240));
		$this->addAftSystem(33, new IonTorpedo(4, 5, 4, 120, 240));
		$this->addAftSystem(34, new IonCannon(4, 6, 4, 120, 240));
		$this->addAftSystem(35, new IonCannon(4, 6, 4, 120, 240));
		
		/*
		$this->addRightSystem(new Hangar(4, 6));
		$this->addRightSystem(new Hangar(5, 6));
		$this->addRightSystem(new CargoBay(4, 25));
		$this->addRightSystem(new SubReactorUniversal(5, 25, 0, 0)); //combining 2 original subreacotrs, from outer section (4/20) and inter-section (5/11)
		*/		
			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(36, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(37, $subReactor);
			$hangar = new Hangar(4, 6);	
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(38, $hangar);
			$hangar = new Hangar(5, 6);	
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(39, $hangar);
		$this->addRightSystem(40, new DualIonBolter(5, 4, 4, 0, 90));
		$this->addRightSystem(41, new DualIonBolter(5, 4, 4, 90, 180));
		$this->addRightSystem(42, new IonTorpedo(4, 5, 4, 30, 150));
		$this->addRightSystem(43, new DualIonBolter(4, 4, 4, 30, 150));
		$this->addRightSystem(44, new IonTorpedo(4, 5, 4, 30, 150));
		$this->addRightSystem(45, new IonCannon(4, 6, 4, 30, 150));
		$this->addRightSystem(46, new IonCannon(4, 6, 4, 30, 150));
		
		/*
		$this->addLeftSystem(new Hangar(4, 6));
		$this->addLeftSystem(new Hangar(5, 6));
		$this->addLeftSystem(new CargoBay(4, 25));
		$this->addLeftSystem(new SubReactorUniversal(5, 25, 0, 0)); //combining 2 original subreacotrs, from outer section (4/20) and inter-section (5/11)
				*/		
			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(47, $cargoBay);
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 360;
			$this->addLeftSystem(48, $subReactor);
			$hangar = new Hangar(4, 6);	
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(49, $hangar);
			$hangar = new Hangar(5, 6);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(50, $hangar);
		$this->addLeftSystem(51, new DualIonBolter(5, 4, 4, 270, 360));
		$this->addLeftSystem(52, new DualIonBolter(5, 4, 4, 180, 270));
		$this->addLeftSystem(53, new IonTorpedo(4, 5, 4, 210, 330));
		$this->addLeftSystem(54, new DualIonBolter(4, 4, 4, 210, 330));
		$this->addLeftSystem(55, new IonTorpedo(4, 5, 4, 210, 330));
		$this->addLeftSystem(56, new IonCannon(4, 6, 4, 210, 330));
		$this->addLeftSystem(57, new IonCannon(4, 6, 4, 210, 330));	
		}
    }
?>
