<?php declare(strict_types=1);
class KobolJupiter extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1400;
	$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolJupiter";
        $this->imagePath = "img/ships/BSG/ColonialBattlestar.png";
        $this->shipClass = "Jupiter Battlestar (Final design)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 180; //img has 200px per side
		$this->unofficial = true;

	    $this->notes = 'May only boost sensors by 2.';

        $this->fighters = array("normal"=>36, "superheavy"=>6);

//		$this->notes = "Primary users: Colonial Fleet";
//		$this->isd = 1948;
        
        $this->forwardDefense = 17;
        $this->sideDefense = 20;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 20, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(6, 18, 6, 6));
        $this->addPrimarySystem(3, new Engine(5, 32, 0, 12, 3));
        $this->addPrimarySystem(4, new ReloadRack(5, 9));
        $this->addPrimarySystem(5, new SMissileRack(5, 6, 0, 0, 360));
        $this->addPrimarySystem(6, new SMissileRack(5, 6, 0, 0, 360));
        $this->addPrimarySystem(7, new EWNuclearTorpedo(5, 6, 3, 0, 360));
//		$this->addPrimarySystem(new Bulkhead(0, 4));
//        $this->addPrimarySystem(new Bulkhead(0, 4));
//		$this->addPrimarySystem(new Bulkhead(0, 4));
//        $this->addPrimarySystem(new Bulkhead(0, 4));
		$hyperdrive = new JumpEngine(5, 16, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(8, $hyperdrive);
		
        $this->addFrontSystem(9, new Thruster(4, 9, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(4, 9, 0, 4, 1));
		$this->addFrontSystem(11, new Bulkhead(0, 4));
		$this->addFrontSystem(12, new Bulkhead(0, 4));
        $this->addFrontSystem(13, new Railgun(5, 9, 6, 330, 30));
        $this->addFrontSystem(14, new Railgun(5, 9, 6, 330, 30));
		$this->addFrontSystem(15, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(16, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(17, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(18, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(19, new GromeFlakCannon(4, 4, 2, 270, 30));
		$this->addFrontSystem(20, new GromeFlakCannon(4, 4, 2, 330, 90));

        $this->addAftSystem(21, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(22, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(23, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(24, new Thruster(4, 12, 0, 3, 2));
		$this->addAftSystem(25, new Bulkhead(0, 4));
		$this->addAftSystem(26, new Bulkhead(0, 4));
		$this->addAftSystem(27, new MedBlastCannon(4, 5, 2, 60, 300));
		$this->addAftSystem(28, new MedBlastCannon(4, 5, 2, 60, 300));
		$this->addAftSystem(29, new MedBlastCannon(4, 5, 2, 60, 300));
		$this->addAftSystem(30, new MedBlastCannon(4, 5, 2, 60, 300));
		$this->addAftSystem(31, new GromeFlakCannon(4, 4, 2, 150, 270));
		$this->addAftSystem(32, new GromeFlakCannon(4, 4, 2, 90, 210));

        $this->addLeftSystem(33, new Thruster(4, 9, 0, 3, 3));
        $this->addLeftSystem(34, new Thruster(4, 9, 0, 3, 3));
		$this->addLeftSystem(35, new Bulkhead(0, 4));
		$this->addLeftSystem(36, new Bulkhead(0, 4));
        $this->addLeftSystem(37, new GromeFlakCannon(4, 4, 2, 210, 330));
        $this->addLeftSystem(38, new GromeFlakCannon(4, 4, 2, 210, 330));
        $this->addLeftSystem(39, new GromeFlakCannon(4, 4, 2, 210, 330));
        $this->addLeftSystem(40, new GromeFlakCannon(4, 4, 2, 210, 330));
        $this->addLeftSystem(41, new GromeFlakCannon(4, 4, 2, 210, 330));
        $this->addLeftSystem(42, new GromeFlakCannon(4, 4, 2, 210, 330));
		$this->addLeftSystem(43, new Hangar(5, 21));

        $this->addRightSystem(44, new Thruster(4, 9, 0, 3, 4));
        $this->addRightSystem(45, new Thruster(4, 9, 0, 3, 4));
		$this->addRightSystem(46, new Bulkhead(0, 4));
		$this->addRightSystem(47, new Bulkhead(0, 4));
        $this->addRightSystem(48, new GromeFlakCannon(4, 4, 2, 30, 150));
        $this->addRightSystem(49, new GromeFlakCannon(4, 4, 2, 30, 150));
        $this->addRightSystem(50, new GromeFlakCannon(4, 4, 2, 30, 150));
        $this->addRightSystem(51, new GromeFlakCannon(4, 4, 2, 30, 150));
        $this->addRightSystem(52, new GromeFlakCannon(4, 4, 2, 30, 150));
        $this->addRightSystem(53, new GromeFlakCannon(4, 4, 2, 30, 150));
		$this->addRightSystem(54, new Hangar(5, 21));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(55, new Structure(6, 80));
        $this->addAftSystem(56, new Structure(5, 75));
        $this->addLeftSystem(57, new Structure(6, 100));
        $this->addRightSystem(58, new Structure(6, 100));
        $this->addPrimarySystem(60, new Structure(6, 80));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					7 => "Class-S Missile Rack",
					8 => "Nuclear Torpedo",
					10 => "Reload Rack",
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
