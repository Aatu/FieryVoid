<?php declare(strict_types=1);
class DalithornMinesweeperRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 270;
        $this->faction = "Nexus Dalithorn Commonwealth (early)";
        $this->phpclass = "DalithornMinesweeperRefit";
        $this->imagePath = "img/ships/Nexus/Dalithorn_Frigate2.png";
        $this->shipClass = "Velivorn Minesweeper (2047)";
			$this->variantOf = "Grendithorn Frigate";
			$this->occurence = "rare";
		$this->unofficial = true;
        $this->canvasSize = 100;
	    $this->isd = 2047;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
        $this->minesweeperbonus = 2;
        
        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(1, 1, 1));
		$this->addPrimarySystem(5, new Magazine(3, 10));
        $this->addPrimarySystem(6, new Thruster(2, 11, 0, 3, 3));
        $this->addPrimarySystem(7, new Thruster(2, 11, 0, 3, 4));        
        
		$this->addFrontSystem(8, new NexusLightGasGun(2, 5, 1, 240, 360));
		$this->addFrontSystem(9, new NexusLightGasGun(2, 5, 1, 240, 360));
		$this->addFrontSystem(10, new NexusLightGasGun(2, 5, 1, 0, 120));
		$this->addFrontSystem(11, new NexusLightGasGun(2, 5, 1, 0, 120));
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(13, new Thruster(3, 8, 0, 2, 1));
	    
        $this->addAftSystem(14, new Thruster(1, 4, 0, 1, 2));    
        $this->addAftSystem(15, new Thruster(2, 8, 0, 4, 2));    
        $this->addAftSystem(16, new Thruster(1, 4, 0, 1, 2));    
		$this->addAftSystem(17, new NexusLightGasGun(2, 5, 1, 240, 60));
		$this->addAftSystem(18, new NexusLightGasGun(2, 5, 1, 300, 120));
		$this->addAftSystem(19, new NexusShatterGun(1, 2, 1, 180, 60));
		$this->addAftSystem(20, new NexusShatterGun(1, 2, 1, 300, 180));
       
        $this->addPrimarySystem(22, new Structure(4, 39));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			10 => "Magazine",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			8 => "Light Gas Gun",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Shatter Gun",
			10 => "Light Gas Gun",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
