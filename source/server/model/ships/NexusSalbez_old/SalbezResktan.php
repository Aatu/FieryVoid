<?php declare(strict_types=1);
class SalbezResktan extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 280;
        $this->faction = "Nexus Sal-bez Coalition (early)";
        $this->phpclass = "SalbezResktan";
        $this->imagePath = "img/ships/Nexus/salbez_mining_frigate3.png";
        $this->shipClass = "Resk'tan Frigate";
			$this->variantOf = "Shv'rak Mining Frigate";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->canvasSize = 80;
	    $this->isd = 2092;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 9, 4, 5));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 2));
        $this->addPrimarySystem(4, new Thruster(2, 8, 0, 3, 3));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 3, 4));        
        $this->addPrimarySystem(6, new Hangar(2, 1, 1));
        
		$this->addFrontSystem(7, new NexusBoltTorpedo(2, 5, 2, 300, 60));
		$this->addFrontSystem(8, new LaserCutter(2, 6, 4, 240, 360));
		$this->addFrontSystem(9, new LaserCutter(2, 6, 4, 0, 120));
        $this->addFrontSystem(10, new Thruster(2, 10, 0, 3, 1));
	    
		$this->addAftSystem(11, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addAftSystem(12, new LightParticleBeamShip(1, 2, 1, 0, 180));
        $this->addAftSystem(13, new Thruster(2, 15, 0, 6, 2));    
       
        $this->addPrimarySystem(15, new Structure(3, 36));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Scanner",
			12 => "Hangar",
			16 => "Engine",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			8 => "Laser Cutter",
			10 => "Bolt Torpedo",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Light Particle Beam",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
