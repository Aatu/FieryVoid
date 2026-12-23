<?php declare(strict_types=1);
class ChoukaAcolyteRefit extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 375;
        $this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaAcolyteRefit";
        $this->imagePath = "img/ships/EscalationWars/ChoukaAcolyte.png";
			$this->canvasSize = 110; //img has 200px per side
        $this->shipClass = "Acolyte Patrol Frigate (1960)";
			$this->variantOf = "Acolyte Patrol Frigate";
			$this->occurence = "common";
			$this->unofficial = true;
        $this->isd = 1960;
		
        $this->fighters = array("normal"=>6);
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
        
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 5, 5));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 10, 4));
        $this->addPrimarySystem(4, new CargoBay(2, 12));
        $this->addPrimarySystem(5, new CargoBay(2, 12));
        $this->addPrimarySystem(6, new Thruster(2, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(2, 13, 0, 4, 4));
      
        $this->addFrontSystem(8, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(2, 8, 0, 3, 1));
		$this->addFrontSystem(10, new EWTwinLaserCannon(3, 8, 5, 270, 90));
		$this->addFrontSystem(11, new EWTwinLaserCannon(3, 8, 5, 270, 90));
		$this->addFrontSystem(12, new LightPlasma(2, 4, 2, 300, 60));
		$this->addFrontSystem(13, new EWPointPlasmaGun(2, 3, 2, 180, 360));
		$this->addFrontSystem(14, new EWPointPlasmaGun(2, 3, 2, 0, 180));
                
        $this->addAftSystem(15, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(16, new Thruster(2, 10, 0, 5, 2));
		$this->addAftSystem(17, new Hangar(3, 8, 6, 3));
        $this->addAftSystem(18, new LightPlasma(2, 4, 2, 120, 240));
        $this->addAftSystem(19, new LightPlasma(2, 4, 2, 120, 240));
		$this->addAftSystem(20, new EWHeavyPointPlasmaGun(2, 7, 3, 0, 360));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 3, 30));
        $this->addAftSystem(22, new Structure( 3, 36));
        $this->addPrimarySystem(24, new Structure( 4, 30));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    11 => "Thruster",
					13 => "Cargo Bay",
					15 => "Scanner",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					7 => "Twin Laser Cannon",
                    8 => "Light Plasma Cannon",
					10 => "Point Plasma Gun",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    5 => "Thruster",
					7 => "Heavy Point Plasma Gun",
                    10 => "Light Plasma Cannon",
					12 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
