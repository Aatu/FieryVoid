<?php declare(strict_types=1);
class VelraxCarytheRefit extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 340;
	$this->faction = "Nexus Velrax Republic";
        $this->phpclass = "VelraxCarytheRefit";
        $this->imagePath = "img/ships/Nexus/velraxVersythe.png";
        $this->shipClass = "Carythe Carrier Support Ship (2108)";
			$this->variantOf = "Versythe Explorer (2108)";
			$this->occurence = "uncommon";
        $this->limited = 10;
	    $this->isd = 2108;
        $this->canvasSize = 125;
		$this->unofficial = true;

        $this->fighters = array("normal"=>24);

        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(3, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 16, 3, 4));
        $this->addPrimarySystem(3, new Engine(3, 20, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(2, 2, 2));
        $this->addAftSystem(5, new Thruster(3, 12, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(7, new Thruster(3, 12, 0, 4, 2));
		$this->addFrontSystem(8, new JumpEngine(3, 20, 5, 35));

        $this->addLeftSystem(9, new DualIonBolter(2, 4, 4, 180, 60));
        $this->addLeftSystem(10, new DualIonBolter(2, 4, 4, 120, 360));
		$this->addLeftSystem(11, new Hangar(3, 14, 6));
        $this->addLeftSystem(12, new Thruster(3, 12, 0, 4, 3));
		$this->addLeftSystem(13, new CargoBay(2, 30)); 

        $this->addRightSystem(14, new DualIonBolter(2, 4, 4, 300, 180));
        $this->addRightSystem(15, new DualIonBolter(2, 4, 4, 0, 240));
		$this->addRightSystem(16, new Hangar(3, 14, 6));
        $this->addRightSystem(17, new Thruster(3, 12, 0, 4, 4));
		$this->addRightSystem(18, new CargoBay(2, 30)); 

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(20, new Structure(4, 36));
        $this->addLeftSystem(21, new Structure(3, 28));
        $this->addRightSystem(22, new Structure(3, 28));
    
            $this->hitChart = array(
        		0=> array(
        				7 => "Structure",
        				10 => "2:Thruster",
						12 => "1:Jump Engine",
        				14 => "Scanner",
        				16 => "Engine",
						17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				4 => "Thruster",
						8 => "Cargo Bay",
        				10 => "Dual Ion Bolter",
						12 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
						8 => "Cargo Bay",
        				10 => "Dual Ion Bolter",
						12 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
