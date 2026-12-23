<?php declare(strict_types=1);
class DalithornCommandFrigateRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 250;
        $this->faction = "Nexus Dalithorn Commonwealth (early)";
        $this->phpclass = "DalithornCommandFrigateRefit";
        $this->imagePath = "img/ships/Nexus/Dalithorn_CommandFrigate2.png";
        $this->shipClass = "Drenthivar Command Frigate (2044)";
			$this->variantOf = "Grendithorn Frigate";
			$this->occurence = "rare";
		$this->unofficial = true;
        $this->canvasSize = 100;
	    $this->isd = 2044;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 65;
         
        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 7, 3));
        $this->addPrimarySystem(4, new Hangar(1, 1, 1));
		$this->addPrimarySystem(5, new Magazine(3, 10));
        $this->addPrimarySystem(6, new Thruster(2, 11, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(2, 11, 0, 4, 4));        
        
		$this->addFrontSystem(8, new NexusLightCoilgun(3, 7, 3, 330, 30));
		$this->addFrontSystem(9, new NexusLightGasGun(2, 5, 1, 240, 360));
		$this->addFrontSystem(10, new NexusLightGasGun(2, 5, 1, 0, 120));
        $this->addFrontSystem(11, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(12, new Thruster(2, 8, 0, 2, 1));        
	    
        $this->addAftSystem(13, new Thruster(1, 4, 0, 1, 2));    
        $this->addAftSystem(14, new Thruster(2, 8, 0, 5, 2));    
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
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			6 => "Light Coilgun",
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
