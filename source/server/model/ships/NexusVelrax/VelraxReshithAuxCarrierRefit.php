<?php declare(strict_types=1);
class VelraxReshithAuxCarrierRefit extends MediumShipLeftRight{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 140;
        $this->faction = "Nexus Velrax Republic";
        $this->phpclass = "VelraxReshithAuxCarrierRefit";
        $this->imagePath = "img/ships/Nexus/velraxKrissith.png";
        $this->shipClass = "Reshith Auxiliary Carrier (2115)";
		$this->unofficial = true;
        $this->canvasSize = 100;
	    $this->isd = 2115;
		$this->limited = 10;
		
        $this->fighters = array("light"=>12);

        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = -15;
         
        $this->addPrimarySystem(0, new Reactor(2, 4, 0, 0));
        $this->addPrimarySystem(1, new CnC(2, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 4, 2, 2));
        $this->addPrimarySystem(3, new Engine(2, 6, 0, 4, 3));
        $this->addAftSystem(4, new Thruster(2, 12, 0, 4, 1));
        $this->addAftSystem(5, new Thruster(2, 12, 0, 4, 2));        
		$this->addPrimarySystem(6, new Hangar(0, 4, 2));
		
		$this->addLeftSystem(7, new NexusIonBolter(1, 2, 2, 180, 60));
        $this->addLeftSystem(8, new Thruster(2, 12, 0, 4, 3));
		$this->addLeftSystem(9, new FighterRail(3, 3, 3, 0, 'light'));
		$this->addLeftSystem(10, new FighterRail(3, 3, 3, 0, 'light'));
	    
		$this->addRightSystem(11, new NexusIonBolter(1, 2, 2, 300, 180));
        $this->addRightSystem(12, new Thruster(2, 12, 0, 4, 4));    
		$this->addRightSystem(13, new FighterRail(3, 3, 3, 0, 'light'));
		$this->addRightSystem(14, new FighterRail(3, 3, 3, 0, 'light'));
       
        $this->addPrimarySystem(16, new Structure(3, 40));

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
				6 => "Thruster",
				9 => "Ion Bolter",
				17 => "Structure",
				20 => "Primary",
			),

			4=> array(
				6 => "Thruster",
				9 => "Ion Bolter",
				17 => "Structure",
				20 => "Primary",
		),

	);

        
        }
    }
?>
