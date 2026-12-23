<?php declare(strict_types=1);
class Alykent extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 575;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Brakiri Syndicracy";
		$this->phpclass = "Alykent";
		$this->shipClass = "Alykent Guardpost";
		$this->imagePath = "img/ships/Alykent.png";
		$this->canvasSize = 200; 
		$this->isd = 2198;
		$this->variantOf = "OBSOLETE";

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
		$this->addFrontSystem(9, new GraviticShield(0, 6, 0, 2, 300, 60));

		$this->addAftSystem(10, new GraviticCannon(4, 6, 5, 120, 240));
		$this->addAftSystem(11, new GraviticCannon(4, 6, 5, 120, 240));
		$this->addAftSystem(12, new GraviticBolt(3, 5, 2, 60, 240));
		$this->addAftSystem(13, new GraviticBolt(3, 5, 2, 120, 300));
		$this->addAftSystem(14, new GraviticShield(0, 6, 0, 2, 120, 240));
			
		$this->addLeftSystem(15, new GraviticCannon(4, 6, 5, 210, 330));
		$this->addLeftSystem(16, new GraviticCannon(4, 6, 5, 210, 330));
		$this->addLeftSystem(17, new GraviticBolt(3, 5, 2, 180, 360));
		$this->addLeftSystem(18, new GraviticBolt(3, 5, 2, 180, 360));
		$this->addLeftSystem(19, new GraviticShield(0, 6, 0, 2, 210, 330));

		$this->addRightSystem(20, new GraviticCannon(4, 6, 5, 30, 150));
		$this->addRightSystem(21, new GraviticCannon(4, 6, 5, 30, 150));
		$this->addRightSystem(22, new GraviticBolt(3, 5, 2, 0, 180));
		$this->addRightSystem(23, new GraviticBolt(3, 5, 2, 0, 180));
		$this->addRightSystem(24, new GraviticShield(0, 6, 0, 2, 30, 150));	


		/*replaced by TAGed versions!
		$this->addFrontSystem(new Structure( 5, 56));
		$this->addAftSystem(new Structure( 5, 56));
		$this->addLeftSystem(new Structure( 5, 56));
		$this->addRightSystem(new Structure( 5, 56));
		*/
		$this->addPrimarySystem(26, new Structure( 5, 52));
		$this->addFrontSystem(27, Structure::createAsOuter(5, 56, 270,90));
		$this->addAftSystem(28, Structure::createAsOuter(5, 56, 90, 270));
		$this->addLeftSystem(29, Structure::createAsOuter(5, 56, 180, 360));
		$this->addRightSystem(30, Structure::createAsOuter(5, 56, 0, 180));
		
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