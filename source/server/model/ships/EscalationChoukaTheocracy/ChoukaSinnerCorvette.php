<?php declare(strict_types=1);
class ChoukaSinnerCorvette extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 200;
        $this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaSinnerCorvette";
        $this->imagePath = "img/ships/EscalationWars/ChoukaSinner.png";
        $this->shipClass = "Sinner Corvette";
		$this->unofficial = true;
        $this->agile = true;		
        $this->canvasSize = 75;
	    $this->isd = 1875;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 10;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
         
		$this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 7, 4, 4));
        $this->addPrimarySystem(3, new Engine(3, 11, 0, 6, 2));
        $this->addPrimarySystem(4, new Hangar(2, 1, 1));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(2, 10, 0, 4, 4));        
        
		$this->addFrontSystem(7, new EWPointPlasmaGun(1, 3, 2, 240, 60));
        $this->addFrontSystem(8, new EWHeavyPlasmaGun(2, 5, 3, 240, 360));
        $this->addFrontSystem(9, new EWHeavyPlasmaGun(2, 5, 3, 0, 120));
		$this->addFrontSystem(10, new EWPointPlasmaGun(1, 3, 2, 300, 120));
        $this->addFrontSystem(11, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(12, new Thruster(2, 8, 0, 2, 1));
	    
		$this->addAftSystem(13, new EWPointPlasmaGun(1, 3, 2, 120, 300));
		$this->addAftSystem(14, new EWPointPlasmaGun(1, 3, 2, 60, 240));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 1, 2));    
        $this->addAftSystem(16, new Thruster(2, 12, 0, 4, 2));    
        $this->addAftSystem(17, new Thruster(2, 6, 0, 1, 2));    
       
        $this->addPrimarySystem(19, new Structure(3, 34));


	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Scanner",
			14 => "Engine",
			16 => "Hangar",
			18 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			7 => "Heavy Plasma Gun",
			9 => "Point Plasma Gun",
			16 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Point Plasma Gun",
			16 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
