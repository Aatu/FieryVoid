<?php declare(strict_types=1);
class ColonialAlliance extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
         $this->pointCost = 800;
        $this->faction = "BSG Colonials";
        $this->phpclass = "ColonialAlliance";
        $this->imagePath = "img/ships/BSG/ColonialAlliance.png";
        $this->shipClass = "Alliance Scout Cruiser";
        $this->fighters = array("superheavy" => 4);
 //       $this->isd = 2160;
        $this->canvasSize = 130;

		$this->notes = "Primary users: Colonial Fleet";
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;

        $this->turncost = 0.50;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 35;

        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 10, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(4, 12, 6, 9));
        $this->addPrimarySystem(3, new Engine(5, 12, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(4, 8));
        $this->addPrimarySystem(5, new Thruster(4, 13, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 13, 0, 5, 4));
        $this->addPrimarySystem(7, new BSGFlakBattery(4, 6, 2, 0, 360));
        $hyperdrive = new JumpEngine(4, 12, 6, 20);
			$hyperdrive->displayName = 'Hyperdrive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(8, $hyperdrive);
        
        $this->addFrontSystem(9, new Thruster(5, 8, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(5, 8, 0, 4, 1));
		$this->addFrontSystem(11, new BSGMedBattery(5, 7, 4, 330, 30)); 
		$this->addFrontSystem(12, new Bulkhead(0, 5));
		$this->addFrontSystem(13, new Bulkhead(0, 5));

        $this->addAftSystem(14, new Thruster(5, 12, 0, 5, 2));
        $this->addAftSystem(15, new Thruster(5, 12, 0, 5, 2));
        $this->addAftSystem(16, new Bulkhead(0, 5));
		$this->addAftSystem(17, new RapidGatling(4, 4, 1, 180, 360)); 
		$this->addAftSystem(18, new RapidGatling(4, 4, 1, 180, 360)); 
		$this->addAftSystem(19, new RapidGatling(4, 4, 1, 0, 180)); 
		$this->addAftSystem(20, new RapidGatling(4, 4, 1, 0, 180)); 

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure(5, 40));
        $this->addAftSystem(22, new Structure(5, 40));
        $this->addPrimarySystem(24, new Structure(5, 50));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					9 => "Flak Battery",					
					11 => "Thruster",
					13 => "ELINT Scanner",
					15 => "Engine",
					16 => "Hangar",
					17 => "Hyperdrive",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					6 => "Thruster",
					8 => "Battery",
                    18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
                    10 => "Rapid Gatling Railgun",
					18 => "Structure",
					20 => "Primary",
			),
		);
		

    }
}
?>
