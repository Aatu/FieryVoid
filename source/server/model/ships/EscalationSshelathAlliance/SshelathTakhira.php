<?php declare(strict_types=1);
class SshelathTakhira extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 375;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathTakhira";
        $this->imagePath = "img/ships/EscalationWars/SshelathTasholn.png";
        $this->shipClass = "Takhira Destroyer";
			$this->variantOf = "Tasholn Destroyer";
			$this->occurence = "rare";		
	    $this->isd = 1971;
			$this->unofficial = true;
        $this->canvasSize = 110;
		
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 13, 0, -4));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
		$this->addFrontSystem(3, new LaserCutter(3, 6, 4, 300, 60));
        $this->addPrimarySystem(4, new Engine(4, 14, 0, 8, 3));
		$this->addPrimarySystem(5, new Hangar(3, 1, 1));
        $this->addAftSystem(6, new Thruster(2, 8, 0, 3, 1));
        $this->addAftSystem(7, new Thruster(2, 8, 0, 3, 1));
        $this->addAftSystem(8, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(9, new Thruster(2, 12, 0, 4, 2));

        $this->addLeftSystem(10, new LaserCutter(2, 6, 4, 240, 360));
		$this->addLeftSystem(11, new EWGatlingLaser(2, 7, 4, 180, 60));
        $this->addLeftSystem(12, new Thruster(3, 11, 0, 4, 3));

        $this->addRightSystem(13, new LaserCutter(2, 6, 4, 0, 120));
		$this->addRightSystem(14, new EWGatlingLaser(2, 7, 4, 300, 180));
        $this->addRightSystem(15, new Thruster(3, 11, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(17, new Structure(4, 48));
        $this->addLeftSystem(18, new Structure(3, 40));
        $this->addRightSystem(19, new Structure(3, 40));
        
        $this->hitChart = array(
        		0=> array(
        				7 => "Structure",
						9 => "1:Laser Cutter",
        				12 => "2:Thruster",
        				14 => "Scanner",
        				16 => "Engine",
						17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				4 => "Thruster",
        				6 => "Laser Cutter",
        				9 => "Gatling Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				6 => "Laser Cutter",
        				9 => "Gatling Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
