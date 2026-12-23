<?php declare(strict_types=1);
class centaurumUpgraded extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1000;
        $this->faction = "Centauri Republic";
        $this->phpclass = "centaurumUpgraded";
        $this->imagePath = "img/ships/CentauriCentaurum.png";
        $this->shipClass = "Centaurum Battleship (Upgraded)";
        $this->shipSizeClass = 3;
        $this->limited = 33; //limited deployment
        $this->fighters = array("normal"=>12);
	    $this->isd = 2209;
        $this->forwardDefense = 17;
        $this->sideDefense = 19;
        
        $this->turncost = 1;
        $this->turndelaycost = 1.33;
        $this->accelcost = 5;
        $this->rollcost = 4;
        $this->pivotcost = 4;

		$this->critRollMod += 1;
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';

	    $this->notes .= 'Ablated armor.';
         
        $this->addPrimarySystem(0, new Reactor(6, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 25, 0, 0));
		$sensors = new Scanner(6, 25, 4, 8);
			$sensors->markSensorFlux();
			$this->addPrimarySystem(2, $sensors); 
        $this->addPrimarySystem(3, new Engine(6, 25, 0, 9, 3));
		$this->addPrimarySystem(4, new Hangar(5, 16));
        
        $this->addFrontSystem(5, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(7, new TwinArray(2, 6, 2, 240, 120));
		$this->addFrontSystem(8, new BattleLaser(3, 6, 6, 300, 60));
        $this->addFrontSystem(9, new BattleLaser(2, 6, 6, 300, 60));
        $this->addFrontSystem(10, new MatterCannon(3, 7, 4, 300, 60));
        $this->addFrontSystem(11, new MatterCannon(3, 7, 4, 300, 60));
		
        $this->addAftSystem(12, new Thruster(4, 10, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(4, 10, 0, 2, 2));
		$this->addAftSystem(16, new JumpEngine(6, 24, 4, 20));      
        $this->addAftSystem(17, new TwinArray(3, 6, 2, 90, 270));  
        $this->addAftSystem(18, new TwinArray(2, 6, 2, 90, 270));  
        $this->addAftSystem(19, new MatterCannon(3, 7, 4, 180, 300));
        $this->addAftSystem(20, new MatterCannon(3, 7, 4, 60, 180));
	    
		$this->addLeftSystem(21, new Thruster(4, 20, 0, 6, 3));
        $this->addLeftSystem(22, new BattleLaser(3, 6, 3, 240, 360));
        $this->addLeftSystem(23, new TwinArray(3, 6, 2, 180, 360));
        $this->addLeftSystem(24, new TwinArray(3, 6, 2, 180, 360));
        $this->addLeftSystem(25, new TwinArray(3, 6, 2, 180, 360));
	    
		$this->addRightSystem(26, new Thruster(4, 20, 0, 6, 4));
        $this->addRightSystem(27, new BattleLaser(3, 6, 6, 0, 120));
        $this->addRightSystem(28, new TwinArray(2, 6, 2, 0, 180));
        $this->addRightSystem(29, new TwinArray(3, 6, 2, 0, 180));
        $this->addRightSystem(30, new TwinArray(3, 6, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure( 5, 55));
        $this->addAftSystem(32, new Structure( 5, 48));
        $this->addLeftSystem(33, new Structure( 5, 60));
        $this->addRightSystem(34, new Structure( 5, 60));
        $this->addPrimarySystem(36, new Structure( 5, 56));
	    
	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Structure",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			5 => "Thruster",
			8 => "Battle Laser",
			9 => "Twin Array",
			11 => "Matter Cannon",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			5 => "Thruster",
			8 => "Jump Engine",
			11 => "Matter Cannon",
			13 => "Twin Array",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			5 => "Thruster",
			7 => "Battle Laser",
			10 => "Twin Array",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			5 => "Thruster",
			7 => "Battle Laser",
			10 => "Twin Array",
			18 => "Structure",
			20 => "Primary",
		),
	);
	    
    }
}
?>
