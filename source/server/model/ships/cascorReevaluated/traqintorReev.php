<?php declare(strict_types=1);
class traqintorReev extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->unofficial = true;     //official design with unofficial price change, to get the faction to balanced Tier 2 power level

		$this->pointCost = 2500;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Cascor Commonwealth (reevaluated)";
		$this->phpclass = "traqintorReev";
		$this->shipClass = "Traqintor Waystation";
		$this->imagePath = "img/ships/CascorTaqintorWaystation.png";
		$this->canvasSize = 200; 
		$this->fighters = array("normal"=>48); 
		$this->isd = 2219;

		$this->shipSizeClass = 3; 
		$this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 20;
		$this->sideDefense = 20;
		

		$cnc = new CnC(5, 20, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(5, 20, 0, 0);//all-around by default
        $this->addPrimarySystem(1, $cnc);
		
		$this->addPrimarySystem(2, new Reactor(5, 26, 0, 0));
		$this->addPrimarySystem(3, new Scanner(5, 18, 5, 7));
		$this->addPrimarySystem(4, new Scanner(5, 18, 5, 7));
		$this->addPrimarySystem(5, new Hangar(5, 4, 1));
		$this->addPrimarySystem(6, new IonTorpedo(5, 5, 4, 0, 360));
		$this->addPrimarySystem(7, new IonTorpedo(5, 5, 4, 0, 360));

		//Forward	
		$this->addFrontSystem(8, new IonTorpedo(4, 5, 4, 300, 60));
		$this->addFrontSystem(9, new DualIonBolter(4, 4, 4, 300, 60));
		$this->addFrontSystem(10, new IonTorpedo(4, 5, 4, 300, 60));
		$this->addFrontSystem(11, new IonCannon(4, 6, 4, 300, 60));
		$this->addFrontSystem(12, new IonCannon(4, 6, 4, 300, 60));		
			/*Cargo Bays, Hangars and SubReactors need to have arc defined for TAG to work*/
			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 300;
			$cargoBay->endArc = 60;
			$this->addFrontSystem(13, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = 300;
			$subReactor->endArc = 60;
			$this->addFrontSystem(14, $subReactor);
			$hangar = new Hangar(4, 6, 6);			
			$hangar->startArc = 300;
			$hangar->endArc = 60;
			$this->addFrontSystem(15, $hangar);

		
		//Aft
		$this->addAftSystem(16, new IonTorpedo(4, 5, 4, 120, 240));
		$this->addAftSystem(17, new DualIonBolter(4, 4, 4, 120, 240));
		$this->addAftSystem(18, new IonTorpedo(4, 5, 4, 120, 240));
		$this->addAftSystem(19, new IonCannon(4, 6, 4, 120, 240));
		$this->addAftSystem(20, new IonCannon(4, 6, 4, 120, 240));
			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 120;
			$cargoBay->endArc = 240;
			$this->addAftSystem(21, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 25, 0, 0);
			$subReactor->startArc = 120;
			$subReactor->endArc = 240;
			$this->addAftSystem(22, $subReactor);
			$hangar = new Hangar(5, 6, 6);	
			$hangar->startArc = 120;
			$hangar->endArc = 240;
			$this->addAftSystem(23, $hangar);		

		//Fwd Port
			$hangar = new Hangar(4, 6, 6);	
			$hangar->startArc = 270;
			$hangar->endArc = 360;
			$hangar->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc					
			$hangar->setStructureHome(array(1, 3));				
			$this->addLeftFrontSystem(24, $hangar);
			$subReactor = new SubReactorUniversal(5, 14, 0, 0);
			$subReactor->startArc = 270;
			$subReactor->endArc = 360;
			$subReactor->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc					
			$subReactor->setStructureHome(array(1, 3));				
			$this->addLeftFrontSystem(25, $subReactor);	
			$bolter1 = new DualIonBolter(5, 4, 4, 270, 360);
			$bolter1->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc					
			$bolter1->setStructureHome(array(1, 3));	
			$this->addLeftFrontSystem(26, $bolter1);
			$bolter2 = new DualIonBolter(5, 4, 4, 270, 360);
			$bolter2->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc					
			$bolter2->setStructureHome(array(1, 3));	
			$this->addLeftFrontSystem(27, $bolter2);												


		//Port Section
		$this->addLeftSystem(28, new IonTorpedo(4, 5, 4, 210, 330));
		$this->addLeftSystem(29, new DualIonBolter(4, 4, 4, 210, 330));
		$this->addLeftSystem(30, new IonTorpedo(4, 5, 4, 210, 330));
		$this->addLeftSystem(31, new IonCannon(4, 6, 4, 210, 330));
		$this->addLeftSystem(32, new IonCannon(4, 6, 4, 210, 330));
			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 210;
			$cargoBay->endArc = 330;
			$this->addLeftSystem(33, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = 210;
			$subReactor->endArc = 330;
			$this->addLeftSystem(34, $subReactor);
			$hangar = new Hangar(5, 6, 6);
			$hangar->startArc = 210;
			$hangar->endArc = 330;
			$this->addLeftSystem(35, $hangar);			


		//Aft Port
			$hangar = new Hangar(4, 6, 6);	
			$hangar->startArc = 180;
			$hangar->endArc = 270;
			$hangar->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc					
			$hangar->setStructureHome(array(2, 3));				
			$this->addLeftAftSystem(36, $hangar);
			$subReactor = new SubReactorUniversal(5, 14, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 270;
			$subReactor->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc					
			$subReactor->setStructureHome(array(2, 3));				
			$this->addLeftAftSystem(37, $subReactor);	
			$bolter1 = new DualIonBolter(5, 4, 4, 180, 270);
			$bolter1->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc					
			$bolter1->setStructureHome(array(2, 3));	
			$this->addLeftAftSystem(38, $bolter1);
			$bolter2 = new DualIonBolter(5, 4, 4, 180, 270);
			$bolter2->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc					
			$bolter2->setStructureHome(array(2, 3));	
			$this->addLeftAftSystem(39, $bolter2);	


		//Fwd Stbd
			$hangar = new Hangar(4, 6, 6);	
			$hangar->startArc = 0;
			$hangar->endArc = 90;
			$hangar->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc					
			$hangar->setStructureHome(array(1, 4));				
			$this->addRightFrontSystem(40, $hangar);
			$subReactor = new SubReactorUniversal(5, 14, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 90;
			$subReactor->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc					
			$subReactor->setStructureHome(array(1, 4));				
			$this->addRightFrontSystem(41, $subReactor);	
			$bolter1 = new DualIonBolter(5, 4, 4, 0, 90);
			$bolter1->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc					
			$bolter1->setStructureHome(array(1, 4));	
			$this->addRightFrontSystem(42, $bolter1);
			$bolter2 = new DualIonBolter(5, 4, 4, 0, 90);
			$bolter2->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc					
			$bolter2->setStructureHome(array(1, 4));	
			$this->addRightFrontSystem(43, $bolter2);	


		//Stbd Section
		$this->addRightSystem(44, new IonTorpedo(4, 5, 4, 30, 150));
		$this->addRightSystem(45, new DualIonBolter(4, 4, 4, 30, 150));
		$this->addRightSystem(46, new IonTorpedo(4, 5, 4, 30, 150));
		$this->addRightSystem(47, new IonCannon(4, 6, 4, 30, 150));
		$this->addRightSystem(48, new IonCannon(4, 6, 4, 30, 150));
			$cargoBay = new CargoBay(4, 25);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(49, $cargoBay);
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(50, $subReactor);
			$hangar = new Hangar(5, 6);	
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(51, $hangar);		
	

		//Fwd Stbd
			$hangar = new Hangar(4, 6, 6);	
			$hangar->startArc = 90;
			$hangar->endArc = 180;
			$hangar->overkillArcStructures = array(2, 4); //overkill spills to whichever Port quarter is in arc					
			$hangar->setStructureHome(array(2, 4));				
			$this->addRightAftSystem(52, $hangar);
			$subReactor = new SubReactorUniversal(5, 14, 0, 0);
			$subReactor->startArc = 90;
			$subReactor->endArc = 180;
			$subReactor->overkillArcStructures = array(2, 4); //overkill spills to whichever Port quarter is in arc					
			$subReactor->setStructureHome(array(2, 4));				
			$this->addRightAftSystem(53, $subReactor);	
			$bolter1 = new DualIonBolter(5, 4, 4, 90, 180);
			$bolter1->overkillArcStructures = array(2, 4); //overkill spills to whichever Port quarter is in arc					
			$bolter1->setStructureHome(array(2, 4));	
			$this->addRightAftSystem(54, $bolter1);
			$bolter2 = new DualIonBolter(5, 4, 4, 90, 180);
			$bolter2->overkillArcStructures = array(2, 4); //overksill spills to whichever Port quarter is in arc					
			$bolter2->setStructureHome(array(2, 4));	
			$this->addRightAftSystem(55, $bolter2);			


		$this->addPrimarySystem(57, new Structure( 5, 120));
		$this->addFrontSystem(58, Structure::createAsOuter(4, 120, 300, 60));
		$this->addAftSystem(59, Structure::createAsOuter(4, 120, 120, 240));
		$this->addLeftSystem(60, Structure::createAsOuter(4, 120, 210, 330));
		$this->addRightSystem(61, Structure::createAsOuter(4, 120, 30, 150));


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
		
		
		}
    }
?>
