<?php declare(strict_types=1);
class DalithornEarlyScoutRefit extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 390;
        $this->faction = "Nexus Dalithorn Commonwealth (early)";
        $this->phpclass = "DalithornEarlyScoutRefit";
        $this->imagePath = "img/ships/Nexus/Dalithorn_Scout2.png";
		$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Cwendim Early Scout (2048)";
			$this->variantOf = "Cwendim Early Scout";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->limited = 10;
        $this->isd = 2048;

        $this->fighters = array("superheavy"=>1);
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
        
        $this->addPrimarySystem(0, new Reactor(3, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 14, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(3, 14, 5, 5));
        $this->addPrimarySystem(3, new Engine(3, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
		$this->addPrimarySystem(5, new Magazine(3, 12));
		$this->addPrimarySystem(6, new Catapult(1, 6));
        $this->addPrimarySystem(7, new Thruster(2, 10, 0, 4, 3));
        $this->addPrimarySystem(8, new Thruster(2, 10, 0, 4, 4));
      
        $this->addFrontSystem(9, new Thruster(2, 10, 0, 2, 1));
        $this->addFrontSystem(10, new Thruster(2, 10, 0, 2, 1));
        $this->addFrontSystem(11, new ELINTScanner(3, 10, 5, 3));
        $this->addFrontSystem(12, new NexusLightGasGun(2, 5, 1, 240, 360));
        $this->addFrontSystem(13, new NexusLightGasGun(2, 5, 1, 0, 120));
        $this->addFrontSystem(14, new NexusShatterGun(1, 2, 1, 180, 60));
        $this->addFrontSystem(15, new NexusShatterGun(1, 2, 1, 300, 180));
                
        $this->addAftSystem(16, new Thruster(1, 4, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(2, 13, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(1, 4, 0, 2, 2));
        $this->addAftSystem(19, new NexusLightGasGun(2, 5, 1, 300, 60));
        $this->addAftSystem(20, new NexusLightGasGun(2, 5, 1, 300, 60));
        $this->addAftSystem(21, new NexusShatterGun(1, 2, 1, 120, 360));
        $this->addAftSystem(22, new NexusShatterGun(1, 2, 1, 0, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 3, 40));
        $this->addAftSystem(24, new Structure( 3, 32));
        $this->addPrimarySystem(26, new Structure( 4, 40));
		
        $this->hitChart = array(
            0=> array(
                    6 => "Structure",
					7 => "Catapult",
					8 => "Magazine",
                    12 => "Thruster",
                    14 => "ELINT Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    7 => "ELINT Scanner",
                    9 => "Light Gas Gun",
					11 => "Shatter Gun",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Shatter Gun",
                    10 => "Light Gas Gun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
