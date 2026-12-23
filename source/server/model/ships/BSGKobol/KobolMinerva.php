<?php declare(strict_types=1);
class KobolMinerva extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1700;
	$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolMinerva";
        $this->imagePath = "img/ships/BSG/ColonialMinerva.png";
        $this->shipClass = "Minerva Battlestar (Alpha prototype)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 170; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 33;

	    $this->notes = 'May only boost sensors by 2.';

        $this->fighters = array("normal"=>24, "superheavy"=>4);

//		$this->notes = "Primary users: Colonial Fleet";
//		$this->isd = 1948;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 21;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(5, 18, 6, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 12, 5));
        $this->addPrimarySystem(4, new ReloadRack(5, 9));
        $this->addPrimarySystem(5, new SMissileRack(4, 6, 0, 0, 360));
        $this->addPrimarySystem(6, new SMissileRack(4, 6, 0, 0, 360));
        $this->addPrimarySystem(7, new EWNuclearTorpedo(4, 6, 3, 0, 360));
		$hyperdrive = new JumpEngine(4, 16, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(8, $hyperdrive);
		
        $this->addFrontSystem(9, new Thruster(4, 9, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(4, 9, 0, 3, 1));
		$this->addFrontSystem(11, new Bulkhead(0, 4));
		$this->addFrontSystem(12, new Bulkhead(0, 4));
		$this->addFrontSystem(13, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(14, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(15, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(16, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(17, new Railgun(3, 9, 6, 270, 30));
		$this->addFrontSystem(18, new Railgun(3, 9, 6, 330, 90));
		$this->addFrontSystem(19, new HeavyRailGun(3, 12, 9, 300, 30));
		$this->addFrontSystem(20, new HeavyRailGun(3, 12, 9, 330, 60));
		$this->addFrontSystem(21, new OrieniFlakArray(4, 6, 3, 210, 30));
		$this->addFrontSystem(22, new OrieniFlakArray(4, 6, 3, 330, 150));

        $this->addAftSystem(23, new Thruster(3, 9, 0, 3, 2));
        $this->addAftSystem(24, new Thruster(3, 9, 0, 3, 2));
        $this->addAftSystem(25, new Thruster(3, 9, 0, 3, 2));
        $this->addAftSystem(26, new Thruster(3, 9, 0, 3, 2));
		$this->addAftSystem(27, new Bulkhead(0, 4));
		$this->addAftSystem(28, new Bulkhead(0, 4));
		$this->addAftSystem(29, new OrieniFlakArray(4, 6, 3, 150, 330));
		$this->addAftSystem(30, new OrieniFlakArray(4, 6, 3, 30, 210));
		$this->addAftSystem(31, new MedBlastCannon(3, 5, 2, 60, 300));
		$this->addAftSystem(32, new MedBlastCannon(3, 5, 2, 60, 300));
		$this->addAftSystem(33, new MedBlastCannon(3, 5, 2, 60, 300));
		$this->addAftSystem(34, new MedBlastCannon(3, 5, 2, 60, 300));

        $this->addLeftSystem(35, new Thruster(4, 9, 0, 3, 3));
        $this->addLeftSystem(36, new Thruster(4, 9, 0, 3, 3));
		$this->addLeftSystem(37, new Bulkhead(0, 4));
		$this->addLeftSystem(38, new Bulkhead(0, 4));
		$this->addLeftSystem(39, new Bulkhead(0, 4));
		$this->addLeftSystem(40, new OrieniFlakArray(4, 6, 3, 210, 330));
		$this->addLeftSystem(41, new OrieniFlakArray(4, 6, 3, 210, 330));
		$this->addLeftSystem(42, new OrieniFlakArray(4, 6, 3, 210, 330));
		$this->addLeftSystem(43, new OrieniFlakArray(4, 6, 3, 210, 330));
		$this->addLeftSystem(44, new HvyBlastCannon(3, 6, 4, 210, 360));
		$this->addLeftSystem(45, new Hangar(4, 14));

        $this->addRightSystem(46, new Thruster(4, 9, 0, 3, 4));
        $this->addRightSystem(47, new Thruster(4, 9, 0, 3, 4));
		$this->addRightSystem(48, new Bulkhead(0, 4));
		$this->addRightSystem(49, new Bulkhead(0, 4));
		$this->addRightSystem(50, new Bulkhead(0, 4));
		$this->addRightSystem(51, new OrieniFlakArray(4, 6, 3, 30, 150));
		$this->addRightSystem(52, new OrieniFlakArray(4, 6, 3, 30, 150));
		$this->addRightSystem(53, new OrieniFlakArray(4, 6, 3, 30, 150));
		$this->addRightSystem(54, new OrieniFlakArray(4, 6, 3, 30, 150));
		$this->addRightSystem(55, new HvyBlastCannon(3, 6, 4, 0, 150));
		$this->addRightSystem(56, new Hangar(4, 14));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(57, new Structure(5, 65));
        $this->addAftSystem(58, new Structure(4, 55));
        $this->addLeftSystem(59, new Structure(5, 85));
        $this->addRightSystem(60, new Structure(5, 85));
        $this->addPrimarySystem(62, new Structure(5, 60));
		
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
					3 => "Thruster",
					6 => "Medium Blast Cannon",
					8 => "Heavy Railgun",
					10 => "Railgun",
					12 => "Flak Array",
					19 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Flak Array",
					12 => "Medium Blast Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Flak Array",
					10 => "Heavy Blast Cannon",
					12 => "Hangar",
					19 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Flak Array",
					10 => "Heavy Blast Cannon",
					12 => "Hangar",
					19 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
