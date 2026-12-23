<?php declare(strict_types=1);
class WorthusNew extends SmallStarBaseFourSections{
	/*two-section weapons are simply moved to PRIMARY. Hit chart modified to make PRIMARY weapons hittable from outer chart. */
	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 2000;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Centauri Republic (WotCR)";
		$this->phpclass = "WorthusNew";
		$this->shipClass = "Worthus Starbase";
		$this->imagePath = "img/ships/worthus.png";
		$this->canvasSize = 280; 
		$this->fighters = array("heavy"=>24); 
		$this->shipSizeClass = 3; 
		$this->Enormous = true; 
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->forwardDefense = 21;
		$this->sideDefense = 21;
		$this->isd = 2001;
		
		$cnc = new CnC(6, 25, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(6, 25, 0, 0);//all-around by default
        $this->addPrimarySystem(1, $cnc);
		
		$this->addPrimarySystem(2, new Reactor(6, 48, 0, 0));
		$this->addPrimarySystem(3, new Scanner(6, 24, 4, 8));
		$this->addPrimarySystem(4, new Scanner(6, 24, 4, 8));
		//4 Hangars from between sections, plus small PRIMARY hangar for shuttles - I make them into one PRIMARY hangar with extra armor
		$this->addPrimarySystem(5, new Hangar(7, 4));
		//2 all-around Imperial Lasers on PRIMARY, plus four 90-degrees from between outer sections
        	/*$this->addPrimarySystem(new ImperialLaser(5, 8, 5, 0, 90));
        	$this->addPrimarySystem(new ImperialLaser(5, 8, 5, 90, 180));
        	$this->addPrimarySystem(new ImperialLaser(5, 8, 5, 180, 270));
        	$this->addPrimarySystem(new ImperialLaser(5, 8, 5, 270, 360));*/
        	$this->addPrimarySystem(6, new ImperialLaser(6, 8, 5, 0, 360));
        	$this->addPrimarySystem(7, new ImperialLaser(6, 8, 5, 0, 360));
		//2 all-around Tactical Lasers on PRIMARY
        	$this->addPrimarySystem(8, new TacLaser(6, 5, 4, 0, 360));
        	$this->addPrimarySystem(9, new TacLaser(6, 5, 4, 0, 360));
		//8 90-degrees Light Particle Beams from between outer sections
        	/*$this->addPrimarySystem(new LightParticleBeamShip(5, 2, 1, 0, 90));
        	$this->addPrimarySystem(new LightParticleBeamShip(5, 2, 1, 0, 90));
        	$this->addPrimarySystem(new LightParticleBeamShip(5, 2, 1, 90, 180));
        	$this->addPrimarySystem(new LightParticleBeamShip(5, 2, 1, 90, 180));
        	$this->addPrimarySystem(new LightParticleBeamShip(5, 2, 1, 180, 270));
        	$this->addPrimarySystem(new LightParticleBeamShip(5, 2, 1, 180, 270));
        	$this->addPrimarySystem(new LightParticleBeamShip(5, 2, 1, 270, 360));
        	$this->addPrimarySystem(new LightParticleBeamShip(5, 2, 1, 270, 360));
			*/

			$this->addFrontSystem(10, new TacLaser(5, 5, 4, 300, 60));
        	$this->addFrontSystem(11, new LightParticleBeamShip(5, 2, 1, 300, 60));
        	$this->addFrontSystem(12, new LightParticleBeamShip(5, 2, 1, 300, 60));
			$cargoBay = new CargoBay(5, 25);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(13, $cargoBay);		
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 270;
			$subReactor->endArc = 90;
			$this->addFrontSystem(14, $subReactor);			

			$this->addAftSystem(15, new TacLaser(5, 5, 4, 120, 240));
        	$this->addAftSystem(16, new LightParticleBeamShip(5, 2, 1, 120, 240));
        	$this->addAftSystem(17, new LightParticleBeamShip(5, 2, 1, 120, 240));
			$cargoBay = new CargoBay(5, 25);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(18, $cargoBay);			
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 90;
			$subReactor->endArc = 270;
			$this->addAftSystem(19, $subReactor);

			//Fwd Port systems			
			$hangar = new Hangar(5, 6, 6);
			$hangar->startArc = 270;
			$hangar->endArc = 360;
			$hangar->addTag("External Hangar");				
			$hangar->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc					
			$hangar->setStructureHome(array(1, 3));				
			$this->addLeftFrontSystem(20, $hangar);	
			$impLaser = new ImperialLaser(5, 8, 5, 270, 360);
			$impLaser->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc		
			$impLaser->addTag("Outer Imperial Laser");
			$impLaser->setStructureHome(array(1, 3));			
			$this->addLeftFrontSystem(21, $impLaser);			
			$lPBeam = new LightParticleBeamShip(5, 2, 1, 270, 360);
			$lPBeam->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc		
			$lPBeam->addTag("Light Particle Beam");
			$lPBeam->setStructureHome(array(1, 3));			
			$this->addLeftFrontSystem(22, $lPBeam);
			$lPBeam2 = new LightParticleBeamShip(5, 2, 1, 270, 360);
			$lPBeam2->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc		
			$lPBeam2->addTag("Light Particle Beam");
			$lPBeam2->setStructureHome(array(1, 3));			
			$this->addLeftFrontSystem(23, $lPBeam2);			

			$this->addLeftSystem(24, new TacLaser(5, 5, 4, 210, 330));
        	$this->addLeftSystem(25, new LightParticleBeamShip(5, 2, 1, 210, 330));
        	$this->addLeftSystem(26, new LightParticleBeamShip(5, 2, 1, 210, 330));
			$cargoBay = new CargoBay(5, 25);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(27, $cargoBay);				
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 360;
			$this->addLeftSystem(28, $subReactor);
		
			//Fwd Aft systems			
			$hangar = new Hangar(5, 6, 6);
			$hangar->startArc = 180;
			$hangar->endArc = 270;
			$hangar->addTag("External Hangar");				
			$hangar->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc					
			$hangar->setStructureHome(array(2, 3));				
			$this->addLeftAftSystem(29, $hangar);	
			$impLaser = new ImperialLaser(5, 8, 5, 180, 270);
			$impLaser->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc		
			$impLaser->addTag("Outer Imperial Laser");
			$impLaser->setStructureHome(array(2, 3));			
			$this->addLeftAftSystem(30, $impLaser);			
			$lPBeam = new LightParticleBeamShip(5, 2, 1, 180, 270);
			$lPBeam->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc		
			$lPBeam->addTag("Light Particle Beam");
			$lPBeam->setStructureHome(array(2, 3));			
			$this->addLeftAftSystem(31, $lPBeam);
			$lPBeam2 = new LightParticleBeamShip(5, 2, 1, 180, 270);
			$lPBeam2->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc		
			$lPBeam2->addTag("Light Particle Beam");
			$lPBeam2->setStructureHome(array(2, 3));			
			$this->addLeftAftSystem(32, $lPBeam2);	

			//Fwd Stbd systems			
			$hangar = new Hangar(5, 6, 6);
			$hangar->startArc = 0;
			$hangar->endArc = 90;
			$hangar->addTag("External Hangar");				
			$hangar->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc					
			$hangar->setStructureHome(array(1, 4));				
			$this->addRightFrontSystem(33, $hangar);	
			$impLaser = new ImperialLaser(5, 8, 5, 0, 90);
			$impLaser->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc		
			$impLaser->addTag("Outer Imperial Laser");
			$impLaser->setStructureHome(array(1, 4));			
			$this->addRightFrontSystem(34, $impLaser);			
			$lPBeam = new LightParticleBeamShip(5, 2, 1, 0, 90);
			$lPBeam->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc		
			$lPBeam->addTag("Light Particle Beam");
			$lPBeam->setStructureHome(array(1, 4));			
			$this->addRightFrontSystem(35, $lPBeam);
			$lPBeam2 = new LightParticleBeamShip(5, 2, 1, 0, 90);
			$lPBeam2->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc		
			$lPBeam2->addTag("Light Particle Beam");
			$lPBeam2->setStructureHome(array(1, 4));			
			$this->addRightFrontSystem(36, $lPBeam2);

			$this->addRightSystem(37, new TacLaser(5, 5, 4, 30, 150));
        	$this->addRightSystem(38, new LightParticleBeamShip(5, 2, 1, 30, 150));
        	$this->addRightSystem(39, new LightParticleBeamShip(5, 2, 1, 30, 150));
			$cargoBay = new CargoBay(5, 25);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(40, $cargoBay);					
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(41, $subReactor);

			//Aft Stbd systems			
			$hangar = new Hangar(5, 6, 6);
			$hangar->startArc = 90;
			$hangar->endArc = 180;
			$hangar->addTag("External Hangar");			
			$hangar->overkillArcStructures = array(2, 4); //overkill spills to whichever Port quarter is in arc					
			$hangar->setStructureHome(array(2, 4));				
			$this->addRightAftSystem(42, $hangar);	
			$impLaser = new ImperialLaser(5, 8, 5, 90, 180);
			$impLaser->overkillArcStructures = array(2, 4); //overkill spills to whichever Port quarter is in arc		
			$impLaser->addTag("Outer Imperial Laser");
			$impLaser->setStructureHome(array(2, 4));			
			$this->addRightAftSystem(43, $impLaser);			
			$lPBeam = new LightParticleBeamShip(5, 2, 1, 90, 180);
			$lPBeam->overkillArcStructures = array(2, 4); //overkill spills to whichever Port quarter is in arc		
			$lPBeam->addTag("Light Particle Beam");
			$lPBeam->setStructureHome(array(2, 4));			
			$this->addRightAftSystem(44, $lPBeam);
			$lPBeam2 = new LightParticleBeamShip(5, 2, 1, 90, 180);
			$lPBeam2->overkillArcStructures = array(2, 4); //overkill spills to whichever Port quarter is in arc		
			//$lPBeam->addTag("Light Particle Beam");
			$lPBeam2->setStructureHome(array(2, 4));			
			$this->addRightAftSystem(45, $lPBeam2);		


		$this->addPrimarySystem(47, new Structure( 6, 140));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(48, Structure::createAsOuter(5, 108, 300,60));
		$this->addAftSystem(49, Structure::createAsOuter(5, 108, 120, 240));
		$this->addLeftSystem(50, Structure::createAsOuter(5, 108, 210, 330));
		$this->addRightSystem(51, Structure::createAsOuter(5, 108, 30, 150));		
		
		$this->hitChart = array(			
			0=> array(
				9 => "Structure",
				11 => "Imperial Laser",
				13 => "Tactical Laser",
				16 => "Scanner",
				17 => "Hangar", 
				18 => "Reactor",
				20 => "TAG:C&C",
			),
			
			1=> array(
				2 => "TAG:Outer Imperial Laser",
				5 => "TAG:Light Particle Beam",
				7 => "TAG:Tactical Laser",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Sub Reactor",
				11 => "TAG:External Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Outer Imperial Laser",
				5 => "TAG:Light Particle Beam",
				7 => "TAG:Tactical Laser",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Sub Reactor",
				11 => "TAG:External Hangar",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Outer Imperial Laser",
				5 => "TAG:Light Particle Beam",
				7 => "TAG:Tactical Laser",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Sub Reactor",
				11 => "TAG:External Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Outer Imperial Laser",
				5 => "TAG:Light Particle Beam",
				7 => "TAG:Tactical Laser",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Sub Reactor",
				11 => "TAG:External Hangar",
				18 => "Structure",
				20 => "Primary",
			),

		);
		
    }
}
?>
