<?php declare(strict_types=1);
class CivilianHastal extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 185;
        $this->faction = "Escalation Wars Support Units";
        $this->phpclass = "CivilianHastal";
        $this->imagePath = "img/ships/EscalationWars/CivilianHastal.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Circasian Hastal Jump Transport";
			$this->unofficial = true;
        $this->isd = 1960;

		$this->limited = 10;
 		$this->notes = 'Circasian Empire';
       
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 6;
        $this->iniativebonus = -10;

		$cA = new CargoBay(2, 30);
		$cB = new CargoBay(2, 30);

		$cA->displayName = "Cargo Bay A";
		$cB->displayName = "Cargo Bay B";
         
        $this->addPrimarySystem(0, new Reactor(3, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 12, 3, 4));
        $this->addPrimarySystem(3, new Engine(3, 13, 0, 10, 4));
        $this->addPrimarySystem(4, new Hangar(3, 6, 2));
        $this->addPrimarySystem(5, new Thruster(2, 13, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(2, 13, 0, 4, 4));
      
        $this->addFrontSystem(7, new Thruster(2, 10, 0, 3, 1));
		$this->addFrontSystem(8, new LightRailGun(2, 6, 3, 180, 360));
		$this->addFrontSystem(9, new NexusUltralightRailgun(1, 3, 2, 240, 120));
		$this->addFrontSystem(10, new LightRailGun(2, 6, 3, 0, 180));
        $this->addFrontSystem(11, $cA);
        $this->addFrontSystem(12, $cB);
                
        $this->addAftSystem(13, new Thruster(2, 12, 0, 5, 2));
		$this->addAftSystem(14, new NexusUltralightRailgun(1, 3, 2, 120, 360));
        $this->addAftSystem(15, new JumpEngine(2, 10, 4, 40));
        $this->addAftSystem(16, new NexusUltralightRailgun(1, 3, 2, 0, 240));
        $this->addAftSystem(17, new Thruster(2, 12, 0, 5, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 3, 32));
        $this->addAftSystem(19, new Structure( 3, 36));
        $this->addPrimarySystem(21, new Structure( 3, 36));
		
        $this->hitChart = array(
            0=> array(
                    6 => "Structure",
                    9 => "Thruster",
                    12 => "Scanner",
                    14 => "Hangar",
                    16 => "Engine",
                    18 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    6 => "Light Railgun",
					7 => "Ultralight Railgun",
					9 => "Cargo Bay A",
					11 => "Cargo Bay B",
					17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Ultralight Railgun",
					11 => "Jump Engine",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
