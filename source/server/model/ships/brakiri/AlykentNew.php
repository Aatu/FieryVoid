<?php declare(strict_types=1);
class AlykentNew extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 575;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Brakiri Syndicracy";
		$this->phpclass = "AlykentNew";
		$this->shipClass = "Alykent Guardpost";
		$this->imagePath = "img/ships/Alykent.png";
		$this->canvasSize = 200; 
		$this->isd = 2198;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 17;
		$this->sideDefense = 17;


		$this->addPrimarySystem(0, new Reactor(5, 30, 0, 4));
		$this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 16, 6, 8));
		$this->addPrimarySystem(3, new Hangar(5, 4, 1));
		$this->addPrimarySystem(4, new ShieldGenerator(5, 12, 4, 4));		
		
		$this->addFrontSystem(5, new GraviticCannon(4, 6, 5, 300, 60));
		$this->addFrontSystem(6, new GraviticCannon(4, 6, 5, 300, 60));
		$this->addFrontSystem(7, new GraviticBolt(3, 5, 2, 240, 60));
		$this->addFrontSystem(8, new GraviticBolt(3, 5, 2, 300, 120));

		$this->addAftSystem(9, new GraviticCannon(4, 6, 5, 120, 240));
		$this->addAftSystem(10, new GraviticCannon(4, 6, 5, 120, 240));
		$this->addAftSystem(11, new GraviticBolt(3, 5, 2, 60, 240));
		$this->addAftSystem(12, new GraviticBolt(3, 5, 2, 120, 300));

			$shield = new GraviticShield(0, 6, 0, 2, 240, 0);			
			$shield->overkillArcStructures = array(1, 3); //overkill spills to whichever Port quarter is in arc					
			$shield->setStructureHome(array(1, 3));				
			$this->addLeftFrontSystem(13, $shield);		

		$this->addLeftSystem(14, new GraviticCannon(4, 6, 5, 210, 330));
		$this->addLeftSystem(15, new GraviticCannon(4, 6, 5, 210, 330));
		$this->addLeftSystem(16, new GraviticBolt(3, 5, 2, 180, 360));
		$this->addLeftSystem(17, new GraviticBolt(3, 5, 2, 180, 360));

			$shield = new GraviticShield(0, 6, 0, 2, 180, 300);			
			$shield->overkillArcStructures = array(2, 3); //overkill spills to whichever Port quarter is in arc					
			$shield->setStructureHome(array(2, 3));				
			$this->addLeftAftSystem(18, $shield);		

			$shield = new GraviticShield(0, 6, 0, 2, 0, 120);			
			$shield->overkillArcStructures = array(1, 4); //overkill spills to whichever Port quarter is in arc					
			$shield->setStructureHome(array(1, 4));				
			$this->addRightFrontSystem(19, $shield);				

		$this->addRightSystem(20, new GraviticCannon(4, 6, 5, 30, 150));
		$this->addRightSystem(21, new GraviticCannon(4, 6, 5, 30, 150));
		$this->addRightSystem(22, new GraviticBolt(3, 5, 2, 0, 180));
		$this->addRightSystem(23, new GraviticBolt(3, 5, 2, 0, 180));

			$shield = new GraviticShield(0, 6, 0, 2, 60, 180);			
			$shield->overkillArcStructures = array(2, 4); //overkill spills to whichever Port quarter is in arc					
			$shield->setStructureHome(array(2, 4));				
			$this->addRightAftSystem(24, $shield);	


		$this->addPrimarySystem(26, new Structure( 5, 52));
		$this->addFrontSystem(27, Structure::createAsOuter(5, 56, 300, 60));
		$this->addAftSystem(28, Structure::createAsOuter(5, 56, 120, 240));
		$this->addLeftSystem(29, Structure::createAsOuter(5, 56, 210, 330));
		$this->addRightSystem(30, Structure::createAsOuter(5, 56, 30, 150));
		
		$this->hitChart = array(			
			0=> array(
				11 => "Structure",
				13 => "Shield Generator",
				15 => "Scanner",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "TAG:Gravitic Cannon",
				8 => "TAG:Gravitic Bolt",
				10 => "TAG:Gravitic Shield",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				4 => "TAG:Gravitic Cannon",
				8 => "TAG:Gravitic Bolt",
				10 => "TAG:Gravitic Shield",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "TAG:Gravitic Cannon",
				8 => "TAG:Gravitic Bolt",
				10 => "TAG:Gravitic Shield",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "TAG:Gravitic Cannon",
				8 => "TAG:Gravitic Bolt",
				10 => "TAG:Gravitic Shield",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>