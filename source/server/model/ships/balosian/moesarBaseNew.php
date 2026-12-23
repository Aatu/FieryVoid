<?php declare(strict_types=1);
class MoesarBaseNew extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 625;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Balosian Underdwellers";
		$this->phpclass = "MoesarBaseNew";
		$this->shipClass = "Moesar Outpost";
		$this->imagePath = "img/ships/Moesar.png";
		$this->canvasSize = 200; 
		$this->fighters = array("normal"=>18); 
		$this->isd = 2253;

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
		$this->addFrontSystem(8, new StdParticleBeam(4, 4, 1, 300, 60));
		$this->addFrontSystem(9, new StdParticleBeam(4, 4, 1, 300, 60));

		$this->addAftSystem(10, new IonCannon(4, 6, 4, 120, 240));
		$this->addAftSystem(11, new IonCannon(4, 6, 4, 120, 240));
		$this->addAftSystem(12, new StdParticleBeam(4, 4, 1, 120, 240));
		$this->addAftSystem(13, new StdParticleBeam(4, 4, 1, 120, 240));

			$ion1 = new IonCannon(4, 6, 4, 240, 360);			
			$ion1->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc					
			$ion1->setStructureHome(array(1, 3));				
			$this->addLeftFrontSystem(14, $ion1);		

		$this->addLeftSystem(15, new IonCannon(4, 6, 4, 210, 330));
		$this->addLeftSystem(16, new IonCannon(4, 6, 4, 210, 330));
		$this->addLeftSystem(17, new StdParticleBeam(4, 4, 1, 210, 330));
		$this->addLeftSystem(18, new StdParticleBeam(4, 4, 1, 210, 330));

			$ion1 = new IonCannon(4, 6, 4, 180, 300);			
			$ion1->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc					
			$ion1->setStructureHome(array(2, 3));				
			$this->addLeftAftSystem(19, $ion1);		
			
			$ion1 = new IonCannon(4, 6, 4, 0, 120);			
			$ion1->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc					
			$ion1->setStructureHome(array(1, 4));				
			$this->addRightFrontSystem(20, $ion1);				

		$this->addRightSystem(21, new IonCannon(4, 6, 4, 30, 150));
		$this->addRightSystem(22, new IonCannon(4, 6, 4, 30, 150));
		$this->addRightSystem(23, new StdParticleBeam(4, 4, 1, 30, 150));
		$this->addRightSystem(24, new StdParticleBeam(4, 4, 1, 30, 150));

			$ion1 = new IonCannon(4, 6, 4, 60, 180);			
			$ion1->overkillArcStructures = array(2, 4); //overkill spills to whichever Port quarter is in arc					
			$ion1->setStructureHome(array(2, 4));				
			$this->addRightAftSystem(25, $ion1);			

		$this->addPrimarySystem(27, new Structure( 5, 60));
		$this->addFrontSystem(28, Structure::createAsOuter(4, 60, 300, 60));
		$this->addAftSystem(29, Structure::createAsOuter(4, 60, 120, 240));
		$this->addLeftSystem(30, Structure::createAsOuter(4, 60, 210, 330));
		$this->addRightSystem(31, Structure::createAsOuter(4, 60, 30, 150));
		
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