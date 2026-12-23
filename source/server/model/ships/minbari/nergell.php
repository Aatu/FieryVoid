<?php declare(strict_types=1);
class Nergell extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 1900;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Minbari Federation";
		$this->phpclass = "nergell";
		$this->shipClass = "Nergell Military Guardpost";
		$this->imagePath = "img/ships/MinbariGuardpost.png";
		$this->canvasSize = 200;
		$this->fighters = array("heavy"=>12, "flyers"=>4); 

		$this->shipSizeClass = 3; 
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->unofficial = true;
		$this->isd = 2259;

		$this->forwardDefense = 17;
		$this->sideDefense = 17;

		$this->canvasSize = 280; 

		$this->addFrontSystem(0, new Structure( 6, 94));
		$this->addAftSystem(1, new Structure( 6, 94));
		$this->addLeftSystem(2, new Structure( 6, 94));
		$this->addRightSystem(3, new Structure( 6, 94));
		$this->addPrimarySystem(5, new Structure( 7, 98));
		
		$this->hitChart = array(			
			0=> array(
				10 => "Structure",
				12 => "Cargo Bay",
				13 => "Neutron Laser",
				14 => "Jammer",
				16 => "Scanner",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				2 => "TAG:Neutron Laser",
				4 => "TAG:Shock Cannon",
				9 => "TAG:Fusion Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				2 => "TAG:Neutron Laser",
				4 => "TAG:Shock Cannon",
				9 => "TAG:Fusion Cannon",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				2 => "TAG:Neutron Laser",
				4 => "TAG:Shock Cannon",
				9 => "TAG:Fusion Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				2 => "TAG:Neutron Laser",
				4 => "TAG:Shock Cannon",
				9 => "TAG:Fusion Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);

		$this->addPrimarySystem(6, new Reactor(7, 35, 0, 4));
		$this->addPrimarySystem(7, new CnC(7, 30, 0, 0)); 
		$this->addPrimarySystem(8, new Scanner(6, 32, 5, 12));
		$this->addPrimarySystem(9, new Hangar(6, 16));
		$this->addPrimarySystem(10, new CargoBay(7, 48));
		$this->addPrimarySystem(11, new Jammer(6, 8, 4));
		$this->addPrimarySystem(12, new NeutronLaser(7, 10, 6, 0, 360));

		$this->addFrontSystem(13, new NeutronLaser(4, 10, 6, 315, 45));
		$this->addFrontSystem(14, new ShockCannon(4, 6, 4, 270, 90));
		$this->addFrontSystem(15, new FusionCannon(3, 8, 1, 270, 90));
		$this->addFrontSystem(16, new FusionCannon(3, 8, 1, 270, 90));
		$this->addFrontSystem(17, new FusionCannon(3, 8, 1, 270, 90));

		$this->addAftSystem(18, new NeutronLaser(4, 10, 6, 135, 225));
		$this->addAftSystem(19, new ShockCannon(4, 6, 4, 90, 270));
		$this->addAftSystem(20, new FusionCannon(3, 8, 1, 90, 270));
		$this->addAftSystem(21, new FusionCannon(3, 8, 1, 90, 270));
		$this->addAftSystem(22, new FusionCannon(3, 8, 1, 90, 270));
		
		$this->addRightSystem(23, new NeutronLaser(4, 10, 6, 45, 135));
		$this->addRightSystem(24, new ShockCannon(4, 6, 4, 0, 180));
		$this->addRightSystem(25, new FusionCannon(3, 8, 1, 0, 180));
		$this->addRightSystem(26, new FusionCannon(3, 8, 1, 0, 180));
		$this->addRightSystem(27, new FusionCannon(3, 8, 1, 0, 180));
		
		$this->addLeftSystem(28, new NeutronLaser(4, 10, 6, 225, 315));
		$this->addLeftSystem(29, new ShockCannon(4, 6, 4, 180, 360));
		$this->addLeftSystem(30, new FusionCannon(3, 8, 1, 180, 360));
		$this->addLeftSystem(31, new FusionCannon(3, 8, 1, 180, 360));
		$this->addLeftSystem(32, new FusionCannon(3, 8, 1, 180, 360));
		}
    }

?>
