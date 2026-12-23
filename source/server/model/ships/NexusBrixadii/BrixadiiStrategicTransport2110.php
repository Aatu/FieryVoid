<?php declare(strict_types=1);
class BrixadiiStrategicTransport2110 extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 165;
        $this->faction = "Nexus Support Units";
        $this->phpclass = "BrixadiiStrategicTransport2110";
        $this->imagePath = "img/ships/Nexus/brixadii_strategic_transport.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Brixadii Marrgex Strategic Transport (2110)";
			$this->variantOf = "Brixadii Marrgex Strategic Transport";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->isd = 2110;
        $this->limited = 10;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 9, 4, 4));
        $this->addPrimarySystem(3, new Engine(3, 25, 0, 10, 3));
        $this->addPrimarySystem(4, new Thruster(3, 23, 0, 5, 3));
        $this->addPrimarySystem(5, new Thruster(3, 23, 0, 5, 4));
      
        $this->addFrontSystem(6, new Thruster(3, 15, 0, 5, 1));
        $this->addFrontSystem(7, new Thruster(3, 15, 0, 5, 1));
    	$this->addFrontSystem(8, new ScatterPulsar(2, 4, 2, 240, 60));
        $this->addFrontSystem(9, new ScatterPulsar(2, 4, 2, 300, 120));
        $this->addFrontSystem(10, new CargoBay(2, 40));
        $this->addFrontSystem(11, new CargoBay(2, 40));
                
        $this->addAftSystem(12, new Thruster(3, 20, 0, 5, 2));
        $this->addAftSystem(13, new Thruster(3, 20, 0, 5, 2));
        $this->addAftSystem(14, new ScatterPulsar(2, 4, 2, 90, 270));
        $this->addAftSystem(15, new Hangar(1, 2, 2));
        $this->addAftSystem(16, new CargoBay(2, 40));
        $this->addAftSystem(17, new CargoBay(2, 40));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 3, 36));
        $this->addAftSystem(19, new Structure( 3, 31));
        $this->addPrimarySystem(21, new Structure( 3, 40));
        
        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
                    13 => "Thruster",
                    15 => "Scanner",
                    18 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
                    7 => "Scatter Pulsar",
					12 => "Cargo Bay",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					7 => "Scatter Pulsar",
					8 => "Hangar",
					13 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
