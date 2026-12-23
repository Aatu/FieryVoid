<?php declare(strict_types=1);
class gaimTixTyk extends HeavyCombatVesselLeftRight{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
	    $this->faction = "Gaim Intelligence";
        $this->phpclass = "gaimTixTyk";
        $this->imagePath = "img/ships/Tixtyk2.png";
        $this->shipClass = "Tixtyk Line Destroyer";
		$this->fighters = array("light"=>6);        
        
		$this->isd = 2266;
		
        $this->forwardDefense = 15;
        $this->sideDefense = 12;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 6 * 5;
		$this->unofficial = true;

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 3));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 6, 7));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(4, 1, 1));
        $this->addPrimarySystem(5, new Hangar(4, 8, 6));
        $this->addPrimarySystem(6, new Scattergun(4, 8, 3, 0, 360));        
		
        //$this->addFrontSystem(new PacketTorpedo(4, 0, 0, 300, 60));		
        $this->addFrontSystem(7, new Thruster(5, 9, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(5, 9, 0, 3, 1));   

        $this->addAftSystem(9, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(10, new Thruster(4, 12, 0, 4, 2));        
        $this->addAftSystem(11, new TwinArray(4, 6, 2, 0, 360));
//		$this->addAftSystem(new JumpEngine(3, 10, 3, 20));        

        $this->addLeftSystem(12, new PacketTorpedo(5, 6, 5, 240, 90));         
        $this->addLeftSystem(13, new BattleLaser(5, 6, 6, 210, 330, 60, 120));       		
        //$this->addLeftSystem(new GaimPhotonBomb(4, 0, 0, 180, 360));  
        $this->addLeftSystem(14, new TwinArray(4, 6, 2, 180, 60));
        $this->addLeftSystem(15, new Thruster(5, 15, 0, 5, 3));
		$this->addLeftSystem(16, new Bulkhead(0, 4));

//        $this->addRightSystem(new PacketTorpedo(4, 6, 5, 300, 60));
        $this->addRightSystem(17, new AssaultLaser(4, 6, 4, 300, 120));
        $this->addRightSystem(18, new AssaultLaser(4, 6, 4, 60, 240));		
//        $this->addRightSystem(new PacketTorpedo(4, 0, 0, 330, 120));
        //$this->addRightSystem(new GaimPhotonBomb(4, 0, 0, 0, 180)); 
        $this->addRightSystem(19, new TwinArray(4, 6, 2, 300, 180));
        $this->addRightSystem(20, new Thruster(5, 15, 0, 5, 4));
		$this->addRightSystem(21, new Bulkhead(0, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(23, new Structure(6, 30));
        $this->addLeftSystem(24, new Structure(5, 48));
        $this->addRightSystem(25, new Structure(5, 48));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
                    7 => "Scattergun", 
					8 => "2:Twin Array",
					10 => "1:Thruster",
					11 => "2:Thruster",
					12 => "Hangar",                    
					15 => "Scanner",
					18 => "Engine",
					19 => "Reactor",
					20 => "C&C",
			),
			3=> array(
					4 => "Thruster",
					6 => "Battle Laser",
					8 => "Packet Torpedo",
					10 => "Twin Array",				
					19 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Assault Laser",
					8 => "3:Packet Torpedo",
					10 => "Twin Array",				
					19 => "Structure",
					20 => "Primary",
			),
		);
		
    }
}
