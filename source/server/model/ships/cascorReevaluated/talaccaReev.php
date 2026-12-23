<?php declare(strict_types=1);
class TalaccaReev extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unofficial price change, to get the faction to balanced Tier 2 power level
		
		$this->pointCost = 480;
		$this->faction = "Cascor Commonwealth (reevaluated)";
        $this->phpclass = "TalaccaReev";
        $this->imagePath = "img/ships/CascorTaccaci.png";
        $this->shipClass = "Talacca Frigate Leader";
        $this->canvasSize = 100;
	    $this->agile = true;
	    $this->isd = 2225;
	    $this->occurence ="uncommon";
	    $this->variantOf ="Tacacci Strike Frigate";
	           
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.25;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 70;
         
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 6));
        $this->addPrimarySystem(3, new Engine(3, 14, 0, 6, 4));
		$this->addPrimarySystem(4, new Hangar(3, 1, 1));
		$this->addPrimarySystem(5, new Thruster(3, 16, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(3, 16, 0, 4, 4));
		
        $this->addFrontSystem(7, new Thruster(3, 15, 0, 4, 1));
        $this->addFrontSystem(8, new DualIonBolter(2, 4, 4, 240, 60));
        $this->addFrontSystem(9, new IonTorpedo(3, 5, 4, 240, 360));
        $this->addFrontSystem(10, new IonCannon(3, 6, 4, 240, 120));
        $this->addFrontSystem(11, new IonCannon(3, 6, 4, 240, 120));
        $this->addFrontSystem(12, new IonTorpedo(3, 5, 4, 0, 120));
        $this->addFrontSystem(13, new DualIonBolter(2, 4, 4, 300, 120));
		
        $this->addAftSystem(14, new Thruster(3, 13, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(3, 13, 0, 3, 2));
        $this->addAftSystem(16, new DualIonBolter(2, 4, 4, 60, 300));
	
        $this->addPrimarySystem(18, new Structure( 4, 60));
        
		$this->hitChart = array(
                0=> array(
                        11 => "Thruster",
                        13 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
                        7 => "Ion Cannon",
                        9 => "Ion Torpedo",
                        11 => "Dual Ion Bolter",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Dual Ion Bolter",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}



?>
