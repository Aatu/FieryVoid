<?php declare(strict_types=1);
class PolarenDrinev extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 250;
        $this->faction = "Nexus Polaren Confederacy (early)";
        $this->phpclass = "PolarenDrinev";
        $this->imagePath = "img/ships/Nexus/polarenFyron.png";
        $this->shipClass = "Drinev Escort Frigate";
			$this->variantOf = "Fyron Escort Frigate";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->canvasSize = 110;
        $this->agile = true;
	    $this->isd = 1730;

        $this->fighters = array("Breaching Pods"=>1);  
	    $this->notes = 'Atmospheric capable';
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
		$this->agile = true;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 9, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 8, 3));
        $this->addPrimarySystem(4, new Thruster(2, 9, 0, 5, 3));
        $this->addPrimarySystem(5, new Thruster(2, 9, 0, 5, 4));        
		$this->addPrimarySystem(6, new NexusSandCaster(1, 4, 2, 0, 360));
        
		$this->addFrontSystem(7, new StunBeam(2, 6, 5, 300, 60));
		$this->addFrontSystem(8, new LtBlastCannon(2, 4, 1, 240, 120));
		$this->addFrontSystem(9, new StunBeam(2, 6, 5, 300, 60));
        $this->addFrontSystem(10, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(2, 8, 0, 3, 1));
		$this->addFrontSystem(12, new Bulkhead(0, 2));
	    
		$this->addAftSystem(13, new StunBeam(2, 6, 5, 180, 360));
		$this->addAftSystem(14, new StunBeam(2, 6, 5, 0, 180));
        $this->addAftSystem(15, new Thruster(2, 9, 0, 4, 2));    
        $this->addAftSystem(16, new Thruster(2, 9, 0, 4, 2));    
		$this->addAftSystem(17, new Hangar(1, 1, 1));
		$this->addAftSystem(18, new Bulkhead(0, 2));
        
        $this->addPrimarySystem(20, new Structure(4, 33));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Thruster",
			11 => "Sand Caster",
			14 => "Scanner",
			17 => "Engine",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			6 => "Thruster",
			7 => "Light Blast Cannon",
			10 => "Stun Beam",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Stun Beam",
			9 => "Hangar",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
