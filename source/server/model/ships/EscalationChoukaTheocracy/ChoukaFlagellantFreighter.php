<?php declare(strict_types=1);
class ChoukaFlagellantFreighter extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 150;
        $this->faction = "Escalation Wars Support Units";
        $this->phpclass = "ChoukaFlagellantFreighter";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRevelation.png";
        $this->shipClass = "Chouka Flagellant Armed Freighter";
		$this->unofficial = true;
        $this->canvasSize = 75;
	    $this->isd = 1916;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = -20;
         
		$this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 4, 4));
        $this->addPrimarySystem(3, new Engine(3, 10, 0, 6, 2));
        $this->addPrimarySystem(4, new Hangar(3, 4, 1));
		$this->addPrimarySystem(5, new Quarters(3, 12));
        $this->addPrimarySystem(6, new Thruster(2, 11, 0, 3, 3));
        $this->addPrimarySystem(7, new Thruster(2, 11, 0, 3, 4));        
        
		$this->addFrontSystem(8, new CargoBay(2, 24));
		$this->addFrontSystem(9, new CargoBay(2, 24));
        $this->addFrontSystem(10, new LightPlasma(2, 4, 2, 300, 60));	
		$this->addFrontSystem(11, new EWPointPlasmaGun(1, 3, 2, 180, 360));
		$this->addFrontSystem(12, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addFrontSystem(13, new Thruster(2, 13, 0, 3, 1));

		$this->addAftSystem(14, new CargoBay(2, 24));
		$this->addAftSystem(15, new CargoBay(2, 24));
		$this->addAftSystem(16, new EWPointPlasmaGun(1, 3, 2, 180, 360));
		$this->addAftSystem(17, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addAftSystem(18, new Thruster(2, 18, 0, 6, 2));    
       
        $this->addPrimarySystem(20, new Structure(3, 56));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Quarters",
			13 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			5 => "Light Plasma Cannon",
			7 => "Point Plasma Gun",
			11 => "Cargo Bay",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			7 => "Point Plasma Gun",
			11 => "Cargo Bay",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
