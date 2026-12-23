<?php declare(strict_types=1);
class KobolOrion extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolOrion";
        $this->imagePath = "img/ships/BSG/ColonialOrion.png";
        $this->shipClass = "Orion Reconisance Battlestar (Beta prototype)";
        $this->canvasSize = 80;
        $this->limited = 33;
//	    $this->isd = 2007;

		$this->unofficial = true;
	    $this->notes = 'May boost sensors normally.';

        $this->fighters = array("normal"=>6, "superheavy"=>2);
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(3, 15, 6, 6));  //full ELINT, not under the 2 point only boost
        $this->addPrimarySystem(3, new Engine(3, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new ReloadRack(3, 9));
        $this->addPrimarySystem(5, new SMissileRack(3, 6, 0, 0, 360));
        $this->addPrimarySystem(6, new SMissileRack(3, 6, 0, 0, 360));
		$this->addPrimarySystem(7, new Thruster(3, 9, 0, 3, 3));
		$this->addPrimarySystem(8, new Thruster(3, 9, 0, 3, 4));        
		$hyperdrive = new JumpEngine(3, 12, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(9, $hyperdrive);

		$this->addFrontSystem(10, new Hangar(3, 9));
        $this->addFrontSystem(11, new Thruster(2, 9, 0, 4, 1));
		$this->addFrontSystem(12, new GromeFlakCannon(2, 4, 2, 240, 120));
		$this->addFrontSystem(13, new GromeFlakCannon(2, 4, 2, 240, 120));
		$this->addFrontSystem(14, new LtBlastCannon(3, 4, 1, 180, 30));
		$this->addFrontSystem(15, new LtBlastCannon(3, 4, 1, 330, 180));

		$this->addAftSystem(16, new LtBlastCannon(3, 4, 1, 150, 360));
		$this->addAftSystem(17, new LtBlastCannon(3, 4, 1, 0, 210));
		$this->addAftSystem(18, new GromeFlakCannon(2, 4, 2, 60, 300));
		$this->addAftSystem(19, new GromeFlakCannon(2, 4, 2, 60, 300));
        $this->addAftSystem(20, new ElintScanner(3, 15, 4, 3));
        $this->addAftSystem(21, new Thruster(2, 12, 0, 4, 2));    
        $this->addAftSystem(22, new Thruster(2, 12, 0, 4, 2));    
       
        $this->addPrimarySystem(24, new Structure(3, 50));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			7 => "Thruster",
			9 => "Class-S Missile Rack",
			10 => "Reload Rack",
			12 => "ELINT Scanner",
			15 => "Engine",
			17 => "Reactor",
			19 => "FTL Drive",
			20 => "C&C",
		),
		1=> array(
			5 => "Thruster",
			7 => "Light Blast Cannon",
			9 => "Flak Cannon",
			11 => "Hangar",
			19 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			8 => "Light Blast Cannon",
			10 => "Flak Cannon",
			12 => "ELINT Scanner",
			19 => "Structure",
			20 => "Primary",
		),
	);

			
        }
    }
?>
