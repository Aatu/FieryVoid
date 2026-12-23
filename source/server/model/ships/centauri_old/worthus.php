<?php declare(strict_types=1);
class Worthus extends SmallStarBaseFourSections{
	/*two-section weapons are simply moved to PRIMARY. Hit chart modified to make PRIMARY weapons hittable from outer chart. */
	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 2000;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Centauri Republic (WotCR)";
		$this->phpclass = "Worthus";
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
		$this->variantOf = "OBSOLETE";
		
		/* replaced with proper two C&Cs!
		$this->addPrimarySystem(new ProtectedCnC(7, 50, 0, 0)); //2x 6/25 C&C originally
		*/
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
        	$this->addPrimarySystem(6, new ImperialLaser(5, 8, 5, 0, 90));
        	$this->addPrimarySystem(7, new ImperialLaser(5, 8, 5, 90, 180));
        	$this->addPrimarySystem(8, new ImperialLaser(5, 8, 5, 180, 270));
        	$this->addPrimarySystem(9, new ImperialLaser(5, 8, 5, 270, 360));
        	$this->addPrimarySystem(10, new ImperialLaser(6, 8, 5, 0, 360));
        	$this->addPrimarySystem(11, new ImperialLaser(6, 8, 5, 0, 360));
		//2 all-around Tactical Lasers on PRIMARY
        	$this->addPrimarySystem(12, new TacLaser(6, 5, 4, 0, 360));
        	$this->addPrimarySystem(13, new TacLaser(6, 5, 4, 0, 360));
		//8 90-degrees Light Particle Beams from between outer sections
        	$this->addPrimarySystem(14, new LightParticleBeamShip(5, 2, 1, 0, 90));
        	$this->addPrimarySystem(15, new LightParticleBeamShip(5, 2, 1, 0, 90));
        	$this->addPrimarySystem(16, new LightParticleBeamShip(5, 2, 1, 90, 180));
        	$this->addPrimarySystem(17, new LightParticleBeamShip(5, 2, 1, 90, 180));
        	$this->addPrimarySystem(18, new LightParticleBeamShip(5, 2, 1, 180, 270));
        	$this->addPrimarySystem(19, new LightParticleBeamShip(5, 2, 1, 180, 270));
        	$this->addPrimarySystem(20, new LightParticleBeamShip(5, 2, 1, 270, 360));
        	$this->addPrimarySystem(21, new LightParticleBeamShip(5, 2, 1, 270, 360));

			$this->addFrontSystem(22, new TacLaser(5, 5, 4, 300, 60));
        	$this->addFrontSystem(23, new LightParticleBeamShip(5, 2, 1, 300, 60));
        	$this->addFrontSystem(24, new LightParticleBeamShip(5, 2, 1, 300, 60));
		/*replaced by TAGged versions
			$this->addFrontSystem(new CargoBay(5, 25));
			$this->addFrontSystem(new SubReactorUniversal(5, 25, 0, 0));
		*/
			$cargoBay = new CargoBay(5, 25);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(25, $cargoBay);
			$hangar = new Hangar(5, 6);
			$hangar->startArc = 270;
			$hangar->endArc = 90;
			$this->addFrontSystem(26, $hangar);			
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 270;
			$subReactor->endArc = 90;
			$this->addFrontSystem(27, $subReactor);

			$this->addAftSystem(28, new TacLaser(5, 5, 4, 120, 240));
        	$this->addAftSystem(29, new LightParticleBeamShip(5, 2, 1, 120, 240));
        	$this->addAftSystem(30, new LightParticleBeamShip(5, 2, 1, 120, 240));
		/*replaced by TAGged versions
			$this->addAftSystem(new CargoBay(5, 25));
			$this->addAftSystem(new SubReactorUniversal(5, 25, 0, 0));
		*/
			$cargoBay = new CargoBay(5, 25);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(31, $cargoBay);
			$hangar = new Hangar(5, 6);
			$hangar->startArc = 90;
			$hangar->endArc = 270;
			$this->addAftSystem(32, $hangar);				
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 90;
			$subReactor->endArc = 270;
			$this->addAftSystem(33, $subReactor);
		
			$this->addLeftSystem(34, new TacLaser(5, 5, 4, 210, 330));
        	$this->addLeftSystem(35, new LightParticleBeamShip(5, 2, 1, 210, 330));
        	$this->addLeftSystem(36, new LightParticleBeamShip(5, 2, 1, 210, 330));
		/*replaced by TAGged versions
			$this->addLeftSystem(new CargoBay(5, 25));
			$this->addLeftSystem(new SubReactorUniversal(5, 25, 0, 0));
		*/
			$cargoBay = new CargoBay(5, 25);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(37, $cargoBay);
			$hangar = new Hangar(5, 6);
			$hangar->startArc = 180;
			$hangar->endArc = 360;
			$this->addLeftSystem(38, $hangar);					
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 360;
			$this->addLeftSystem(39, $subReactor);
		
			$this->addRightSystem(40, new TacLaser(5, 5, 4, 30, 150));
        	$this->addRightSystem(41, new LightParticleBeamShip(5, 2, 1, 30, 150));
        	$this->addRightSystem(42, new LightParticleBeamShip(5, 2, 1, 30, 150));
		/*replaced by TAGged versions
			$this->addRightSystem(new CargoBay(5, 25));
			$this->addRightSystem(new SubReactorUniversal(5, 25, 0, 0));
		*/

			$cargoBay = new CargoBay(5, 25);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(43, $cargoBay);
			$hangar = new Hangar(5, 6);
			$hangar->startArc = 0;
			$hangar->endArc = 180;
			$this->addRightSystem(44, $hangar);						
			$subReactor = new SubReactorUniversal(5, 25, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 180;
			$this->addRightSystem(45, $subReactor);
		
		/*replaced by TAGed versions!
		$this->addFrontSystem(new Structure( 5, 108));
		$this->addAftSystem(new Structure( 5, 108));
		$this->addLeftSystem(new Structure( 5, 108));
		$this->addRightSystem(new Structure( 5, 108));
		*/
		$this->addPrimarySystem(47, new Structure( 6, 140));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(48, Structure::createAsOuter(5, 108, 270,90));
		$this->addAftSystem(49, Structure::createAsOuter(5, 108, 90, 270));
		$this->addLeftSystem(50, Structure::createAsOuter(5, 108, 180, 360));
		$this->addRightSystem(51, Structure::createAsOuter(5, 108, 0, 180));		
		
		$this->hitChart = array(			
			0=> array(
				7 => "Structure",
				8 => "Light Particle Beam",
				10 => "Imperial Laser",
				12 => "Tactical Laser",
				15 => "Scanner",
				17 => "Hangar", //a bit larger as it's now not hittable from the outside
				18 => "Reactor",
				20 => "TAG:C&C",
			),
			
			
			1=> array(
				2 => "TAG:Imperial Laser",
				5 => "TAG:Light Particle Beam",
				7 => "TAG:Tactical Laser",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Imperial Laser",
				5 => "TAG:Light Particle Beam",
				7 => "TAG:Tactical Laser",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Imperial Laser",
				5 => "TAG:Light Particle Beam",
				7 => "TAG:Tactical Laser",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Imperial Laser",
				5 => "TAG:Light Particle Beam",
				7 => "TAG:Tactical Laser",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			
			/*replaced with TAG system
			1=> array(
				1 => "0:Imperial Laser",
				3 => "0:Light Particle Beam",
				5 => "Light Particle Beam",
				7 => "Tactical Laser",
				9 => "Cargo Bay",
				10 => "Sub Reactor",
				11 => "0:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				1 => "0:Imperial Laser",
				3 => "0:Light Particle Beam",
				5 => "Light Particle Beam",
				7 => "Tactical Laser",
				9 => "Cargo Bay",
				10 => "Sub Reactor",
				11 => "0:Hangar",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				1 => "0:Imperial Laser",
				3 => "0:Light Particle Beam",
				5 => "Light Particle Beam",
				7 => "Tactical Laser",
				9 => "Cargo Bay",
				10 => "Sub Reactor",
				11 => "0:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				1 => "0:Imperial Laser",
				3 => "0:Light Particle Beam",
				5 => "Light Particle Beam",
				7 => "Tactical Laser",
				9 => "Cargo Bay",
				10 => "Sub Reactor",
				11 => "0:Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			*/
		);
		
    }
}
?>
