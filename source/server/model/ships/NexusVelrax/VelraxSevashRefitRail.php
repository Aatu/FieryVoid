<?php declare(strict_types=1);
class VelraxSevashRefitRail extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 320;
        $this->faction = "Nexus Velrax Republic";
        $this->phpclass = "VelraxSevashRefitRail";
        $this->imagePath = "img/ships/Nexus/velraxSevash.png";
        $this->shipClass = "Sevash Escort Carrier (2108)";
			$this->variantOf = "Sathrin Border Frigate (2108)";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->agile = true;
        $this->canvasSize = 100;
	    $this->isd = 2108;

	    $this->notes = 'Atmospheric Capable.';
        $this->fighters = array("normal"=>6);
        
        $this->forwardDefense = 11;
        $this->sideDefense = 13;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 15, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 14, 5, 5));
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
        $this->addPrimarySystem(5, new Thruster(3, 12, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(3, 12, 0, 5, 4));        
		$this->addPrimarySystem(7, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addPrimarySystem(8, new FighterRail(4, 3, 3, 0, 'normal'));
        
		$this->addFrontSystem(9, new PlasmaWaveTorpedo(3, 7, 4, 300, 60));
        $this->addFrontSystem(10, new Thruster(2, 12, 0, 4, 1));
		$this->addFrontSystem(11, new NexusStreakInterceptor(2, 4, 1, 270, 90));
	    
        $this->addAftSystem(12, new Thruster(3, 9, 0, 5, 2));    
        $this->addAftSystem(13, new Thruster(3, 9, 0, 5, 2));    
		$this->addAftSystem(14, new DualIonBolter(2, 4, 4, 120, 360));
		$this->addAftSystem(15, new DualIonBolter(2, 4, 4, 0, 240));
       
        $this->addPrimarySystem(17, new Structure(4, 56));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Thruster",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			6 => "Thruster",
			8 => "Plasma Wave",
			10 => "Streak Interceptor",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			10 => "Dual Ion Bolter",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
