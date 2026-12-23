<?php declare(strict_types=1);
class KobolMinotaur extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1300;
	$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolMinotaur";
        $this->imagePath = "img/ships/BSG/ColonialMinotaur.png";
        $this->shipClass = "Minotaur Gunship (Alpha prototype)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 33;

	    $this->notes = 'May only boost sensors by 2.';

        $this->forwardDefense = 15;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(6, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(6, 18, 6, 6));
        $this->addPrimarySystem(3, new Engine(6, 24, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(6, 2));
		
        $this->addFrontSystem(5, new Thruster(6, 9, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(6, 9, 0, 3, 1));
		$this->addFrontSystem(7, new Bulkhead(0, 4));
		$this->addFrontSystem(8, new Bulkhead(0, 4));
		$this->addFrontSystem(9, new HeavyRailGun(5, 12, 9, 330, 30));
		$this->addFrontSystem(10, new HeavyRailGun(5, 12, 9, 330, 30));
		$this->addFrontSystem(11, new HvyBlastCannon(5, 6, 4, 270, 30));
		$this->addFrontSystem(12, new HvyBlastCannon(5, 6, 4, 330, 90));
		$this->addFrontSystem(13, new GromeFlakCannon(3, 4, 2, 210, 360));
		$this->addFrontSystem(14, new GromeFlakCannon(3, 4, 2, 0, 150));

        $this->addAftSystem(15, new Thruster(5, 10, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(5, 10, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(5, 10, 0, 2, 2));
        $this->addAftSystem(18, new Thruster(5, 10, 0, 2, 2));
		$this->addAftSystem(19, new Bulkhead(0, 4));
		$this->addAftSystem(20, new Bulkhead(0, 4));
		$this->addAftSystem(21, new GromeFlakCannon(3, 4, 2, 180, 330));
		$this->addAftSystem(22, new GromeFlakCannon(3, 4, 2, 30, 180));
		$hyperdrive = new JumpEngine(5, 32, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addAftSystem(23, $hyperdrive);

        $this->addLeftSystem(24, new Thruster(6, 9, 0, 3, 3));
		$this->addLeftSystem(25, new Bulkhead(0, 4));
		$this->addLeftSystem(26, new Bulkhead(0, 4));
		$this->addLeftSystem(27, new GromeFlakCannon(3, 4, 2, 210, 330));
		$this->addLeftSystem(28, new GromeFlakCannon(3, 4, 2, 210, 330));
		$this->addLeftSystem(29, new MedBlastCannon(4, 5, 2, 210, 330));
		$this->addLeftSystem(30, new MedBlastCannon(4, 5, 2, 210, 330));
		$this->addLeftSystem(31, new MedBlastCannon(4, 5, 2, 210, 330));
		$this->addLeftSystem(32, new LtBlastCannon(4, 4, 1, 210, 330));
		$this->addLeftSystem(33, new LtBlastCannon(4, 4, 1, 210, 330));
		$this->addLeftSystem(34, new LtBlastCannon(4, 4, 1, 210, 330));
		$this->addLeftSystem(35, new LtBlastCannon(4, 4, 1, 210, 330));
		$this->addLeftSystem(36, new LtBlastCannon(4, 4, 1, 210, 330));
		$this->addLeftSystem(37, new LtBlastCannon(4, 4, 1, 210, 330));

        $this->addRightSystem(38, new Thruster(6, 9, 0, 3, 4));
		$this->addRightSystem(39, new Bulkhead(0, 4));
		$this->addRightSystem(40, new Bulkhead(0, 4));
		$this->addRightSystem(41, new GromeFlakCannon(3, 4, 2, 30, 150));
		$this->addRightSystem(42, new GromeFlakCannon(3, 4, 2, 30, 150));
		$this->addRightSystem(43, new MedBlastCannon(4, 5, 2, 30, 150));
		$this->addRightSystem(44, new MedBlastCannon(4, 5, 2, 30, 150));
		$this->addRightSystem(45, new MedBlastCannon(4, 5, 2, 30, 150));
		$this->addRightSystem(46, new LtBlastCannon(4, 4, 1, 30, 150));
		$this->addRightSystem(47, new LtBlastCannon(4, 4, 1, 30, 150));
		$this->addRightSystem(48, new LtBlastCannon(4, 4, 1, 30, 150));
		$this->addRightSystem(49, new LtBlastCannon(4, 4, 1, 30, 150));
		$this->addRightSystem(50, new LtBlastCannon(4, 4, 1, 30, 150));
		$this->addRightSystem(51, new LtBlastCannon(4, 4, 1, 30, 150));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(52, new Structure(7, 80));
        $this->addAftSystem(53, new Structure(5, 45));
        $this->addLeftSystem(54, new Structure(7, 60));
        $this->addRightSystem(55, new Structure(7, 60));
        $this->addPrimarySystem(57, new Structure(6, 45));
		
		$this->hitChart = array(
			0=> array(
					11 => "Structure",
					13 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Heavy Railgun",
					8 => "Heavy Blast Cannon",
					10 => "Flak Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			2=> array(
					8 => "Thruster",
					11 => "Flak Cannon",
					13 => "FTL Drive",
					19 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					6 => "Light Blast Cannon",
					9 => "Medium Blast Cannon",
					11 => "Flak Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					6 => "Light Blast Cannon",
					9 => "Medium Blast Cannon",
					11 => "Flak Cannon",
					19 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
