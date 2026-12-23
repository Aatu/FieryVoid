<?php declare(strict_types=1);
class VariableHangarSize extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 750;
	$this->faction = "Custom Ships";
        $this->phpclass = "VariableHangarSize";
        $this->imagePath = "img/ships/BSG/ColonialBerserk.png";
        $this->shipClass = "Variable Hangar Size Carrier";
        $this->shipSizeClass = 3;
		$this->canvasSize = 140; //img has 140px per side
//		$this->unlimited 
		$this->unofficial = true;
		$this->variantOf = 'NONE';	//In development? 		

        $this->fighters = array("Vipers"=>12, "heavy"=>6, "superheavy"=>6);
		$this->customFighter = array("Python"=>6);

		$this->notes = "Primary users: Colonial Fleet";
        $this->notes .= '<br>Python capable';
        $this->notes .= '<br>Has 12 Viper slots. Each Mk7 takes 1 slot, each Mk2 takes half a slot.';
		$this->isd = 1948;

        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 9, 3, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 4));
        $this->addPrimarySystem(4, new ReloadRack(5, 9));
		$this->addPrimarySystem(5, new BSGFlakBattery(5, 6, 2, 0, 360));
//		$this->addPrimarySystem(new Bulkhead(0, 5));

        $this->addFrontSystem(6, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(4, 15, 0, 4, 1));
		$this->addFrontSystem(8, new Bulkhead(0, 5));
		$this->addFrontSystem(9, new Bulkhead(0, 5));
		$this->addFrontSystem(10, new RapidGatling(5, 4, 1, 300, 60));

        $this->addAftSystem(11, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(14, new Bulkhead(0, 5));
        $this->addAftSystem(15, new Bulkhead(0, 5));
        $this->addAftSystem(16, new RapidGatling(5, 4, 1, 120, 240));
        $hyperdrive = new JumpEngine(6, 30, 8, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addAftSystem(17, $hyperdrive);

        $this->addLeftSystem(18, new Thruster(3, 20, 0, 3, 3));
        $this->addLeftSystem(19, new BSGFlakBattery(5, 6, 2, 210, 330));
		$this->addLeftSystem(20, new RapidGatling(4, 4, 1, 180, 360));
		$this->addLeftSystem(21, new RapidGatling(4, 4, 1, 180, 360));
        $this->addLeftSystem(22, new RapidGatling(4, 4, 1, 180, 360));
		$this->addLeftSystem(23, new SMissileRack(4, 6, 0, 210, 330));
        $this->addLeftSystem(24, new SMissileRack(4, 6, 0, 210, 330));
        $this->addLeftSystem(25, new Hangar(4, 21));

        $this->addRightSystem(26, new Thruster(5, 20, 0, 3, 4));
        $this->addRightSystem(27, new BSGFlakBattery(5, 6, 2, 30, 150));
		$this->addRightSystem(28, new RapidGatling(4, 4, 1, 0, 180));
        $this->addRightSystem(29, new RapidGatling(4, 4, 1, 0, 180));
		$this->addRightSystem(30, new RapidGatling(4, 4, 1, 0, 180));
        $this->addRightSystem(31, new SMissileRack(4, 6, 0, 30, 150));
        $this->addRightSystem(32, new SMissileRack(4, 6, 0, 30, 150));
        $this->addRightSystem(33, new Hangar(4, 21));
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(34, new Structure(4, 70));
        $this->addAftSystem(35, new Structure(4, 65));
        $this->addLeftSystem(36, new Structure(4, 40));
        $this->addRightSystem(37, new Structure(4, 40));
        $this->addPrimarySystem(39, new Structure(5, 50));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Flak Battery",
					14 => "Scanner",
					15 => "Engine",
					17 => "Reload Rack",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Rapid Gatling Railgun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
                    5 => "Thruster",
					7 => "Rapid Gatling Railgun",
                    10 => "HyperDrive",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Hangar",
					8 => "Rapid Gatling Railgun",
					10 => "Flak Battery",
                    12 => "Class-S Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Hangar",
					8 => "Rapid Gatling Railgun",
					10 => "Flak Battery",
                    12 => "Class-S Missile Rack",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>