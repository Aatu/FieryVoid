<?php declare(strict_types=1);
class ChoukaReverendEscort extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 350;
        $this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaReverendEscort";
        $this->imagePath = "img/ships/EscalationWars/ChoukaPriest.png";
			$this->canvasSize = 110; //img has 200px per side
        $this->shipClass = "Reverend Escort Destroyer";
			$this->variantOf = "Priest Plasma Destroyer";
			$this->occurence = "uncommon";
			$this->unofficial = true;
        $this->isd = 1923;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
        
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 5, 5));
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(2, 2, 2, 3));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(2, 10, 0, 4, 4));
      
        $this->addFrontSystem(7, new Thruster(2, 6, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(2, 6, 0, 3, 1));
		$this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(11, new EWPointPlasmaGun(1, 3, 2, 240, 60));
		$this->addFrontSystem(12, new EWPointPlasmaGun(1, 3, 2, 300, 120));
		$this->addFrontSystem(13, new EWPointPlasmaGun(2, 3, 2, 240, 120));
                
        $this->addAftSystem(14, new Thruster(2, 18, 0, 8, 2));
        $this->addAftSystem(15, new EWPointPlasmaGun(1, 3, 2, 120, 300));
        $this->addAftSystem(16, new EWPointPlasmaGun(1, 3, 2, 90, 270));
        $this->addAftSystem(17, new EWPointPlasmaGun(1, 3, 2, 90, 270));
        $this->addAftSystem(18, new EWPointPlasmaGun(1, 3, 2, 60, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 3, 38));
        $this->addAftSystem(20, new Structure( 3, 48));
        $this->addPrimarySystem(22, new Structure( 3, 48));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    11 => "Thruster",
					13 => "Scanner",
                    15 => "Engine",
					17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					7 => "Medium Plasma Cannon",
					11 => "Point Plasma Gun",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					10 => "Point Plasma Gun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
