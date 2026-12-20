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
         
        $this->addPrimarySystem(new Reactor(2, 4, 0, 0));
        $this->addPrimarySystem(new CnC(2, 6, 0, 0));
        $this->addPrimarySystem(new Scanner(2, 4, 2, 2));
        $this->addPrimarySystem(new Engine(2, 6, 0, 4, 3));
        $this->addAftSystem(new Thruster(2, 12, 0, 4, 1));
        $this->addAftSystem(new Thruster(2, 12, 0, 4, 2));        
		$this->addPrimarySystem(new Hangar(0, 4, 2));
		
		$this->addLeftSystem(new NexusIonBolter(1, 2, 2, 180, 60));
        $this->addLeftSystem(new Thruster(2, 12, 0, 4, 3));
		$this->addLeftSystem(new FighterRail(3, 3, 3, 0, 'light'));
		$this->addLeftSystem(new FighterRail(3, 3, 3, 0, 'light'));
	    
		$this->addRightSystem(new NexusIonBolter(1, 2, 2, 300, 180));
        $this->addRightSystem(new Thruster(2, 12, 0, 4, 4));    
		$this->addRightSystem(new FighterRail(3, 3, 3, 0, 'light'));
		$this->addRightSystem(new FighterRail(3, 3, 3, 0, 'light'));
       
        $this->addPrimarySystem(new Structure(3, 40));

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
