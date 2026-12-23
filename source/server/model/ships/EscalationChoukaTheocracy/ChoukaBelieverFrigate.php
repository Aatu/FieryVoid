<?php declare(strict_types=1);
class ChoukaBelieverFrigate extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 250;
        $this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaBelieverFrigate";
        $this->imagePath = "img/ships/EscalationWars/ChoukaBeliever.png";
        $this->shipClass = "Believer Frigate";
		$this->unofficial = true;
        $this->agile = true;
        $this->canvasSize = 75;
	    $this->isd = 1880;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
        
        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 9, 4, 4));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 8, 2));
        $this->addPrimarySystem(4, new Hangar(3, 1, 1));
        $this->addPrimarySystem(5, new Thruster(1, 8, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(1, 8, 0, 4, 4));        
        
        $this->addFrontSystem(7, new EWHeavyPlasmaGun(2, 5, 3, 240, 60));
        $this->addFrontSystem(8, new EWHeavyPlasmaGun(2, 5, 3, 240, 60));
        $this->addFrontSystem(9, new EWHeavyPlasmaGun(2, 5, 3, 300, 120));
        $this->addFrontSystem(10, new EWHeavyPlasmaGun(2, 5, 3, 300, 120));
		$this->addFrontSystem(11, new EWPointPlasmaGun(1, 3, 2, 270, 90));
		$this->addFrontSystem(12, new EWPointPlasmaGun(1, 3, 2, 270, 90));
        $this->addFrontSystem(13, new Thruster(1, 5, 0, 3, 1));
        $this->addFrontSystem(14, new Thruster(1, 5, 0, 3, 1));
	    
		$this->addAftSystem(15, new EWPointPlasmaGun(1, 3, 2, 90, 270));
        $this->addAftSystem(16, new Thruster(2, 9, 0, 4, 2));    
        $this->addAftSystem(17, new Thruster(2, 9, 0, 4, 2));    
       
        $this->addPrimarySystem(19, new Structure(3, 42));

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
			5 => "Thruster",
			8 => "Heavy Plasma Gun",
			10 => "Point Plasma Gun",
			16 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			9 => "Point Plasma Gun",
			16 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
