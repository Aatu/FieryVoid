<?php declare(strict_types=1);
class KastanIronshearRefit extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 275;
        $this->faction = "Escalation Wars Kastan Monarchy";
        $this->phpclass = "KastanIronshearRefit";
        $this->imagePath = "img/ships/EscalationWars/KastanIronshear.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Ironshear Supply Ship (1890 refit)";
			$this->variantOf = "Ironshear Supply Ship";
			$this->occurence = "common";
		$this->unofficial = true;

        $this->isd = 1890;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;
         
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 2, 5));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(3, 2, 2));
        $this->addPrimarySystem(5, new Thruster(3, 13, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 3, 4));
      
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(9, new EWLaserBolt(2, 4, 2, 240, 60));
		$this->addFrontSystem(10, new EWRoyalLaser(3, 6, 4, 300, 60));
		$this->addFrontSystem(11, new EWLaserBolt(2, 4, 2, 300, 120));
		$this->addFrontSystem(12, new CargoBay(2, 24));
		$this->addFrontSystem(13, new CargoBay(2, 24));
                
        $this->addAftSystem(14, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(3, 15, 0, 5, 2));
        $this->addAftSystem(17, new EWLaserBolt(2, 4, 2, 90, 270));
        $this->addAftSystem(18, new EWLaserBolt(2, 4, 2, 90, 270));
		$this->addAftSystem(19, new CargoBay(2, 30));
		$this->addAftSystem(20, new CargoBay(2, 30));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 3, 40));
        $this->addAftSystem(22, new Structure( 3, 40));
        $this->addPrimarySystem(24, new Structure( 4, 40));
		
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
                    5 => "Royal Laser",
					7 => "Laser Bolt",
					9 => "Cargo Bay",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					7 => "Laser Bolt",
					11 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
