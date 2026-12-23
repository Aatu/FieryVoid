<?php declare(strict_types=1);
class federationPatroller extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 525;
        $this->faction = "Terran Federation";
        $this->phpclass = "federationPatroller";
        $this->imagePath = "img/ships/federationPatroller.png";
        $this->shipClass = "Patroller";
		$this->unofficial = true;
        $this->agile = true;
        $this->canvasSize = 100;
//	    $this->isd = 2108;

	    $this->notes = 'Atmospheric Capable.';
        
        $this->forwardDefense = 11;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 2));
        $this->addPrimarySystem(1, new CnC(6, 10, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 14, 5, 7));
        $this->addPrimarySystem(3, new Engine(5, 12, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(3, 2, 2));
        $this->addPrimarySystem(5, new Thruster(4, 13, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 13, 0, 5, 4));        
        
		$this->addFrontSystem(7, new PlasmaBolt(3, 5, 2, 240, 60));
		$this->addFrontSystem(8, new HeavyLaser(5, 8, 6, 300, 60));
		$this->addFrontSystem(9, new PlasmaBolt(3, 5, 2, 300, 120));
        $this->addFrontSystem(10, new Thruster(3, 12, 0, 4, 1));
        $this->addFrontSystem(11, new Thruster(3, 12, 0, 4, 1));
	    
		$this->addAftSystem(12, new PlasmaBolt(3, 5, 2, 120, 300));
        $this->addAftSystem(13, new Thruster(3, 8, 0, 2, 2));    
        $this->addAftSystem(14, new Thruster(3, 18, 0, 8, 2));    
        $this->addAftSystem(15, new Thruster(3, 8, 0, 2, 2));    
		$this->addAftSystem(16, new PlasmaBolt(3, 5, 2, 60, 240));
       
        $this->addPrimarySystem(18, new Structure(5, 50));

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
			4 => "Thruster",
			7 => "Heavy Laser",
			9 => "Plasma Bolt",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			10 => "Plasma Bolt",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
