<?php declare(strict_types=1);
class CircasianRolassa extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 300;
        $this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianRolassa";
        $this->imagePath = "img/ships/EscalationWars/CircasianCairn.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Rolassa Tender";
			$this->variantOf = "Cairn Carrier";
			$this->occurence = "uncommon";
			$this->unofficial = true;
        $this->isd = 1935;
		$this->fighters = array("light"=>6, "LCVs"=>2);
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 6*5;
        
         
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 2, 4));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 8, 2));
        $this->addPrimarySystem(4, new Thruster(2, 10, 0, 3, 3));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 3, 4));
      
        $this->addFrontSystem(6, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(8, new Hangar(3, 8, 6));
		$this->addFrontSystem(9, new EWRocketLauncher(1, 4, 1, 240, 360));
		$this->addFrontSystem(10, new EWRocketLauncher(1, 4, 1, 240, 360));
		$this->addFrontSystem(11, new EWRocketLauncher(1, 4, 1, 0, 120));
		$this->addFrontSystem(12, new EWRocketLauncher(1, 4, 1, 0, 120));
		$this->addFrontSystem(13, new DockingCollar(3, 8));
		$this->addFrontSystem(14, new DockingCollar(3, 8));
//        $LCVRail = new Catapult(3, 8);
//        $LCVRail->displayName = "LCV Rail";
//        $this->addFrontSystem($LCVRail);
//        $LCVRail = new Catapult(3, 8);
//        $LCVRail->displayName = "LCV Rail";
//		$this->addFrontSystem($LCVRail);		
		                
        $this->addAftSystem(15, new Thruster(2, 15, 0, 8, 2));
        $this->addAftSystem(16, new LightLaser(1, 4, 3, 180, 360));
        $this->addAftSystem(17, new LightLaser(1, 4, 3, 180, 360));
        $this->addAftSystem(18, new LightLaser(1, 4, 3, 0, 180));
        $this->addAftSystem(19, new LightLaser(1, 4, 3, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 3, 36));
        $this->addAftSystem(21, new Structure( 3, 36));
        $this->addPrimarySystem(23, new Structure( 3, 36));
		
        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
                    13 => "Thruster",
                    15 => "Scanner",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    7 => "Rocket Launcher",
					9 => "Hangar",
					11 => "LCV Rail",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    9 => "Light Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
