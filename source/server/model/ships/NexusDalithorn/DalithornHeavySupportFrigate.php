<?php declare(strict_types=1);
class DalithornHeavySupportFrigate extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 260;
        $this->faction = "Nexus Dalithorn Commonwealth";
        $this->phpclass = "DalithornHeavySupportFrigate";
        $this->imagePath = "img/ships/Nexus/Dalithorn_SupportFrigate2.png";
        $this->shipClass = "Drenval Heavy Support Frigate";
			$this->variantOf = "Omethiron Heavy Frigate";
			$this->occurence = "uncommon";
		$this->unofficial = true;
        $this->canvasSize = 100;
	    $this->isd = 2108;

        $this->fighters = array("superheavy"=>1);
        
        $this->forwardDefense = 10;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 8, 2));
        $this->addPrimarySystem(4, new Hangar(1, 1, 1));
		$this->addPrimarySystem(5, new Magazine(3, 10));
        $this->addPrimarySystem(6, new Thruster(2, 14, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(2, 14, 0, 4, 4));        
        
		$this->addFrontSystem(8, new Catapult(1, 6));
		$this->addFrontSystem(9, new NexusMinigun(2, 4, 1, 240, 60));
		$this->addFrontSystem(10, new NexusMinigun(2, 4, 1, 300, 120));
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 2, 1));
	    
        $this->addAftSystem(13, new Thruster(1, 5, 0, 2, 2));    
        $this->addAftSystem(14, new Thruster(2, 12, 0, 4, 2));    
        $this->addAftSystem(15, new Thruster(1, 5, 0, 2, 2));    
		$this->addAftSystem(16, new NexusProtector(1, 4, 1, 180, 60));
		$this->addAftSystem(17, new NexusProtector(1, 4, 1, 300, 180));
		$this->addAftSystem(18, new NexusMinigun(2, 4, 1, 240, 60));
		$this->addAftSystem(19, new NexusMinigun(2, 4, 1, 300, 120));
       
        $this->addPrimarySystem(21, new Structure(4, 48));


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
			6 => "Catapult",
			8 => "Minigun",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Protector",
			10 => "Minigun",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
