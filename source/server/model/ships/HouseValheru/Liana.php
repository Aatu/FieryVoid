<?php declare(strict_types=1);
class Liana extends BaseShip{

    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 520;
        $this->faction = "House Valheru";
        $this->phpclass = "Liana";
        $this->imagePath = "img/ships/Liana.png";
        $this->shipClass = "Liana Testbed Vessel";
		$this->canvasSize = 180; 
//        $this->shipSizeClass = 3;
        $this->limited = 10;
		$this->isd = 2053;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 4;       
         
        $this->addPrimarySystem(0, new Reactor(5, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 9, 3, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 8, 4));	
		$this->addPrimarySystem(4, new Hangar(5, 5, 3));	
        
        $this->addFrontSystem(5, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(8, new TwinArray(3, 6, 2, 300, 180));
		$this->addFrontSystem(9, new SniperCannon(5, 12, 10, 330, 30));
		
        $this->addAftSystem(10, new Thruster(4, 13, 0, 5, 2));
        $this->addAftSystem(11, new Thruster(4, 13, 0, 5, 2));
        $this->addAftSystem(12, new JumpEngine(4, 20, 5, 48));
        $this->addAftSystem(13, new TwinArray(3, 6, 2, 120, 360));
        $this->addAftSystem(14, new TwinArray(3, 6, 2, 0, 240));
        
		$this->addLeftSystem(15, new Thruster(4, 15, 0, 4, 3));

    	$this->addRightSystem(16, new Thruster(4, 15, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(17, new Structure(5, 44));
        $this->addAftSystem(18, new Structure(5, 44));
        $this->addLeftSystem(19, new Structure(5, 48));
        $this->addRightSystem(20, new Structure(5, 48));
        $this->addPrimarySystem(22, new Structure(5, 44));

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
			3 => "Thruster",
			5 => "Twin Array",
			9 => "Sniper Cannon",
			18 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			9 => "Jump Engine",
			11 => "Twin Array",
			18 => "Structure",
			20 => "Primary",
		),

		3=> array(
			4 => "Thruster",
			18 => "Structure",
			20 => "Primary",
		),

		4=> array(
			4 => "Thruster",
			18 => "Structure",
			20 => "Primary",
		),

	);

		
    }
}
?>