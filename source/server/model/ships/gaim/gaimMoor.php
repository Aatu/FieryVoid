<?php declare(strict_types=1);
class gaimMoor extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 570;
        $this->faction = "Gaim Intelligence";
        $this->phpclass = "gaimMoor";
        $this->imagePath = "img/ships/GaimSuom.png";
        $this->shipClass = "Moor Torpedo Destroyer";
			$this->variantOf = "Suom Light Carrier";
			$this->occurence = "uncommon";
        $this->isd = 2256;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
        
         
        $this->addPrimarySystem(0, new Reactor(6, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(5, 1, 1));
        $this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
        
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(9, new SubReactorUniversal(4, 8));
        $this->addFrontSystem(10, new Bulkhead(0, 3));
        $this->addFrontSystem(11, new PacketTorpedo(3, 6, 5, 240, 0));
        $this->addFrontSystem(12, new PacketTorpedo(3, 6, 5, 240, 0));
        $this->addFrontSystem(13, new PacketTorpedo(3, 6, 5, 300, 60));
        $this->addFrontSystem(14, new PacketTorpedo(3, 6, 5, 0, 120));
        $this->addFrontSystem(15, new PacketTorpedo(3, 6, 5, 0, 120));
        
		
        $this->addAftSystem(16, new Thruster(4, 14, 0, 5, 2));
        $this->addAftSystem(17, new Thruster(4, 14, 0, 5, 2));
        $this->addAftSystem(18, new Bulkhead(0, 3));
        $this->addAftSystem(19, new Bulkhead(0, 3));
        $this->addAftSystem(20, new JumpEngine(3, 10, 3, 20));
        $this->addAftSystem(21, new ScatterGun(3, 0, 0, 120, 0));
        $this->addAftSystem(22, new ScatterGun(3, 0, 0, 0, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 60));
        $this->addAftSystem(24, new Structure( 4, 60));
        $this->addPrimarySystem(26, new Structure( 6, 46 ));
        
            $this->hitChart = array(
                0=> array(
                    6 => "Structure",
                    10 => "Thruster",
                    13 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
                ),
                1=> array(
                    3 => "Thruster",
                    7 => "Packet Torpedo",
                    9 => "Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
                ),
                2=> array(
                    5 => "Thruster",
                    7 => "Scattergun",
                    9 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
			),
		);   
        
        
    }

}



?>
