<?php declare(strict_types=1);
class DalithornSmallScoutRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 255;
        $this->faction = "Nexus Dalithorn Commonwealth (early)";
        $this->phpclass = "DalithornSmallScoutRefit";
        $this->imagePath = "img/ships/Nexus/Dalithorn_SmallScout2.png";
        $this->shipClass = "Caldrus Small Scout (2048)";
			$this->variantOf = "Caldrus Small Scout";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->canvasSize = 100;
        $this->limited = 33;

	    $this->isd = 2048;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(3, 10, 4, 4));
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(1, 1, 1));
		$this->addPrimarySystem(5, new Magazine(3, 10));
        $this->addPrimarySystem(6, new Thruster(2, 11, 0, 3, 3));
        $this->addPrimarySystem(7, new Thruster(2, 11, 0, 3, 4));        
        
        $this->addFrontSystem(8, new ELINTScanner(3, 10, 4, 2));
		$this->addFrontSystem(9, new NexusLightGasGun(2, 5, 1, 240, 360));
		$this->addFrontSystem(10, new NexusLightGasGun(2, 5, 1, 0, 120));
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 2, 1));
	    
        $this->addAftSystem(13, new Thruster(1, 4, 0, 1, 2));    
        $this->addAftSystem(14, new Thruster(2, 8, 0, 4, 2));    
        $this->addAftSystem(15, new Thruster(1, 4, 0, 1, 2));    
		$this->addAftSystem(16, new NexusLightGasGun(2, 5, 1, 240, 60));
		$this->addAftSystem(17, new NexusLightGasGun(2, 5, 1, 300, 120));
		$this->addAftSystem(18, new NexusShatterGun(1, 2, 1, 180, 60));
		$this->addAftSystem(19, new NexusShatterGun(1, 2, 1, 300, 180));
       
        $this->addPrimarySystem(21, new Structure(4, 39));


	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			10 => "Magazine",
			12 => "ELINT Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			6 => "ELINT Scanner",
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
