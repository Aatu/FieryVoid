<?php declare(strict_types=1);
class CroctiReev extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unofficial price change, to get the faction to balanced Tier 2 power level
		
        $this->pointCost = 400;
        $this->faction = "Cascor Commonwealth (reevaluated)";
        $this->phpclass = "CroctiReev";
        $this->imagePath = "img/ships/CascorCrocti.png";
        $this->shipClass = "Crocti Patrol Carrier";
        $this->isd = 2210;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
        $this->fighters = array("heavy"=>12, "ultralight"=>12);
                
        $this->addPrimarySystem(0, new Reactor(4, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 17, 0, 8, 6));
        $this->addPrimarySystem(4, new Thruster(4, 18, 0, 4, 3));
        $this->addPrimarySystem(5, new Thruster(4, 18, 0, 4, 4));
        
        $this->addFrontSystem(6, new Thruster(4, 18, 0, 4, 1));
        $this->addFrontSystem(7, new DualIonBolter(2, 4, 4, 240, 60));
        $this->addFrontSystem(8, new IonCannon(3, 6, 4, 240, 60));
        $this->addFrontSystem(9, new IonCannon(3, 6, 4, 300, 120));
        $this->addFrontSystem(10, new DualIonBolter(2, 4, 4, 300, 120));
        
        $this->addAftSystem(11, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(13, new Hangar(4, 10));
        $this->addAftSystem(14, new Hangar(4, 10));
        $this->addAftSystem(15, new DualIonBolter(2, 4, 4, 120, 300));
        $this->addAftSystem(16, new DualIonBolter(2, 4, 4, 60, 240));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(17, new Structure( 4, 40));
        $this->addAftSystem(18, new Structure( 4, 40));
        $this->addPrimarySystem(20, new Structure( 4, 48));
        
        $this->hitChart = array(
            0=> array(
                8 => "Structure",
                11 => "Thruster",
                13 => "Scanner",
                16 => "Engine",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
                6 => "Thruster",
                8 => "Ion Cannon",
                10 => "Dual Ion Bolter",
                18 => "Structure",
                20 => "Primary",
            ),
            2=> array(
                6 => "Thruster",
                10 => "Hangar",
                12 => "Dual Ion Bolter",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}

?>
