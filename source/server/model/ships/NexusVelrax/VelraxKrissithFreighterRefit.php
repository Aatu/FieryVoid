<?php declare(strict_types=1);
class VelraxKrissithFreighterRefit extends MediumShipLeftRight{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 95;
        $this->faction = "Nexus Support Units";
        $this->phpclass = "VelraxKrissithFreighterRefit";
        $this->imagePath = "img/ships/Nexus/velraxKrissith.png";
        $this->shipClass = "Velrax Krissith Freighter (2112)";
			$this->variantOf = "Velrax Krissith Freighter";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->canvasSize = 100;
	    $this->isd = 2112;

        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = -15;

		$cA = new CargoBay(2, 30);
		$cB = new CargoBay(2, 30);
		$cC = new CargoBay(2, 30);
		$cD = new CargoBay(2, 30);
		$cE = new CargoBay(2, 30);
		$cF = new CargoBay(2, 30);
		
		$cA->displayName = "Cargo Bay A";
		$cB->displayName = "Cargo Bay B";
		$cC->displayName = "Cargo Bay C";
		$cD->displayName = "Cargo Bay D";
		$cE->displayName = "Cargo Bay E";
		$cF->displayName = "Cargo Bay F";
         
        $this->addPrimarySystem(0, new Reactor(2, 4, 0, 0));
        $this->addPrimarySystem(1, new CnC(2, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 4, 2, 2));
        $this->addPrimarySystem(3, new Engine(2, 6, 0, 4, 3));
        $this->addAftSystem(4, new Thruster(2, 12, 0, 4, 1));
        $this->addAftSystem(5, new Thruster(2, 12, 0, 4, 2));        
		$this->addPrimarySystem(6, new Hangar(0, 4, 2));
		
		$this->addLeftSystem(7, new NexusIonBolter(1, 2, 2, 180, 60));
        $this->addLeftSystem(8, new Thruster(2, 12, 0, 4, 3));
        $this->addLeftSystem(9, $cA);
        $this->addLeftSystem(10, $cB);
        $this->addLeftSystem(11, $cC);
	    
		$this->addRightSystem(12, new NexusIonBolter(1, 2, 2, 300, 180));
        $this->addRightSystem(13, new Thruster(2, 12, 0, 4, 4));    
        $this->addRightSystem(14, $cD);
        $this->addRightSystem(15, $cE);
        $this->addRightSystem(16, $cF);
       
        $this->addPrimarySystem(18, new Structure(3, 40));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "2:Thruster",
			12 => "0:Scanner",
			15 => "0:Engine",
			17 => "0:Hangar",
			19 => "0:Reactor",
			20 => "0:C&C",
		),

			3=> array(
				3 => "Thruster",
				5 => "Ion Bolter",
   				7 => "Cargo Bay A",
   				9 => "Cargo Bay B",
				11=> "Cargo Bay C",
				17 => "Structure",
				20 => "Primary",
			),

			4=> array(
				3 => "Thruster",
				5 => "Ion Bolter",
   				7 => "Cargo Bay D",
   				9 => "Cargo Bay E",
				11=> "Cargo Bay F",
				17 => "Structure",
				20 => "Primary",
		),

	);

        
        }
    }
?>
