<?php declare(strict_types=1);
class KobolArtemis extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1100;
	$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolArtemis";
        $this->imagePath = "img/ships/BSG/ColonialArtemis.png";
        $this->shipClass = "Artemis Battlestar (Alpha prototype)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 200px per side
		$this->unofficial = true;

	    $this->notes = 'May only boost sensors by 2.';

        $this->fighters = array("normal"=>24, "superheavy"=>4);

//		$this->notes = "Primary users: Colonial Fleet";
//		$this->isd = 1948;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 19;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(6, 18, 6, 6));
        $this->addPrimarySystem(3, new Engine(6, 24, 0, 12, 4));
        $this->addPrimarySystem(4, new ReloadRack(6, 9));
        $this->addPrimarySystem(5, new SMissileRack(5, 6, 0, 0, 360));
		$hyperdrive = new JumpEngine(5, 16, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(6, $hyperdrive);
		
        $this->addFrontSystem(7, new Thruster(4, 9, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 9, 0, 3, 1));
		$this->addFrontSystem(9, new Bulkhead(0, 4));
        $this->addFrontSystem(10, new Railgun(4, 9, 6, 330, 30));
        $this->addFrontSystem(11, new Railgun(4, 9, 6, 330, 30));
		$this->addFrontSystem(12, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(13, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(14, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(15, new GromeFlakCannon(3, 4, 2, 270, 30));
		$this->addFrontSystem(16, new GromeFlakCannon(3, 4, 2, 330, 90));

        $this->addAftSystem(17, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(4, 12, 0, 3, 2));
		$this->addAftSystem(21, new Bulkhead(0, 4));
		$this->addAftSystem(22, new MedBlastCannon(4, 5, 2, 60, 300));
		$this->addAftSystem(23, new MedBlastCannon(4, 5, 2, 60, 300));
		$this->addAftSystem(24, new MedBlastCannon(4, 5, 2, 60, 300));
		$this->addAftSystem(25, new GromeFlakCannon(3, 4, 2, 150, 270));
		$this->addAftSystem(26, new GromeFlakCannon(3, 4, 2, 90, 210));

        $this->addLeftSystem(27, new Thruster(5, 9, 0, 4, 3));
		$this->addLeftSystem(28, new Bulkhead(0, 4));
		$this->addLeftSystem(29, new Bulkhead(0, 4));
        $this->addLeftSystem(30, new GromeFlakCannon(5, 4, 2, 210, 330));
        $this->addLeftSystem(31, new GromeFlakCannon(5, 4, 2, 210, 330));
        $this->addLeftSystem(32, new GromeFlakCannon(5, 4, 2, 210, 330));
        $this->addLeftSystem(33, new GromeFlakCannon(5, 4, 2, 210, 330));
		$this->addLeftSystem(34, new Hangar(6, 14));

        $this->addRightSystem(35, new Thruster(5, 9, 0, 4, 4));
		$this->addRightSystem(36, new Bulkhead(0, 4));
		$this->addRightSystem(37, new Bulkhead(0, 4));
        $this->addRightSystem(38, new GromeFlakCannon(5, 4, 2, 30, 150));
        $this->addRightSystem(39, new GromeFlakCannon(5, 4, 2, 30, 150));
        $this->addRightSystem(40, new GromeFlakCannon(5, 4, 2, 30, 150));
        $this->addRightSystem(41, new GromeFlakCannon(5, 4, 2, 30, 150));
		$this->addRightSystem(42, new Hangar(6, 14));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(43, new Structure(6, 50));
        $this->addAftSystem(44, new Structure(4, 50));
        $this->addLeftSystem(45, new Structure(6, 80));
        $this->addRightSystem(46, new Structure(6, 80));
        $this->addPrimarySystem(48, new Structure(6, 60));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					7 => "Class-S Missile Rack",
					9 => "Reload Rack",
					12 => "Scanner",
					15 => "Engine",
					17 => "Reactor",
					19 => "FTL Drive",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Railgun",
					10 => "Medium Blast Cannon",
					12 => "Flak Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					10 => "Medium Blast Cannon",
					12 => "Flak Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					8 => "Flak Cannon",
					12 => "Hangar",
					19 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					8 => "Flak Cannon",
					12 => "Hangar",
					19 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
