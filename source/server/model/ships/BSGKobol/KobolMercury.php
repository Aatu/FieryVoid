<?php declare(strict_types=1);
class KobolMercury extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 2400;
	$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolMercury";
        $this->imagePath = "img/ships/BSG/ColonialMercury.png";
        $this->shipClass = "Mercury Battlestar (Beta prototype)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 10;

	    $this->notes = 'May only boost sensors by 2.';

        $this->fighters = array("normal"=>72, "superheavy"=>12);

//		$this->notes = "Primary users: Colonial Fleet";
//		$this->isd = 1948;
        
        $this->forwardDefense = 20;
        $this->sideDefense = 25;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 24, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(6, 18, 6, 8));
        $this->addPrimarySystem(3, new Engine(5, 48, 0, 24, 5));
        $this->addPrimarySystem(4, new ReloadRack(5, 9));
        $this->addPrimarySystem(5, new SMissileRack(5, 6, 0, 0, 360));
        $this->addPrimarySystem(6, new SMissileRack(5, 6, 0, 0, 360));
        $this->addPrimarySystem(7, new EWNuclearTorpedo(5, 6, 3, 0, 360));
		$hyperdrive = new JumpEngine(5, 32, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(8, $hyperdrive);
		
        $this->addFrontSystem(9, new Thruster(6, 16, 0, 9, 1));
        $this->addFrontSystem(10, new Thruster(6, 16, 0, 9, 1));
		$this->addFrontSystem(11, new Bulkhead(0, 4));
		$this->addFrontSystem(12, new Bulkhead(0, 4));
		$this->addFrontSystem(13, new Bulkhead(0, 4));
		$this->addFrontSystem(14, new Bulkhead(0, 4));
		$this->addFrontSystem(15, new HeavyRailGun(5, 12, 9, 330, 30));
		$this->addFrontSystem(16, new HeavyRailGun(5, 12, 9, 330, 30));
//		$this->addFrontSystem(new HvyBlastCannon(5, 6, 4, 300, 30));
//		$this->addFrontSystem(new HvyBlastCannon(5, 6, 4, 330, 60));
        $this->addFrontSystem(17, new Railgun(5, 9, 6, 270, 30));
        $this->addFrontSystem(18, new Railgun(5, 9, 6, 270, 30));
        $this->addFrontSystem(19, new Railgun(5, 9, 6, 330, 90));
        $this->addFrontSystem(20, new Railgun(5, 9, 6, 330, 90));
		$this->addFrontSystem(21, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(22, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(23, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(24, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(25, new OrieniFlakArray(4, 6, 3, 210, 30));
		$this->addFrontSystem(26, new OrieniFlakArray(4, 6, 3, 210, 30));
		$this->addFrontSystem(27, new OrieniFlakArray(4, 6, 3, 330, 150));
		$this->addFrontSystem(28, new OrieniFlakArray(4, 6, 3, 330, 150));

        $this->addAftSystem(29, new Thruster(5, 9, 0, 3, 2));
        $this->addAftSystem(30, new Thruster(5, 9, 0, 3, 2));
        $this->addAftSystem(31, new Thruster(5, 9, 0, 3, 2));
        $this->addAftSystem(32, new Thruster(5, 9, 0, 3, 2));
        $this->addAftSystem(33, new Thruster(5, 9, 0, 3, 2));
        $this->addAftSystem(34, new Thruster(5, 9, 0, 3, 2));
        $this->addAftSystem(35, new Thruster(5, 9, 0, 3, 2));
        $this->addAftSystem(36, new Thruster(5, 9, 0, 3, 2));
		$this->addAftSystem(37, new Bulkhead(0, 4));
		$this->addAftSystem(38, new Bulkhead(0, 4));
		$this->addAftSystem(39, new Bulkhead(0, 4));
		$this->addAftSystem(40, new Bulkhead(0, 4));
		$this->addAftSystem(41, new MedBlastCannon(4, 5, 2, 60, 300));
		$this->addAftSystem(42, new MedBlastCannon(4, 5, 2, 60, 300));
		$this->addAftSystem(43, new OrieniFlakArray(4, 6, 3, 150, 330));
		$this->addAftSystem(44, new OrieniFlakArray(4, 6, 3, 150, 330));
		$this->addAftSystem(45, new OrieniFlakArray(4, 6, 3, 30, 210));
		$this->addAftSystem(46, new OrieniFlakArray(4, 6, 3, 30, 210));

        $this->addLeftSystem(47, new Thruster(6, 12, 0, 5, 3));
        $this->addLeftSystem(48, new Thruster(6, 12, 0, 5, 3));
		$this->addLeftSystem(49, new Bulkhead(0, 4));
		$this->addLeftSystem(50, new Bulkhead(0, 4));
		$this->addLeftSystem(51, new Bulkhead(0, 4));
		$this->addLeftSystem(52, new OrieniFlakArray(4, 6, 3, 210, 330));
		$this->addLeftSystem(53, new OrieniFlakArray(4, 6, 3, 210, 330));
		$this->addLeftSystem(54, new OrieniFlakArray(4, 6, 3, 210, 330));
		$this->addLeftSystem(55, new OrieniFlakArray(4, 6, 3, 210, 330));
		$this->addLeftSystem(56, new HvyBlastCannon(5, 6, 4, 210, 360));
		$this->addLeftSystem(57, new MedBlastCannon(4, 5, 2, 210, 360));
		$this->addLeftSystem(58, new MedBlastCannon(4, 5, 2, 210, 360));
		$this->addLeftSystem(59, new MedBlastCannon(4, 5, 2, 180, 330));
		$this->addLeftSystem(60, new MedBlastCannon(4, 5, 2, 180, 330));
		$this->addLeftSystem(61, new HvyBlastCannon(5, 6, 4, 180, 330));
		$this->addLeftSystem(62, new Hangar(5, 21));
		$this->addLeftSystem(63, new Hangar(5, 21));

        $this->addRightSystem(64, new Thruster(6, 12, 0, 5, 4));
        $this->addRightSystem(65, new Thruster(6, 12, 0, 5, 4));
		$this->addRightSystem(66, new Bulkhead(0, 4));
		$this->addRightSystem(67, new Bulkhead(0, 4));
		$this->addRightSystem(68, new Bulkhead(0, 4));
		$this->addRightSystem(69, new OrieniFlakArray(4, 6, 3, 30, 150));
		$this->addRightSystem(70, new OrieniFlakArray(4, 6, 3, 30, 150));
		$this->addRightSystem(71, new OrieniFlakArray(4, 6, 3, 30, 150));
		$this->addRightSystem(72, new OrieniFlakArray(4, 6, 3, 30, 150));
		$this->addRightSystem(73, new HvyBlastCannon(5, 6, 4, 0, 150));
		$this->addRightSystem(74, new MedBlastCannon(4, 5, 2, 0, 150));
		$this->addRightSystem(75, new MedBlastCannon(4, 5, 2, 0, 150));
		$this->addRightSystem(76, new MedBlastCannon(4, 5, 2, 30, 180));
		$this->addRightSystem(77, new MedBlastCannon(4, 5, 2, 30, 180));
		$this->addRightSystem(78, new HvyBlastCannon(5, 6, 4, 30, 180));
		$this->addRightSystem(79, new Hangar(5, 21));
		$this->addRightSystem(80, new Hangar(5, 21));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(81, new Structure(7, 100));
        $this->addAftSystem(82, new Structure(6, 80));
        $this->addLeftSystem(83, new Structure(7, 120));
        $this->addRightSystem(84, new Structure(7, 120));
        $this->addPrimarySystem(86, new Structure(6, 100));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Class-S Missile Rack",
					9 => "Nuclear Torpedo",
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
					8 => "Heavy Railgun",
					11 => "Medium Blast Cannon",
					14 => "Flak Array",
					19 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Flak Array",
					11 => "Medium Blast Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					6 => "Flak Array",
					8 => "Heavy Blast Cannon",
					11 => "Medium Blast Cannon",
					14 => "Hangar",
					19 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					6 => "Flak Array",
					8 => "Heavy Blast Cannon",
					11 => "Medium Blast Cannon",
					14 => "Hangar",
					19 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
