<?php declare(strict_types=1);
class VelraxHeavyTransportRefit extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 160;
	$this->faction = "Nexus Support Units";
        $this->phpclass = "VelraxHeavyTransportRefit";
        $this->imagePath = "img/ships/Nexus/velraxVersythe.png";
        $this->shipClass = "Velrax Vorketh Heavy Transport (2108)";
			$this->variantOf = "Velrax Vorketh Heavy Transport";
			$this->occurence = "common";
	    $this->isd = 2108;
        $this->canvasSize = 125;
		$this->unofficial = true;

        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 8, 3, 3));
        $this->addPrimarySystem(3, new Engine(3, 15, 0, 6, 4));
        $this->addPrimarySystem(4, new Hangar(2, 2, 2));
        $this->addAftSystem(5, new Thruster(3, 12, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(7, new Thruster(3, 12, 0, 3, 2));

        $this->addLeftSystem(8, new DualIonBolter(2, 4, 4, 180, 60));
        $this->addLeftSystem(9, new DualIonBolter(2, 4, 4, 120, 360));
		$this->addLeftSystem(10, new Hangar(1, 2, 2));
        $this->addLeftSystem(11, new Thruster(3, 12, 0, 3, 3));
		$this->addLeftSystem(12, new CargoBay(1, 30)); 
		$this->addLeftSystem(13, new CargoBay(1, 30)); 

        $this->addRightSystem(14, new DualIonBolter(2, 4, 4, 300, 180));
        $this->addRightSystem(15, new DualIonBolter(2, 4, 4, 0, 240));
		$this->addRightSystem(16, new Hangar(1, 2, 2));
        $this->addRightSystem(17, new Thruster(3, 12, 0, 3, 4));
		$this->addRightSystem(18, new CargoBay(1, 30)); 
		$this->addRightSystem(19, new CargoBay(1, 30)); 

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(21, new Structure(3, 36));
        $this->addLeftSystem(22, new Structure(3, 28));
        $this->addRightSystem(23, new Structure(3, 28));
    
            $this->hitChart = array(
        		0=> array(
        				9 => "Structure",
        				12 => "2:Thruster",
        				14 => "Scanner",
        				16 => "Engine",
						17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				4 => "Thruster",
						9 => "Cargo Bay",
						10 => "Hangar",
        				12 => "Dual Ion Bolter",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
						9 => "Cargo Bay",
						10 => "Hangar",
        				12 => "Dual Ion Bolter",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
