<?php declare(strict_types=1);
class Darius extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 540;
        $this->faction = "House Valheru";
        $this->phpclass = "Darius";
        $this->imagePath = "img/ships/Darius3.png";
        $this->shipClass = "Darius Fast Attack Frigate";
//			$this->variantOf = "Darkner Fast Attack Frigate";
//			$this->occurence = "rare";
		$this->unofficial = true;

	    $this->notes = 'Common variant if part of a House Valheru only force.';
        
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;
         
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 4));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 14, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(4, 1, 1));
        $this->addPrimarySystem(5, new Thruster(4, 10, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 10, 0, 5, 4));
        
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new AssaultLaser(4, 6, 4, 240, 360));
        $this->addFrontSystem(10, new AssaultLaser(4, 6, 4, 0, 120));
        $this->addFrontSystem(11, new TwinArray(3, 6, 2, 180, 360));
        $this->addFrontSystem(12, new TwinArray(3, 6, 2, 0, 180));
        
        $this->addAftSystem(13, new Thruster(4, 14, 0, 6, 2));
        $this->addAftSystem(14, new Thruster(4, 14, 0, 6, 2));
        $this->addAftSystem(15, new JumpEngine(4, 15, 4, 20));
        $this->addAftSystem(16, new TwinArray(3, 6, 2, 180, 360));
        $this->addAftSystem(17, new TwinArray(3, 6, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 4, 42));
        $this->addAftSystem(19, new Structure( 4, 40));
        $this->addPrimarySystem(21, new Structure( 5, 32));
    
        $this->hitChart = array(
                0=> array(
                    7 => "Structure",
                    10 => "Thruster",
                    13 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    4 => "Thruster",
                    7 => "Assault Laser",
                    9 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    6 => "Thruster",
					9 => "Twin Array",
                    11 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
			),
		);     
        
    }

}



?>
