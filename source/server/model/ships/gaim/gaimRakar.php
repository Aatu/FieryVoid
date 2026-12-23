<?php declare(strict_types=1);
class gaimRakar extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 750;
        $this->faction = "Gaim Intelligence";
        $this->phpclass = "gaimRakar";
        $this->imagePath = "img/ships/GaimRakar.png";
		$this->canvasSize = 200;
        $this->shipClass = "Rakar Strike Cruiser";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>18);
	    $this->isd = 2253;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(5, 20));
        $this->addPrimarySystem(5, new JumpEngine(5, 15, 4, 24));
  
        $this->addFrontSystem(6, new Thruster(4, 15, 0, 4, 1));
		$this->addFrontSystem(7, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(8, new HeavyPulse(4, 6, 4, 300, 60));
        $this->addFrontSystem(9, new TwinArray(2, 6, 2, 240, 60));
        $this->addFrontSystem(10, new PacketTorpedo(4, 6, 5, 300, 60));
		$this->addFrontSystem(11, new PacketTorpedo(4, 6, 5, 300, 60));
        $this->addFrontSystem(12, new TwinArray(2, 6, 2, 300, 120));
        $this->addFrontSystem(13, new HeavyPulse(4, 6, 4, 300, 60));
		$this->addFrontSystem(14, new Bulkhead(0, 3));
		$this->addFrontSystem(15, new Bulkhead(0, 3));
	    
        $this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 120, 300));
        $this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 60, 240));
        $this->addAftSystem(18, new Thruster(3, 8, 0, 2, 2));
        $this->addAftSystem(19, new Thruster(4, 16, 0, 4, 2));
        $this->addAftSystem(20, new Thruster(4, 16, 0, 4, 2));
        $this->addAftSystem(21, new Thruster(3, 8, 0, 2, 2));
		$this->addAftSystem(22, new Bulkhead(0, 3));
                
        $this->addLeftSystem(23, new Thruster(4, 15, 0, 5, 3));
        $this->addLeftSystem(24, new ScatterGun(3, 8, 3, 180, 360));
        $this->addLeftSystem(25, new TwinArray(2, 6, 2, 180, 360));
		$this->addLeftSystem(26, new Bulkhead(0, 3));
  
        $this->addRightSystem(27, new Thruster(4, 15, 0, 5, 4));
        $this->addRightSystem(28, new ScatterGun(3, 8, 3, 0, 180));
        $this->addRightSystem(29, new TwinArray(2, 6, 2, 0, 180));
		$this->addRightSystem(30, new Bulkhead(0, 3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure( 5, 52));
        $this->addAftSystem(32, new Structure( 4, 52));
        $this->addLeftSystem(33, new Structure( 5, 52));
        $this->addRightSystem(34, new Structure( 5, 52));
        $this->addPrimarySystem(36, new Structure( 5, 55));
        
        $this->hitChart = array(
        		0=> array(
        				7 => "Structure",
        				9 => "Jump Engine",
        				12 => "Scanner",
        				14 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "Heavy Pulse Cannon",
        				10 => "Packet Torpedo",
        				12 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				8 => "Thruster",
        				10 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				5 => "Twin Array",
					7 => "Scattergun",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				5 => "Twin Array",
					7 => "Scattergun",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
