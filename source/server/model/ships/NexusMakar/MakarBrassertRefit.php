<?php declare(strict_types=1);
class MakarBrassertRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 350;
        $this->faction = "Nexus Makar Federation";
        $this->phpclass = "MakarBrassertRefit";
        $this->imagePath = "img/ships/Nexus/makar_brassert2.png";
        $this->shipClass = "Brassert Frigate (2109)";
			$this->variantOf = "Brassert Frigate";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->canvasSize = 80;
//        $this->agile = true;
	    $this->isd = 2109;

	    $this->notes = 'Atmospheric capable';
        
        $this->forwardDefense = 12;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(new Scanner(4, 16, 3, 6));
        $this->addPrimarySystem(new Engine(4, 16, 0, 8, 2));
        $this->addPrimarySystem(new Thruster(4, 13, 0, 5, 3));
        $this->addPrimarySystem(new Thruster(4, 13, 0, 5, 4));        
        $this->addPrimarySystem(new Hangar(2, 1, 1));
        
		$this->addFrontSystem(new NexusLightXRayLaser(2, 3, 1, 270, 90));
		$this->addFrontSystem(new NexusXRayLaser(3, 5, 2, 300, 60));
		$this->addFrontSystem(new EWHeavyRocketLauncher(3, 6, 2, 270, 90));
		$this->addFrontSystem(new NexusXRayLaser(3, 5, 2, 300, 60));
		$this->addFrontSystem(new NexusLightXRayLaser(2, 3, 1, 270, 90));
        $this->addFrontSystem(new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(new Thruster(4, 8, 0, 3, 1));
	    
		$this->addAftSystem(new NexusLightXRayLaser(2, 3, 1, 180, 360));
		$this->addAftSystem(new NexusLightXRayLaser(2, 3, 1, 0, 180));
        $this->addAftSystem(new Thruster(3, 12, 0, 4, 2));    
        $this->addAftSystem(new Thruster(3, 12, 0, 4, 2));    
        
        $this->addPrimarySystem(new Structure(4, 58));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Thruster",
			10 => "Hangar",
			14 => "Scanner",
			17 => "Engine",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			6 => "Heavy Rocket Launcher",
			8 => "Light X-Ray Laser",
			11 => "X-Ray Laser",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			9 => "Light X-Ray Laser",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
