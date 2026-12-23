<?php declare(strict_types=1);
class ChoukaRaiderWrathWarship extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 180;
        $this->faction = "Escalation Wars Chouka Raider";
        $this->phpclass = "ChoukaRaiderWrathWarship";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRaiderWrathWarship.png";
        $this->shipClass = "Wrath Warship";
		$this->unofficial = true;
        $this->canvasSize = 75;
	    $this->isd = 1949;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 4;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 6, 3, 3));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 5));
        $this->addPrimarySystem(4, new Hangar(2, 2, 2));
        $this->addPrimarySystem(5, new Thruster(1, 8, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(1, 8, 0, 4, 4));     
        
		$this->addFrontSystem(7, new MediumPlasma(1, 5, 3, 240, 360));
		$this->addFrontSystem(8, new MediumPlasma(1, 5, 3, 0, 120));
        $this->addFrontSystem(9, new Thruster(2, 8, 0, 4, 1));
	    
		$this->addAftSystem(10, new LightPlasma(1, 4, 2, 120, 240));
        $this->addAftSystem(11, new Thruster(2, 6, 0, 2, 2));    
        $this->addAftSystem(12, new Thruster(2, 6, 0, 2, 2));    
        $this->addAftSystem(13, new Thruster(2, 6, 0, 2, 2));    
        $this->addAftSystem(14, new Thruster(2, 6, 0, 2, 2));    
       
        $this->addPrimarySystem(16, new Structure(3, 42));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Thruster",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			8 => "Medium Plasma Cannon",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Light Plasma Cannon",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
