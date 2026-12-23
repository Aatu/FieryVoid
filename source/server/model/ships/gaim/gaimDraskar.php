<?php declare(strict_types=1);
class gaimDraskar extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "Gaim Intelligence";
        $this->phpclass = "gaimDraskar";
        $this->imagePath = "img/ships/GaimDraskar.png";
        $this->shipClass = "Draskar Cruiser";
	    $this->fighters = array("normal"=>6);
        
		$this->notes = 'Atmospheric Capable';
		$this->isd = 2256;
		
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(7, 20, 0, 4));
        $this->addPrimarySystem(1, new CnC(8, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 12, 6, 8));
        $this->addPrimarySystem(3, new Engine(6, 14, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(6, 8));
        $this->addAftSystem(5, new Thruster(6, 15, 0, 6, 1));
        $this->addAftSystem(6, new Thruster(6, 18, 0, 10, 2));
        $this->addAftSystem(7, new TwinArray(4, 6, 2, 90, 270));

        $this->addLeftSystem(8, new PacketTorpedo(5, 6, 5, 240, 360));
        $this->addLeftSystem(9, new TwinArray(4, 6, 2, 240, 60));
        $this->addLeftSystem(10, new TwinArray(2, 6, 2, 180, 360));
        $this->addLeftSystem(11, new Thruster(6, 15, 0, 6, 3));
		$this->addLeftSystem(12, new Bulkhead(0, 4));

        $this->addRightSystem(13, new PacketTorpedo(5, 6, 5, 0, 120));
        $this->addRightSystem(14, new TwinArray(4, 6, 2, 300, 120));
        $this->addRightSystem(15, new TwinArray(2, 6, 2, 0, 180));
        $this->addRightSystem(16, new Thruster(6, 15, 0, 6, 4));
		$this->addRightSystem(17, new Bulkhead(0, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(19, new Structure(7, 40));
        $this->addLeftSystem(20, new Structure(6, 48));
        $this->addRightSystem(21, new Structure(6, 48));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "2:Thruster",
					12 => "2:Twin Array",
					14 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			3=> array(
					4 => "Thruster",
					8 => "Twin Array",
					10 => "Packet Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					8 => "Twin Array",
					10 => "Packet Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
		);
		
    }
}
