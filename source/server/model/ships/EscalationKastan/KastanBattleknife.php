<?php declare(strict_types=1);
class KastanBattleknife extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 200;
        $this->faction = "Escalation Wars Kastan Monarchy";
        $this->phpclass = "KastanBattleknife";
        $this->imagePath = "img/ships/EscalationWars/KastanBattleknife.png";
        $this->shipClass = "Battleknife";
		$this->unofficial = true;
        $this->agile = true;		
        $this->canvasSize = 75;
	    $this->isd = 1865;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 70;
         
		$this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 2, 4));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(2, 1, 1));
        $this->addPrimarySystem(5, new Thruster(1, 9, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(1, 9, 0, 3, 4));        
        
		$this->addFrontSystem(7, new MediumPlasma(2, 5, 3, 240, 60));
        $this->addFrontSystem(8, new LightPlasma(1, 4, 2, 240, 120));
        $this->addFrontSystem(9, new MediumPlasma(2, 5, 3, 300, 120));
        $this->addFrontSystem(10, new Thruster(1, 6, 0, 4, 1));
        $this->addFrontSystem(11, new Thruster(1, 6, 0, 4, 1));
	    
		$this->addAftSystem(12, new LightPlasma(1, 4, 2, 180, 60));
		$this->addAftSystem(13, new LightPlasma(1, 4, 2, 300, 180));
        $this->addAftSystem(14, new Thruster(2, 12, 0, 10, 2));    
       
        $this->addPrimarySystem(16, new Structure(3, 30));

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
			5 => "Thruster",
			8 => "Medium Plasma Cannon",
			10 => "Light Plasma Cannon",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			7 => "Light Plasma Cannon",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
