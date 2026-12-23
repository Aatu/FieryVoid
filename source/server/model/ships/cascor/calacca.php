<?php declare(strict_types=1);

class Calacca extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 150;
        $this->faction = "Civilians";
        $this->phpclass = "Calacca";
        $this->imagePath = "img/ships/CascorCalacca.png";
		$this->canvasSize = 200;
        $this->shipClass = "Cascor Calacca Freighter";
        $this->isd = 2225;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("cargo shuttles"=>3);         
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 99;
        $this->pivotcost = 99;
        $this->iniativebonus = -20;
        
        $this->addPrimarySystem(0, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 2, 3));
        $this->addPrimarySystem(3, new Engine(3, 14, 0, 6, 9));
        $this->addPrimarySystem(4, new Thruster(2, 10, 0, 2, 3));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 2, 4));
        
        $this->addFrontSystem(6, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(8, new DualIonBolter(2, 4, 4, 240, 360));
        $this->addFrontSystem(9, new Hangar(3, 3, 3));
        $this->addFrontSystem(10, new DualIonBolter(2, 4, 4, 0, 120));
        $this->addFrontSystem(11, new CargoBay(3, 20));
        $this->addFrontSystem(12, new CargoBay(3, 20));
        $this->addFrontSystem(13, new CargoBay(3, 20));
        $this->addFrontSystem(14, new CargoBay(3, 20));
        
        $this->addAftSystem(15, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(17, new DualIonBolter(2, 4, 4, 90, 270));
        $this->addAftSystem(18, new CargoBay(3, 20));
        $this->addAftSystem(19, new CargoBay(3, 20));
        $this->addAftSystem(20, new CargoBay(3, 20));
        $this->addAftSystem(21, new CargoBay(3, 20));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 3, 40));
        $this->addAftSystem(23, new Structure( 3, 40));
        $this->addPrimarySystem(25, new Structure( 3, 40));
        
        $this->hitChart = array(
            0=> array(
                6 => "Structure",
                12 => "Thruster",
                14 => "Scanner",
                16 => "Engine",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
                4 => "Thruster",
                6 => "Dual Ion Bolter",
                8 => "Hangar",
                12 => "Cargo Bay",
                18 => "Structure",
                20 => "Primary",
            ),
            2=> array(
                4 => "Thruster",
                6 => "Dual Ion Bolter",
                11 => "Cargo Bay",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}

?>
