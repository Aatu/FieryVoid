<?php declare(strict_types=1);
class ChoukaDevotionFreeTrader extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 180;
        $this->faction = "Escalation Wars Support Units";
        $this->phpclass = "ChoukaDevotionFreeTrader";
        $this->imagePath = "img/ships/EscalationWars/ChoukaDevotion.png";
        $this->shipClass = "Chouka Devotion Free Trader";
		$this->unofficial = true;
        $this->canvasSize = 75;
	    $this->isd = 1940;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(3, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 6, 3, 3));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 5));
        $this->addPrimarySystem(4, new Hangar(2, 2, 2));
        $this->addPrimarySystem(5, new Thruster(1, 8, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(1, 8, 0, 4, 4));     
		$this->addPrimarySystem(7, new CargoBay(1, 15));
		$this->addPrimarySystem(8, new CargoBay(1, 15));
        
		$this->addFrontSystem(9, new LightPlasma(1, 4, 2, 240, 360));
		$this->addFrontSystem(10, new LightPlasma(1, 4, 2, 0, 120));
        $this->addFrontSystem(11, new Thruster(2, 8, 0, 4, 1));
	    
		$this->addAftSystem(12, new LightPlasma(1, 4, 2, 120, 240));
        $this->addAftSystem(13, new Thruster(2, 6, 0, 2, 2));    
        $this->addAftSystem(14, new Thruster(2, 6, 0, 2, 2));    
        $this->addAftSystem(15, new Thruster(2, 6, 0, 2, 2));    
        $this->addAftSystem(16, new Thruster(2, 6, 0, 2, 2));    
       
        $this->addPrimarySystem(18, new Structure(3, 42));


	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			6 => "Thruster",
			10 => "Cargo Bay",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			8 => "Light Plasma Cannon",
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
