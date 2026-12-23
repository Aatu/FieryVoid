<?php declare(strict_types=1);
class ColonialOrion extends HeavyCombatVessel{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 750;
		$this->faction = "BSG Colonials";
        $this->phpclass = "ColonialOrion";
        $this->imagePath = "img/ships/BSG/ColonialOrion.png";
        $this->shipClass = "Orion Reconisance Battlestar";
        $this->canvasSize = 120;
        $this->limited = 33;
//	    $this->isd = 2007;

        $this->fighters = array("normal"=>6 );

		$this->unofficial = true;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 6;
        $this->pivotcost = 6;
		$this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new BSGFlakBattery(3, 6, 2, 0, 360));
        $this->addPrimarySystem(5, new BSGFlakBattery(3, 6, 2, 0, 360));
		$this->addPrimarySystem(6, new BSGMedBattery(4, 7, 4, 0, 360));
		$this->addPrimarySystem(7, new Thruster(3, 9, 0, 3, 3));
		$this->addPrimarySystem(8, new Thruster(3, 9, 0, 3, 4));        
        $hyperdrive = new JumpEngine(3, 12, 6, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(9, $hyperdrive);
			
		$this->addFrontSystem(10, new Hangar(3, 8));
        $this->addFrontSystem(11, new Thruster(3, 9, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(3, 9, 0, 3, 1));
		$this->addFrontSystem(13, new BSGMedBattery(4, 7, 4, 300, 360));
		$this->addFrontSystem(14, new BSGMedBattery(4, 7, 4, 0, 60));
		$this->addFrontSystem(15, new BSGMainBattery(4, 9, 6, 300, 60)); 
		$this->addFrontSystem(16, new RapidGatling(4, 4, 1, 270, 90));
		$this->addFrontSystem(17, new RapidGatling(4, 4, 1, 270, 90));
		$this->addFrontSystem(18, new RapidGatling(4, 4, 1, 270, 90));
		$this->addFrontSystem(19, new RapidGatling(4, 4, 1, 270, 90));
		$this->addFrontSystem(20, new Bulkhead(0, 5));

		$this->addAftSystem(21, new RapidGatling(4, 4, 1, 90, 270));
		$this->addAftSystem(22, new RapidGatling(4, 4, 1, 90, 270));
		$this->addAftSystem(23, new RapidGatling(4, 4, 1, 90, 270));
		$this->addAftSystem(24, new RapidGatling(4, 4, 1, 90, 270));
		$this->addAftSystem(25, new BSGMainBattery(4, 9, 6, 150, 210)); 
		$this->addAftSystem(26, new BSGMedBattery(4, 7, 4, 180, 240));
		$this->addAftSystem(27, new BSGMedBattery(4, 7, 4, 120, 180));
		$this->addAftSystem(28, new Bulkhead(0, 5));
        $this->addAftSystem(29, new Thruster(3, 12, 0, 2, 2));    
        $this->addAftSystem(30, new Thruster(3, 12, 0, 4, 2));   
        $this->addAftSystem(31, new Thruster(3, 12, 0, 2, 2)); 
       
        $this->addFrontSystem(32, new Structure(5, 60));
		$this->addAftSystem(33, new Structure(5, 60));
        $this->addPrimarySystem(35, new Structure(5, 60 ));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			6 => "Thruster",
			7 => "Battery",
			9 => "Flak Battery",
			12 => "Scanner",
			15 => "Engine",
			17 => "Reactor",
			19 => "Hyperdrive",
			20 => "C&C",
		),
		1=> array(
			5 => "Thruster",
			6 => "Main Battery",
			8 => "Battery",
			10 => "Rapid Gatling Railgun",
			12 => "Hangar",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			5 => "Thruster",
			6 => "Main Battery",
			8 => "Battery",
			10 => "Rapid Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
	);

			
        }
    }
?>
