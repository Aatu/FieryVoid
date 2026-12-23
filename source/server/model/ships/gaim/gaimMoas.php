<?php declare(strict_types=1);
class GaimMoas extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 625;
	$this->faction = "Gaim Intelligence";
        $this->phpclass = "GaimMoas";
        $this->imagePath = "img/ships/GaimMoas.png";
        $this->shipClass = "Moas Gunship";
        $this->shipSizeClass = 3;
	    $this->isd = 2254;
		
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 4;

        
        $this->addPrimarySystem(0, new Reactor(4, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 18, 8, 8));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 8, 2));
		$this->addPrimarySystem(4, new Hangar(4, 4, 2));
        
        $this->addFrontSystem(5, new ParticleConcentrator(4, 0, 0, 300, 60));
        $this->addFrontSystem(6, new HeavyPulse(4, 6, 4, 300, 60));
        $this->addFrontSystem(7, new HeavyPulse(4, 6, 4, 300, 60));
        $this->addFrontSystem(8, new Bulkhead(0, 2));
        $this->addFrontSystem(9, new Bulkhead(0, 2));
        $this->addFrontSystem(10, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(4, 10, 0, 3, 1));   
			
		
        $this->addAftSystem(12, new Bulkhead(0, 2));
        $this->addAftSystem(13, new Bulkhead(0, 2));
        $this->addAftSystem(14, new ScatterGun(2, 0, 0, 120, 0));
        $this->addAftSystem(15, new ScatterGun(2, 0, 0, 0, 240));
        $this->addAftSystem(16, new Thruster(4, 13, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(4, 13, 0, 4, 2));
		
        $this->addLeftSystem(18, new PacketTorpedo(4, 0, 0, 240, 360));
        $this->addLeftSystem(19, new ScatterGun(2, 0, 0, 180, 60));
        $this->addLeftSystem(20, new Bulkhead(0, 4));
        $this->addLeftSystem(21, new Thruster(4, 13, 0, 3, 3));
        
        $this->addRightSystem(22, new PacketTorpedo(4, 0, 0, 0, 120));
        $this->addRightSystem(23, new ScatterGun(2, 0, 0, 300, 180));
        $this->addRightSystem(24, new Bulkhead(0, 4));
        $this->addRightSystem(25, new Thruster(4, 13, 0, 3, 4));
              			          
		
		//structures
        $this->addFrontSystem(26, new Structure(4, 36));
        $this->addAftSystem(27, new Structure(4, 36));
        $this->addLeftSystem(28, new Structure(4, 52));
        $this->addRightSystem(29, new Structure(4, 52));
        $this->addPrimarySystem(31, new Structure(4, 36));
		
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				12 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				3 => "Thruster",
				5 => "Particle Concentrator",
				8 => "Heavy Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				9 => "Scattergun",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				6 => "Packet Torpedo",
				8 => "Scattergun",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				6 => "Packet Torpedo",
				8 => "Scattergun",
				18 => "Structure",
				20 => "Primary",
			),
		);        
    }	
}



?>
