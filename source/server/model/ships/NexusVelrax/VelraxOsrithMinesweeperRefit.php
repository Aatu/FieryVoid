<?php declare(strict_types=1);
class VelraxOsrithMinesweeperRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 310;
        $this->faction = "Nexus Velrax Republic";
        $this->phpclass = "VelraxOsrithMinesweeperRefit";
        $this->imagePath = "img/ships/Nexus/velraxSathrin.png";
        $this->shipClass = "Osrith Minesweeper (2111)";
			$this->variantOf = "Sathrin Border Frigate (2108)";
			$this->occurence = "uncommon";
		$this->unofficial = true;
        $this->agile = true;
        $this->canvasSize = 100;
	    $this->isd = 2111;

	    $this->notes = 'Atmospheric Capable.';

        $this->forwardDefense = 11;
        $this->sideDefense = 13;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
        $this->minesweeperbonus = 2;
         
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 10, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 14, 5, 5));
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
        $this->addPrimarySystem(5, new Thruster(3, 12, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 12, 0, 4, 4));        
        
		$this->addFrontSystem(7, new NexusStreakInterceptor(3, 4, 1, 240, 60));
		$this->addFrontSystem(8, new NexusStreakInterceptor(3, 4, 1, 300, 120));
		$this->addFrontSystem(9, new DualIonBolter(2, 4, 4, 270, 90));
        $this->addFrontSystem(10, new Thruster(2, 12, 0, 4, 1));
	    
        $this->addAftSystem(11, new Thruster(3, 9, 0, 4, 2));    
        $this->addAftSystem(12, new Thruster(3, 9, 0, 4, 2));    
		$this->addAftSystem(13, new DualIonBolter(2, 4, 4, 120, 360));
		$this->addAftSystem(14, new DualIonBolter(2, 4, 4, 0, 240));
       
        $this->addPrimarySystem(16, new Structure(4, 50));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Thruster",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			7 => "Streak Interceptor",
			9 => "Dual Ion Bolter",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			10 => "Dual Ion Bolter",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
