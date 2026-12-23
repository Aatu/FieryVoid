<?php declare(strict_types=1);
class gaimShlexa extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 500;
        $this->faction = "Gaim Intelligence"; 
        $this->phpclass = "gaimShlexa";
        $this->imagePath = "img/ships/GaimShlexa.png";
        $this->shipClass = "Shlexa Ballistic Destroyer";
        $this->isd = 2266;
		$this->unofficial = true;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 1));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 6, 7));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(4, 2, 2));
        $this->addPrimarySystem(5, new Thruster(4, 15, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 15, 0, 4, 4));
        
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(9, new PacketTorpedo(5, 6, 5, 240, 120));
        $this->addFrontSystem(10, new PacketTorpedo(5, 6, 5, 330, 30));
        $this->addFrontSystem(11, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(12, new TwinArray(3, 6, 2, 300, 180));
        $this->addFrontSystem(13, new Bulkhead(0, 3));
		
        $this->addAftSystem(14, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(17, new PacketTorpedo(5, 6, 5, 240, 360));
        $this->addAftSystem(18, new PacketTorpedo(5, 6, 5, 0, 120));
        $this->addAftSystem(19, new TwinArray(3, 6, 2, 60, 300));
        $this->addAftSystem(20, new Scattergun(4, 8, 3, 180, 360));        
        $this->addAftSystem(21, new Scattergun(4, 8, 3, 0, 180));        
        $this->addAftSystem(22, new Bulkhead(0, 3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 6, 60));
        $this->addAftSystem(24, new Structure( 5, 40));
        $this->addPrimarySystem(26, new Structure( 5, 25));
        
            $this->hitChart = array(
                0=> array(
                    6 => "Structure",
                    9 => "Thruster",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    3 => "Thruster",
                    6 => "Packet Torpedo",
					9 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    4 => "Thruster",
                    7 => "Scattergun",
                    10 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
			),
		);   
        
        
    }

}



?>
