<?php declare(strict_types=1);
class CoqariReev extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unofficial price change, to get the faction to balanced Tier 2 power level
		
		$this->pointCost = 650;
		$this->faction = "Cascor Commonwealth (reevaluated)";
        $this->phpclass = "CoqariReev";
        $this->imagePath = "img/ships/CascorCoqari.png";
        $this->shipClass = "Coqari Scout";
        $this->shipSizeClass = 3;
	    $this->limited = 33;
        $this->isd = 2226;
	    
        $this->fighters = array("medium"=>12);
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 6;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(4, 24, 6, 10));
        $this->addPrimarySystem(3, new Engine(4, 20, 0, 12, 8));
		$this->addPrimarySystem(4, new Hangar(4, 14));
		$this->addPrimarySystem(5, new JumpEngine(4, 16, 4, 24));
        
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new IonFieldGenerator(3, 8, 4, 300, 60));
        $this->addFrontSystem(9, new DualIonBolter(2, 4, 4, 270, 90));
        $this->addFrontSystem(10, new IonFieldGenerator(3, 8, 4, 300, 60));
        
        $this->addAftSystem(11, new Thruster(4, 12, 0, 4, 2));
	$this->addAftSystem(12, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(14, new DualIonBolter(2, 4, 4, 120, 300));
        $this->addAftSystem(15, new DualIonBolter(2, 4, 4, 60, 240));
                
		$this->addLeftSystem(16, new Thruster(4, 15, 0, 6, 3));
		$this->addLeftSystem(17, new DualIonBolter(2, 4, 4, 240, 60));
		$this->addLeftSystem(18, new IonFieldGenerator(3, 8, 4, 300, 60));
		
		$this->addRightSystem(19, new Thruster(4, 15, 0, 6, 4));
		$this->addRightSystem(20, new DualIonBolter(2, 4, 4, 300, 120));
		$this->addRightSystem(21, new IonFieldGenerator(3, 8, 4, 300, 60));
		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 50));
        $this->addAftSystem(23, new Structure( 4, 50));
        $this->addLeftSystem(24, new Structure( 4, 60));
        $this->addRightSystem(25, new Structure( 4, 60));
        $this->addPrimarySystem(27, new Structure( 4, 60));

        $this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        11 => "Jump Engine",
                        13 => "ELINT Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
                        7 => "Ion Field Generator",
                        8 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        5 => "Thruster",
                        7 => "Ion Field Generator",
                        8 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
                        7 => "Ion Field Generator",
                        8 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}
?>
