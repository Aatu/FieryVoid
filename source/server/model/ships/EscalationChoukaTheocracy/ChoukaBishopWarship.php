<?php declare(strict_types=1);
class ChoukaBishopWarship extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 425;
        $this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaBishopWarship";
        $this->imagePath = "img/ships/EscalationWars/ChoukaBishop.png";
			$this->canvasSize = 110; //img has 200px per side
        $this->shipClass = "Bishop Warship";
			$this->unofficial = true;
        $this->isd = 1964;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
        
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 6, 6));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2, 2));
        $this->addPrimarySystem(5, new Quarters(5, 9));
        $this->addPrimarySystem(6, new Thruster(3, 11, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(3, 11, 0, 4, 4));
      
        $this->addFrontSystem(8, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(2, 8, 0, 3, 1));
		$this->addFrontSystem(10, new EWTwinLaserCannon(3, 8, 5, 300, 60));
		$this->addFrontSystem(11, new MediumPlasma(2, 5, 3, 240, 360));
		$this->addFrontSystem(12, new MediumPlasma(2, 5, 3, 0, 120));
		$this->addFrontSystem(13, new LightPlasma(2, 4, 2, 270, 90));
		$this->addFrontSystem(14, new LightPlasma(2, 4, 2, 270, 90));
                
        $this->addAftSystem(15, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(17, new MediumPlasma(2, 5, 3, 180, 240));
        $this->addAftSystem(18, new MediumPlasma(2, 5, 3, 120, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 4, 48));
        $this->addAftSystem(20, new Structure( 3, 42));
        $this->addPrimarySystem(22, new Structure( 4, 40));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "Thruster",
					12 => "Scanner",
                    14 => "Engine",
					16 => "Hangar",
                    18 => "Reactor",
					19 => "Quarters",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					6 => "Twin Laser Cannon",
                    8 => "Medium Plasma Cannon",
					11 => "Light Plasma Cannon",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    8 => "Thruster",
                    10 => "Medium Plasma Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
