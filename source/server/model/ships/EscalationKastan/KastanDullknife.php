<?php declare(strict_types=1);
class KastanDullknife extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 150;
        $this->faction = "Escalation Wars Support Units";
        $this->phpclass = "KastanDullknife";
        $this->imagePath = "img/ships/EscalationWars/KastanDullKnife.png";
        $this->shipClass = "Kastan Dullknife Priority Freighter";
//			$this->variantOf = "Battleknife";
//			$this->occurence = "common";
		$this->unofficial = true;
        $this->agile = true;		
        $this->canvasSize = 75;
	    $this->isd = 1890;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 70;
         
		$this->addPrimarySystem(0, new Reactor(3, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 6, 2, 3));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(2, 3, 1));
        $this->addPrimarySystem(5, new Thruster(2, 9, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 9, 0, 3, 4));        
        
		$this->addFrontSystem(7, new CargoBay(2, 15));
        $this->addFrontSystem(8, new EWLaserBolt(2, 4, 2, 240, 120));
		$this->addFrontSystem(9, new CargoBay(2, 15));
        $this->addFrontSystem(10, new Thruster(2, 6, 0, 4, 1));
        $this->addFrontSystem(11, new Thruster(2, 6, 0, 4, 1));
	    
		$this->addAftSystem(12, new EWLaserBolt(2, 4, 2, 180, 60));
		$this->addAftSystem(13, new EWLaserBolt(2, 4, 2, 300, 180));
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
			8 => "Cargo Bay",
			10 => "Laser Bolt",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			7 => "Laser Bolt",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
