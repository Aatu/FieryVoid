<?php declare(strict_types=1);
class CraytanAprinan extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 230;
        $this->faction = "Nexus Craytan Union (early)";
        $this->phpclass = "CraytanAprinan";
        $this->imagePath = "img/ships/Nexus/craytan_aprinan.png";
        $this->shipClass = "Aprinan Patroller";
		$this->unofficial = true;
        $this->canvasSize = 90;
	    $this->isd = 1906;

	    $this->notes = 'Atmospheric capable';

        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 7, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 9, 3, 4));
        $this->addPrimarySystem(3, new Thruster(2, 8, 0, 2, 3));
        $this->addPrimarySystem(4, new Thruster(2, 8, 0, 2, 4));        
        $this->addPrimarySystem(5, new Magazine(3, 8));
        
		$this->addFrontSystem(6, new NexusMedSentryGun(2, 6, 2, 300, 60));
		$this->addFrontSystem(7, new NexusLightSentryGun(2, 5, 1, 240, 60));
		$this->addFrontSystem(8, new NexusLightSentryGun(2, 5, 1, 300, 120));
        $this->addFrontSystem(9, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(10, new Thruster(2, 6, 0, 2, 1));
	    
		$this->addAftSystem(11, new NexusCIDS(1, 4, 2, 180, 360));
        $this->addAftSystem(12, new Engine(3, 9, 0, 5, 3));
		$this->addAftSystem(13, new NexusCIDS(1, 4, 2, 0, 180));
        $this->addAftSystem(14, new Thruster(2, 8, 0, 2, 2));    
        $this->addAftSystem(15, new Thruster(2, 8, 0, 2, 2));    
		$this->addAftSystem(16, new Hangar(0, 1, 1, 3));
       
        $this->addPrimarySystem(18, new Structure(3, 36));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Thruster",
			12 => "Magazine",
			16 => "Scanner",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			6 => "Thruster",
			9 => "Light Sentry Gun",
			11 => "Medium Sentry Gun",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Close-In Defense System",
			10 => "Engine",
			11 => "Hangar",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
