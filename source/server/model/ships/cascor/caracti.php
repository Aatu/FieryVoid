<?php declare(strict_types=1);

class Caracti extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 340;
        $this->faction = "Civilians";
        $this->phpclass = "Caracti";
        $this->imagePath = "img/ships/CascorCalacca.png";
		$this->canvasSize = 200;
        $this->shipClass = "Cascor Caracti Q-Ship";
        $this->isd = 2229;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 99;
        $this->pivotcost = 99;
        $this->iniativebonus = 5;
        $this->fighters = array("ultralight"=>18);
        
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 14, 0, 6, 8));
        $this->addPrimarySystem(4, new Thruster(2, 10, 0, 2, 3));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 2, 4));
        
        $this->addFrontSystem(6, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(8, new DualIonBolter(2, 4, 4, 240, 360));
        $this->addFrontSystem(9, new IonCannon(3, 6, 4, 300, 60));
        $this->addFrontSystem(10, new Hangar(3, 6));
        $this->addFrontSystem(11, new IonCannon(3, 6, 4, 300, 60));
        $this->addFrontSystem(12, new DualIonBolter(2, 4, 4, 0, 120));
        
        $this->addAftSystem(13, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(15, new DualIonBolter(2, 4, 4, 180, 300));
        $this->addAftSystem(16, new IonCannon(3, 6, 4, 120, 240));
        $this->addAftSystem(17, new Hangar(3, 6, 6, 0, 'ultralight', array(), true));
        $this->addAftSystem(18, new DualIonBolter(2, 4, 4, 60, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 3, 40));
        $this->addAftSystem(20, new Structure( 3, 40));
        $this->addPrimarySystem(22, new Structure( 3, 40));
        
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
                10 => "Ion Cannon",
                18 => "Structure",
                20 => "Primary",
            ),
            2=> array(
                4 => "Thruster",
                6 => "Dual Ion Bolter",
                8 => "Ion Cannon",
                10 => "Hangar",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}

?>
