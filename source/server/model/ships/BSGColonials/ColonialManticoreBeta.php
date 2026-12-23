<?php declare(strict_types=1);
class ColonialManticoreBeta extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 550;
		$this->faction = "BSG Colonials";
        $this->phpclass = "ColonialManticoreBeta";
        $this->imagePath = "img/ships/BSG/ColonialManticore.png";
        $this->shipClass = "Manticore Corvette Beta";
			$this->occurence = "uncommon";
			$this->variantOf = "Manticore Corvette";
        $this->canvasSize = 65;
//	    $this->isd = 2009;

		$this->notes = "Primary users: Colonial Fleet";

		$this->unofficial = true;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 3;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 9, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 4));
		$this->addPrimarySystem(5, new Thruster(4, 9, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(4, 9, 0, 4, 4));        
		$this->addPrimarySystem(7, new RapidGatling(5, 4, 1, 0, 360));
		$hyperdrive = new JumpEngine(4, 12, 6, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(8, $hyperdrive);

		$this->addFrontSystem(9, new BSGMedBattery(4, 7, 4, 270, 360));
        $this->addFrontSystem(10, new BSGMedBattery(4, 7, 4, 300, 60));
        $this->addFrontSystem(11, new BSGMedBattery(4, 7, 4, 0, 90));
        $this->addFrontSystem(12, new Thruster(5, 10, 0, 3, 1));
        $this->addFrontSystem(13, new Thruster(5, 10, 0, 3, 1));
		$this->addFrontSystem(14, new Bulkhead(0, 3));
        $this->addFrontSystem(15, new Bulkhead(0, 3));

		$this->addAftSystem(16, new RapidGatling(3, 4, 1, 180, 30));
		$this->addAftSystem(17, new RapidGatling(3, 4, 1, 180, 30));
		$this->addAftSystem(18, new RapidGatling(3, 4, 1, 330, 180));
		$this->addAftSystem(19, new RapidGatling(3, 4, 1, 330, 180));
        $this->addAftSystem(20, new Thruster(3, 9, 0, 4, 2));    
        $this->addAftSystem(21, new Thruster(3, 9, 0, 4, 2));    
		$this->addAftSystem(22, new Bulkhead(0, 2));
       
        $this->addPrimarySystem(24, new Structure(4, 45));

		//d20 hit chart
		$this->hitChart = array(
		
		0=> array(
			7 => "Thruster",
            8 => "Rapid Gatling Railgun",
			11 => "Scanner",
			14 => "Engine",
			15 => "Hangar",
			17 => "Reactor",
			19 => "Hyperdrive",
			20 => "C&C",
		),
		1=> array(
			6 => "Thruster",
			10 => "Battery",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			8 => "Rapid Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
	);

			
        }
    }
?>

