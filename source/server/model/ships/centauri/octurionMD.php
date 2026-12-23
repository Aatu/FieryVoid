<?php declare(strict_types=1);
class OcturionMD extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1500;
		$this->faction = "Centauri Republic";
        $this->phpclass = "OcturionMD";
        $this->imagePath = "img/ships/octurion.png";
        $this->shipClass = "Octurion Battleship (Mass Driver)";
        $this->shipSizeClass = 3;
        $this->limited = 33;

       $this->variantOf = "Octurion Battleship";

        $this->fighters = array("normal"=>24);
	    $this->isd = 2202;

        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;

		
        
         
        $this->addPrimarySystem(0, new Reactor(8, 35, 0, -18));
        $this->addPrimarySystem(1, new CnC(8, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(8, 22, 6, 10));
        $this->addPrimarySystem(3, new Engine(7, 26, 0, 10, 3));
	$this->addPrimarySystem(4, new Hangar(7, 26, 12));

        
        $this->addFrontSystem(5, new MatterCannon(4, 7, 4, 240, 0));
	$this->addFrontSystem(6, new MatterCannon(4, 7, 4, 0, 120));
	$this->addFrontSystem(7, new TwinArray(3, 6, 2, 240, 60));
	$this->addFrontSystem(8, new TwinArray(3, 6, 2, 240, 60));
	$this->addFrontSystem(9, new TwinArray(3, 6, 2, 300, 120));
	$this->addFrontSystem(10, new TwinArray(3, 6, 2, 240, 60));
        $this->addFrontSystem(11, new TwinArray(3, 6, 2, 300, 120));
	$this->addFrontSystem(12, new TwinArray(3, 6, 2, 300, 120));
	$this->addFrontSystem(13, new Thruster(6, 10, 0, 3, 1));
	$this->addFrontSystem(14, new Thruster(6, 15, 0, 4, 1));
        $this->addFrontSystem(15, new Thruster(6, 10, 0, 3, 1));

		
    
	$this->addAftSystem(16, new BattleLaser(4, 6, 6, 180, 300));
	$this->addAftSystem(17, new BattleLaser(4, 6, 6, 60, 180)); 
        $this->addAftSystem(18, new MatterCannon(4, 7, 4, 180, 300));
	$this->addAftSystem(19, new MatterCannon(4, 7, 4, 60, 180));
	$this->addAftSystem(20, new TwinArray(3, 6, 2, 120, 300));
	$this->addAftSystem(21, new TwinArray(3, 6, 2, 60, 240));
	$this->addAftSystem(22, new JumpEngine(6, 30, 4, 16)); 
	$this->addAftSystem(23, new Thruster(5, 8, 0, 2, 2));
        $this->addAftSystem(24, new Thruster(5, 16, 0, 3, 2));
        $this->addAftSystem(25, new Thruster(5, 16, 0, 3, 2));   
        $this->addAftSystem(26, new Thruster(5, 8, 0, 2, 2));
		
		$this->addLeftSystem(27, new BattleLaser(4, 6, 6, 240, 0));
		$this->addLeftSystem(28, new BattleLaser(4, 6, 6, 240, 0));
		$this->addLeftSystem(29, new MatterCannon(4, 7, 4, 240, 0));
		$this->addLeftSystem(30, new TwinArray(3, 6, 2, 180, 300));
		$this->addLeftSystem(31, new TwinArray(3, 6, 2, 180, 300));
		$this->addLeftSystem(32, new Thruster(5, 15, 0, 5, 3));
        	$this->addLeftSystem(33, new MassDriver(5, 18, 9, 330, 30));

		$this->addRightSystem(34, new BattleLaser(4, 6, 6, 0, 120));
		$this->addRightSystem(35, new BattleLaser(4, 6, 6, 0, 120));
		$this->addRightSystem(36, new MatterCannon(4, 7, 4, 0, 120));
		$this->addRightSystem(37, new TwinArray(3, 6, 2, 60, 180));
		$this->addRightSystem(38, new TwinArray(3, 6, 2, 60, 180));
		$this->addRightSystem(39, new Thruster(5, 15, 0, 5, 4));
        	$this->addRightSystem(40, new MassDriver(5, 18, 9, 330, 30));

        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(41, new Structure( 6, 68));
        $this->addAftSystem(42, new Structure( 5, 68));
        $this->addLeftSystem(43, new Structure( 5, 80));
        $this->addRightSystem(44, new Structure( 5, 80));
        $this->addPrimarySystem(46, new Structure( 8, 60));
	    
	    

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    9 => "Structure",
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
                    9 => "Twin Array",
                    11 => "Mass Driver",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    6 => "Battle Laser",
                    8 => "Matter Cannon",
                    9 => "Twin Array",
                    11 => "Mass Driver",
                    18 => "Structure",
                    20 => "Primary",
            )
        );
	    
    }
}

?>