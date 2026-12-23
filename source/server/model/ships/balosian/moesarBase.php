<?php declare(strict_types=1);
class MoesarBase extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 625;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Balosian Underdwellers";
		$this->phpclass = "MoesarBase";
		$this->shipClass = "Moesar Outpost";
		$this->imagePath = "img/ships/Moesar.png";
		$this->canvasSize = 200; 
		$this->fighters = array("heavy"=>18); 
		$this->isd = 2253;
		$this->variantOf = "OBSOLETE";

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 16;
		$this->sideDefense = 16;


		$this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 24, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 16, 6, 8));
		$this->addPrimarySystem(3, new Hangar(5, 22, 6));
		$this->addPrimarySystem(4, new StdParticleBeam(5, 4, 1, 0, 360));
		$this->addPrimarySystem(5, new StdParticleBeam(5, 4, 1, 0, 360));
		
		$this->addFrontSystem(6, new IonCannon(4, 6, 4, 300, 60));
		$this->addFrontSystem(7, new IonCannon(4, 6, 4, 300, 60));
		$this->addFrontSystem(8, new IonCannon(4, 6, 4, 240, 0));
		$this->addFrontSystem(9, new StdParticleBeam(4, 4, 1, 300, 60));
		$this->addFrontSystem(10, new StdParticleBeam(4, 4, 1, 300, 60));

		$this->addAftSystem(11, new IonCannon(4, 6, 4, 120, 240));
		$this->addAftSystem(12, new IonCannon(4, 6, 4, 120, 240));
		$this->addAftSystem(13, new IonCannon(4, 6, 4, 60, 180));
		$this->addAftSystem(14, new StdParticleBeam(4, 4, 1, 120, 240));
		$this->addAftSystem(15, new StdParticleBeam(4, 4, 1, 120, 240));
			
		$this->addLeftSystem(16, new IonCannon(4, 6, 4, 210, 330));
		$this->addLeftSystem(17, new IonCannon(4, 6, 4, 210, 330));
		$this->addLeftSystem(18, new IonCannon(4, 6, 4, 180, 300));
		$this->addLeftSystem(19, new StdParticleBeam(4, 4, 1, 210, 330));
		$this->addLeftSystem(20, new StdParticleBeam(4, 4, 1, 210, 330));

		$this->addRightSystem(21, new IonCannon(4, 6, 4, 30, 150));
		$this->addRightSystem(22, new IonCannon(4, 6, 4, 30, 150));
		$this->addRightSystem(23, new IonCannon(4, 6, 4, 0, 120));
		$this->addRightSystem(24, new StdParticleBeam(4, 4, 1, 30, 150));
		$this->addRightSystem(25, new StdParticleBeam(4, 4, 1, 30, 150));


		/*replaced by TAGed versions!
		$this->addFrontSystem(new Structure( 4, 60));
		$this->addAftSystem(new Structure( 4, 60));
		$this->addLeftSystem(new Structure( 4, 60));
		$this->addRightSystem(new Structure( 4, 60));
		*/
		$this->addPrimarySystem(27, new Structure( 5, 60));
		$this->addFrontSystem(28, Structure::createAsOuter(4, 60,270,90));
		$this->addAftSystem(29, Structure::createAsOuter(4, 60, 90, 270));
		$this->addLeftSystem(30, Structure::createAsOuter(4, 60, 180, 360));
		$this->addRightSystem(31, Structure::createAsOuter(4, 60, 0, 180));
		
		$this->hitChart = array(			
			0=> array(
				9 => "Structure",
				11 => "Standard Particle Beam",
				13 => "Scanner",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "TAG:Ion Cannon",
				9 => "TAG:Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "TAG:Ion Cannon",
				9 => "TAG:Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				6 => "TAG:Ion Cannon",
				9 => "TAG:Standard Particle Beam",
					18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				6 => "TAG:Ion Cannon",
				9 => "TAG:Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>