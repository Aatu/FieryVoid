<?php declare(strict_types=1);
class Shadrak extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 600;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Markab Theocracy";
		$this->phpclass = "Shadrak";
		$this->shipClass = "Shadrak Shrine";
		$this->imagePath = "img/ships/MarkabShadrakShrine.png";
		$this->canvasSize = 200; 
		$this->fighters = array("normal"=>6);
		$this->isd = 2202; 

		$this->shipSizeClass = 3; 
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 16;
		$this->sideDefense = 16;

		$this->enhancementOptionsEnabled[] = 'MARK_FERV'; //To activate Religious Fervor attributes.   

		$this->addFrontSystem(0, new Structure( 4, 60));
		$this->addAftSystem(1, new Structure( 4, 60));
		$this->addLeftSystem(2, new Structure( 4, 60));
		$this->addRightSystem(3, new Structure( 4, 60));
		$this->addPrimarySystem(5, new Structure( 5, 60));
		
		$this->hitChart = array(			
			0=> array(
				11 => "Structure",
				13 => "Cargo Bay",
				15 => "ELINT Scanner",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "TAG:Heavy Plasma Cannon",
				8 => "TAG:Scattergun",
				10 => "Stun Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				4 => "TAG:Heavy Plasma Cannon",
				8 => "TAG:Scattergun",
				10 => "Stun Beam",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				4 => "TAG:Heavy Plasma Cannon",
				8 => "TAG:Scattergun",
				10 => "Stun Beam",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "TAG:Heavy Plasma Cannon",
				8 => "TAG:Scattergun",
				10 => "Stun Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
		$this->addPrimarySystem(6, new Reactor(5, 30, 0, 0));
		$this->addPrimarySystem(7, new CnC(5, 16, 0, 0)); 
		$this->addPrimarySystem(8, new ElintScanner(5, 20, 5, 8));
		$this->addPrimarySystem(9, new Hangar(5, 8));
		$this->addPrimarySystem(10, new CargoBay(5, 48));
		
		$this->addFrontSystem(11, new StunBeam(4, 0, 0, 300, 60));
		$this->addFrontSystem(12, new HeavyPlasma(4, 8, 5, 300, 60));
		$this->addFrontSystem(13, new HeavyPlasma(4, 8, 5, 300, 60));
		$this->addFrontSystem(14, new ScatterGun(4, 0, 0, 300, 60));
		$this->addFrontSystem(15, new ScatterGun(4, 0, 0, 300, 60));
		
		$this->addAftSystem(16, new StunBeam(4, 0, 0, 120, 240));
		$this->addAftSystem(17, new HeavyPlasma(4, 8, 5, 120, 240));
		$this->addAftSystem(18, new HeavyPlasma(4, 8, 5, 120, 240));
		$this->addAftSystem(19, new ScatterGun(4, 0, 0, 120, 240));
		$this->addAftSystem(20, new ScatterGun(4, 0, 0, 120, 240));
		
		$this->addRightSystem(21, new StunBeam(4, 0, 0, 30, 150));
		$this->addRightSystem(22, new HeavyPlasma(4, 8, 5, 30, 150));
		$this->addRightSystem(23, new HeavyPlasma(4, 8, 5, 30, 150));
		$this->addRightSystem(24, new ScatterGun(4, 0, 0, 30, 150));
		$this->addRightSystem(25, new ScatterGun(4, 0, 0, 30, 150));
		
		$this->addLeftSystem(26, new StunBeam(4, 0, 0, 150, 270));
		$this->addLeftSystem(27, new HeavyPlasma(4, 8, 5, 150, 270));
		$this->addLeftSystem(28, new HeavyPlasma(4, 8, 5, 150, 270));
		$this->addLeftSystem(29, new ScatterGun(4, 0, 0, 150, 270));
		$this->addLeftSystem(30, new ScatterGun(4, 0, 0, 150, 270));		
		}
    }
