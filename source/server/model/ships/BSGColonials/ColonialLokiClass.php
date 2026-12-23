<?php declare(strict_types=1);
class ColonialLokiClass extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "BSG Colonials";
        $this->phpclass = "ColonialLokiClass";
        $this->imagePath = "img/ships/BSG/ColonialLoki.png";
        $this->shipClass = "Loki Gunboat Corvette";
        $this->canvasSize = 90;
//	    $this->isd = 2007;

		$this->unofficial = true;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 55;
         
        $this->addPrimarySystem(0, new Reactor(5, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 8, 5, 5));
        $this->addPrimarySystem(3, new Engine(5, 12, 0, 6, 3));
		$this->addPrimarySystem(4, new Hangar(2, 4));
		$this->addPrimarySystem(5, new Thruster(5, 9, 0, 3, 3));
		$this->addPrimarySystem(6, new Thruster(5, 9, 0, 3, 4));        
		$this->addPrimarySystem(7, new RapidGatling(5, 4, 1, 0, 360));
        $this->addPrimarySystem(8, new RapidGatling(5, 4, 1, 0, 360));
		$hyperdrive = new JumpEngine(4, 10, 6, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(9, $hyperdrive);

		$this->addFrontSystem(10, new BSGMedBattery(4, 7, 4, 180, 360));
        $this->addFrontSystem(11, new BSGMedBattery(4, 7, 4, 300, 60));
		$this->addFrontSystem(12, new BSGMedBattery(4, 7, 4, 0, 180));
        $this->addFrontSystem(13, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(14, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(15, new Bulkhead(0, 3));

		$this->addAftSystem(16, new RapidGatling(4, 4, 1, 90, 270));
        $this->addAftSystem(17, new Thruster(4, 9, 0, 3, 2));    
        $this->addAftSystem(18, new Thruster(4, 9, 0, 3, 2));    
		$this->addAftSystem(19, new Bulkhead(0, 2));
       
        $this->addPrimarySystem(21, new Structure(4, 55));

		//d20 hit chart
		$this->hitChart = array(
		
		0=> array(
			6 => "Thruster",
            8 => "Rapid Gatling Railgun",
			11 => "Scanner",
			14 => "Engine",
			15 => "Hangar",
			17 => "Reactor",
			19 => "Hyperdrive",
			20 => "C&C",
		),
		1=> array(
			5 => "Thruster",
			10 => "Battery",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			7 => "Thruster",
			8 => "Rapid Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
	);

			
        }
    }
?>