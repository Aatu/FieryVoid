<?php declare(strict_types=1);
class BrixadiiFreighter2110 extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 120;
        $this->faction = "Nexus Support Units";
        $this->phpclass = "BrixadiiFreighter2110";
        $this->imagePath = "img/ships/Nexus/brixadii_strategic_transport.png";
		$this->canvasSize = 100; //img has 200px per side
        $this->shipClass = "Brixadii Vreltix Civilian Freighter (2110)";
			$this->variantOf = "Brixadii Vreltix Civilian Freighter";
			$this->occurence = "common";
		$this->unofficial = true;
   		$this->isd = 2110;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = -2*5;
         
        $this->addPrimarySystem(0, new Reactor(2, 3, 0, 0));
        $this->addPrimarySystem(1, new CnC(2, 3, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 9, 2, 2));
        $this->addPrimarySystem(3, new Engine(2, 8, 0, 6, 4));
        $this->addPrimarySystem(4, new Hangar(0, 2, 2));
        $this->addPrimarySystem(5, new Thruster(2, 12, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 12, 0, 3, 4));
      
        $this->addFrontSystem(7, new Thruster(2, 12, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(2, 12, 0, 3, 1));
		$this->addFrontSystem(9, new ScatterPulsar(2, 4, 2, 180, 60));
		$this->addFrontSystem(10, new ScatterPulsar(2, 4, 2, 300, 180));
        $this->addFrontSystem(11, new CargoBay(2, 40));
        $this->addFrontSystem(12, new CargoBay(2, 40));
                
        $this->addAftSystem(13, new Thruster(2, 12, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(2, 12, 0, 3, 2));
        $this->addAftSystem(15, new CargoBay(2, 40));
        $this->addAftSystem(16, new CargoBay(2, 40));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(18, new Structure( 3, 40));
        $this->hitChart = array(
            0=> array(
                    9 => "Thruster",
					11 => "Hangar",
                    14 => "Scanner",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
                    4 => "Scatter Pulsar",
					12 => "Cargo Bay",
					17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    4 => "Thruster",
					12 => "Cargo Bay",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}

?>
