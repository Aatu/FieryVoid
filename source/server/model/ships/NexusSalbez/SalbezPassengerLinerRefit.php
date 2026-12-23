<?php declare(strict_types=1);
class SalbezPassengerLinerRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 40;
        $this->faction = "Nexus Support Units";
        $this->phpclass = "SalbezPassengerLinerRefit";
        $this->imagePath = "img/ships/Nexus/salbez_drevnan3.png";
        $this->shipClass = "Sal-bez Passenger Liner (2102)";
			$this->variantOf = "Sal-bez Passenger Liner";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->canvasSize = 90;
	    $this->isd = 2001;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 999; //cannot roll (2026-12-20: the lines were commented out, which let it roll and pivot for free)
        $this->pivotcost = 999; //cannot pivot
        $this->iniativebonus = 10;
         
        $this->addPrimarySystem(0, new Reactor(2, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(1, 6, 1, 3));
        $this->addPrimarySystem(3, new Engine(2, 9, 0, 6, 4));
		$this->addPrimarySystem(4, new LightParticleBeamShip(2, 2, 1, 0, 360));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 8, 0, 3, 4));        
        $this->addPrimarySystem(7, new Hangar(0, 4, 4));
        
		$this->addFrontSystem(8, new Quarters(1, 6));
		$this->addFrontSystem(9, new Quarters(1, 6));
		$this->addFrontSystem(10, new Quarters(1, 6));
        $this->addFrontSystem(11, new Thruster(2, 6, 0, 4, 1));
	    
		$this->addAftSystem(12, new Quarters(1, 6));
		$this->addAftSystem(13, new Quarters(1, 6));
		$this->addAftSystem(14, new Quarters(1, 6));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 3, 2));    
        $this->addAftSystem(16, new Thruster(2, 6, 0, 3, 2));    
       
        $this->addPrimarySystem(18, new Structure(3, 36));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			7 => "Thruster",
			9 => "Light Particle Beam",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			10 => "Quarters",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			10 => "Quarters",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
