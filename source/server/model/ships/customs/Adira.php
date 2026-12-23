<?php declare(strict_types=1);
class Adira extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 2500;
		$this->faction = "Custom Ships";
        $this->phpclass = "Adira";
        $this->imagePath = "img/ships/adira.png";
        $this->shipClass = "Adira Royal Battleship";
        $this->shipSizeClass = 3;
        $this->limited = 10;
		$this->canvasSize = 165; //img has 200px per side
        $this->fighters = array("medium"=>36);
		$this->customFighter = array("Rutarian"=>36);
	    $this->isd = 2269;
		$this->unofficial = true;
	    $this->notes = 'Rutarian capable';
		
        $this->forwardDefense = 19;
        $this->sideDefense = 19;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.33;
        $this->accelcost = 5;
        $this->rollcost = 5;
        $this->pivotcost = 5;
         
        $this->addPrimarySystem(0, new Reactor(8, 35, 0, 0));
        $this->addPrimarySystem(1, new CnC(8, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(8, 24, 6, 12));
        $this->addPrimarySystem(3, new Engine(7, 26, 0, 10, 5));
		$this->addPrimarySystem(4, new Hangar(7, 38, 12));
		$this->addPrimarySystem(5, new GuardianArray(0, 4, 2, 0, 360));
        
        $this->addFrontSystem(6, new MatterCannon(4, 7, 4, 240, 360));
        $this->addFrontSystem(7, new MatterCannon(4, 7, 4, 240, 360));
		$this->addFrontSystem(8, new TwinArray(3, 6, 2, 240, 60));
		$this->addFrontSystem(9, new TwinArray(3, 6, 2, 240, 60));
		$this->addFrontSystem(10, new TwinArray(3, 6, 2, 240, 60));
        $this->addFrontSystem(11, new TwinArray(3, 6, 2, 300, 120));
		$this->addFrontSystem(12, new TwinArray(3, 6, 2, 300, 120));
		$this->addFrontSystem(13, new TwinArray(3, 6, 2, 300, 120));
		$this->addFrontSystem(14, new MatterCannon(4, 7, 4, 0, 120));
		$this->addFrontSystem(15, new MatterCannon(4, 7, 4, 0, 120));
		$this->addFrontSystem(16, new Thruster(6, 15, 0, 3, 1));
		$this->addFrontSystem(17, new Thruster(6, 20, 0, 4, 1));
        $this->addFrontSystem(18, new Thruster(6, 15, 0, 3, 1));
    
		$this->addAftSystem(19, new BattleLaser(4, 6, 6, 180, 300));
        $this->addAftSystem(20, new MatterCannon(4, 7, 4, 180, 300));
		$this->addAftSystem(21, new TwinArray(3, 6, 2, 120, 300));
		$this->addAftSystem(22, new TwinArray(3, 6, 2, 60, 240));
		$this->addAftSystem(23, new MatterCannon(4, 7, 4, 60, 180));
		$this->addAftSystem(24, new BattleLaser(4, 6, 6, 60, 180)); 
		$this->addAftSystem(25, new JumpEngine(6, 32, 4, 14)); 
        $this->addAftSystem(26, new Thruster(5, 16, 0, 3, 2));
        $this->addAftSystem(27, new Thruster(5, 18, 0, 4, 2));
        $this->addAftSystem(28, new Thruster(5, 16, 0, 3, 2));
		
		$this->addLeftSystem(29, new BattleLaser(4, 6, 6, 240, 360));
		$this->addLeftSystem(30, new BattleLaser(4, 6, 6, 240, 360));
		$this->addLeftSystem(31, new MatterCannon(4, 7, 4, 240, 360));
		$this->addLeftSystem(32, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(33, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(34, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(35, new Thruster(5, 20, 0, 6, 3));

		$this->addRightSystem(36, new BattleLaser(4, 6, 6, 0, 120));
		$this->addRightSystem(37, new BattleLaser(4, 6, 6, 0, 120));
		$this->addRightSystem(38, new MatterCannon(4, 7, 4, 0, 120));
		$this->addRightSystem(39, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(40, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(41, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(42, new Thruster(5, 20, 0, 6, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(43, new Structure( 6, 88));
        $this->addAftSystem(44, new Structure( 5, 76));
        $this->addLeftSystem(45, new Structure( 5, 80));
        $this->addRightSystem(46, new Structure( 5, 80));
        $this->addPrimarySystem(48, new Structure( 8, 80));

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    8 => "Structure",
					9 => "Guardian Array",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
                    5 => "Matter Cannon",
                    9 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    4 => "Thruster",
                    6 => "Battle Laser",
                    8 => "Matter Cannon",
                    10 => "Twin Array",
                    12 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    3 => "Thruster",
                    6 => "Battle Laser",
                    8 => "Matter Cannon",
                    10 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    6 => "Battle Laser",
                    8 => "Matter Cannon",
                    10 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            )
        );
	    
    }
}

?>
