<?php declare(strict_types=1);
class KobolManticore extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
		$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolManticore";
        $this->imagePath = "img/ships/BSG/ColonialManticore.png";
        $this->shipClass = "Manticore Corvette (Beta prototype)";
        $this->canvasSize = 80;
//	    $this->isd = 2007;

		$this->unofficial = true;
	    $this->notes = 'May only boost sensors by 2.';
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(4, 9, 5, 5));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 2));
        $this->addPrimarySystem(4, new ReloadRack(4, 9));
        $this->addPrimarySystem(5, new SMissileRack(4, 6, 0, 0, 360));
		$this->addPrimarySystem(6, new Hangar(4, 2));
		$this->addPrimarySystem(7, new Thruster(4, 9, 0, 4, 3));
		$this->addPrimarySystem(8, new Thruster(4, 9, 0, 4, 4));        
		$hyperdrive = new JumpEngine(4, 12, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(9, $hyperdrive);

        $this->addFrontSystem(10, new MedBlastCannon(4, 5, 2, 300, 60));
        $this->addFrontSystem(11, new Thruster(4, 9, 0, 4, 1));
		$this->addFrontSystem(12, new Bulkhead(0, 4));

		$this->addAftSystem(13, new GromeFlakCannon(4, 4, 2, 180, 360));
		$this->addAftSystem(14, new GromeFlakCannon(4, 4, 2, 0, 180));
        $this->addAftSystem(15, new Thruster(3, 9, 0, 4, 2));    
        $this->addAftSystem(16, new Thruster(3, 9, 0, 4, 2));    
		$this->addAftSystem(17, new Bulkhead(0, 4));
       
        $this->addPrimarySystem(19, new Structure(4, 40));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			7 => "Thruster",
			8 => "Class-S Missile Rack",
			9 => "Reload Rack",
			11 => "Scanner",
			14 => "Engine",
			15 => "Hangar",
			17 => "Reactor",
			19 => "FTL Drive",
			20 => "C&C",
		),
		1=> array(
			4 => "Thruster",
			9 => "Medium Blast Cannon",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			10 => "Flak Cannon",
			18 => "Structure",
			20 => "Primary",
		),
	);

			
        }
    }
?>
