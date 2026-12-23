<?php declare(strict_types=1);
class wlcOptineHCU extends BaseShip{
    
	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);
		$this->pointCost = 850;
        $this->faction = "Custom Ships";
		$this->phpclass = "wlcOptineHCU";
		$this->imagePath = "img/ships/optine.png";
		$this->shipClass = "Optine House Cruiser (Upgraded)";
		$this->shipSizeClass = 3;
		$this->forwardDefense = 16;
		$this->sideDefense = 18;
		$this->variantOf = 'Optine Battlecruiser';
		$this->unofficial = true;
		$this->fighters = array("light"=>12);        
		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 4;
		$this->rollcost = 3;
		$this->pivotcost = 4;
		$this->isd = 1840;
    
		$this->notes = 'ALTERNATE UNIVERSE - unit designed for "In ancient times" campaign';

		$this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(6, 23, 4, 8));
		$this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(4, 2));
    
		$this->addFrontSystem(5, new Thruster(4, 10, 0, 4, 1));
		$this->addFrontSystem(6, new Thruster(4, 10, 0, 4, 1));
		$this->addFrontSystem(7, new Hangar(4, 12));
		$this->addFrontSystem(8, new AssaultLaser(3, 6, 4, 300, 60));
		$this->addFrontSystem(9, new BattleLaser(3, 6, 6, 300, 60));
		$this->addFrontSystem(10, new BattleLaser(3, 6, 6, 300, 60));
		$this->addFrontSystem(11, new TwinArray(3, 6, 2, 240, 60));
		$this->addFrontSystem(12, new TwinArray(3, 6, 2, 300, 120));
    
		$this->addAftSystem(13, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(14, new Thruster(4, 12, 0, 4, 2));
		$this->addAftSystem(15, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(16, new JumpEngine(5, 20, 3, 20));
		$this->addAftSystem(17, new AssaultLaser(3, 6, 4, 180, 300));
		$this->addAftSystem(18, new AssaultLaser(3, 6, 4, 60, 180));
		$this->addAftSystem(19, new TwinArray(3, 6, 2, 120, 0));
		$this->addAftSystem(20, new TwinArray(3, 6, 2, 0, 240));
    
		$this->addLeftSystem(21, new Thruster(4, 14, 0, 5, 3));
		$this->addLeftSystem(22, new BattleLaser(3, 6, 6, 300, 0));
		$this->addLeftSystem(23, new TwinArray(3, 6, 2, 180, 0));
    
		$this->addRightSystem(24, new Thruster(4, 14, 0, 5, 4));
		$this->addRightSystem(25, new BattleLaser(3, 6, 6, 0, 60));
		$this->addRightSystem(26, new TwinArray(3, 6, 2, 0, 180));
    
		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(27, new Structure( 5, 38));
		$this->addAftSystem(28, new Structure( 4, 35));
		$this->addLeftSystem(29, new Structure( 4, 51));
		$this->addRightSystem(30, new Structure( 4, 51));
		$this->addPrimarySystem(32, new Structure( 6, 55));
		   
		//d20 hit chart
		$this->hitChart = array(
			
			0=> array(
				10 => "Structure",
				13 => "Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				6 => "Battle Laser",
				7 => "Assault Laser",
				9 => "Twin Array",
				11 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				5 => "Thruster",
				8 => "Jump Engine",
				10 => "Assault Laser",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				6 => "Battle Laser",
				8 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				6 => "Battle Laser",
				8 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}

?>
