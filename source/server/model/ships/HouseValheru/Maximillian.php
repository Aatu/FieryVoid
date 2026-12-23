<?php declare(strict_types=1);
class Maximillian extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "House Valheru";
        $this->phpclass = "Maximillian";
        $this->imagePath = "img/ships/Maximillian.png";
        $this->shipClass = "Maximillian Defense Frigate";
//			$this->variantOf = "Maximus Defense Frigate";
//			$this->occurence = "rare";
        $this->agile = true;
        $this->canvasSize = 100;
        $this->isd = 2191;
		$this->unofficial = true;

	    $this->notes = 'Common variant if part of a House Valheru only force.';
        
        $this->forwardDefense = 12;
        $this->sideDefense = 13;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(5, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 4, 7));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(4, 1, 1));
		$this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
		
		$this->addPrimarySystem(7, new GuardianArray(3, 4, 2, 0, 360));
		$this->addPrimarySystem(8, new GuardianArray(3, 4, 2, 0, 360));
		$this->addPrimarySystem(9, new GuardianArray(3, 4, 2, 0, 360));
		
        $this->addFrontSystem(10, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(12, new GuardianArray(3, 4, 2, 240, 120));
        $this->addFrontSystem(13, new GuardianArray(3, 4, 2, 240, 120));
		
        $this->addAftSystem(14, new Thruster(3, 12, 0, 5, 2));
        $this->addAftSystem(15, new Thruster(3, 12, 0, 5, 2));
		$this->addAftSystem(16, new GuardianArray(3, 4, 2, 60, 300));
        $this->addAftSystem(17, new GuardianArray(3, 4, 2, 60, 300));
    
        $this->addPrimarySystem(19, new Structure( 5, 45));

	$this->hitChart = array(
                0=> array(
                        7 => "Thruster",
                        10 => "Guardian Array",
                        13 => "Scanner",
						16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        11 => "Guardian Array",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        9 => "Guardian Array",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );    
		
    }

}



?>
