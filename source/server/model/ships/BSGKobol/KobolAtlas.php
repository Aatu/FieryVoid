<?php declare(strict_types=1);
class KobolAtlas extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 750;
	$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolAtlas";
        $this->imagePath = "img/ships/BSG/ColonialAtlas.png";
        $this->shipClass = "Atlas Carrier (Alpha prototype)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 170; //img has 200px per side
		$this->unofficial = true;

	    $this->notes = 'May only boost sensors by 2.';

        $this->fighters = array("normal"=>24, "superheavy"=>4);

        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 18, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(5, 18, 5, 5));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 8, 5));
		$this->addPrimarySystem(4, new Hangar(5, 32));
		$hyperdrive = new JumpEngine(4, 16, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(5, $hyperdrive);
		
        $this->addFrontSystem(6, new Thruster(4, 9, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 9, 0, 3, 1));
		$this->addFrontSystem(8, new Bulkhead(0, 4));
		$this->addFrontSystem(9, new Bulkhead(0, 4));
		$this->addFrontSystem(10, new Railgun(4, 9, 6, 270, 30));
		$this->addFrontSystem(11, new Railgun(4, 9, 6, 330, 90));
		$this->addFrontSystem(12, new GromeFlakCannon(3, 4, 2, 240, 120));
		$this->addFrontSystem(13, new GromeFlakCannon(3, 4, 2, 240, 120));

        $this->addAftSystem(14, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(3, 9, 0, 2, 2));
		$this->addAftSystem(18, new Bulkhead(0, 4));
		$this->addAftSystem(19, new Railgun(4, 9, 6, 150, 270));
		$this->addAftSystem(20, new Railgun(4, 9, 6, 90, 210));

        $this->addLeftSystem(21, new Thruster(4, 9, 0, 3, 3));
		$this->addLeftSystem(22, new Bulkhead(0, 4));
		$this->addLeftSystem(23, new MedBlastCannon(4, 5, 2, 180, 360));
		$this->addLeftSystem(24, new MedBlastCannon(4, 5, 2, 180, 360));
		$this->addLeftSystem(25, new GromeFlakCannon(3, 4, 2, 150, 360));
		$this->addLeftSystem(26, new GromeFlakCannon(3, 4, 2, 150, 360));

        $this->addRightSystem(27, new Thruster(4, 9, 0, 3, 4));
		$this->addRightSystem(28, new Bulkhead(0, 4));
		$this->addRightSystem(29, new MedBlastCannon(4, 5, 2, 0, 180));
		$this->addRightSystem(30, new MedBlastCannon(4, 5, 2, 0, 180));
		$this->addRightSystem(31, new GromeFlakCannon(3, 4, 2, 0, 210));
		$this->addRightSystem(32, new GromeFlakCannon(3, 4, 2, 0, 210));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(33, new Structure(5, 45));
        $this->addAftSystem(34, new Structure(4, 35));
        $this->addLeftSystem(35, new Structure(5, 30));
        $this->addRightSystem(36, new Structure(5, 30));
        $this->addPrimarySystem(38, new Structure(5, 50));
		
		$this->hitChart = array(
			0=> array(
					7 => "Structure",
					10 => "Scanner",
					13 => "Engine",
					15 => "Hangar",
					17 => "Reactor",
					19 => "FTL Drive",
					20 => "C&C",
			),
			1=> array(
					6 => "Thruster",
					9 => "Railgun",
					11 => "Flak Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			2=> array(
					8 => "Thruster",
					11 => "Railgun",
					19 => "Structure",
					20 => "Primary",
			),
			3=> array(
					6 => "Thruster",
					8 => "Flak Cannon",
					11 => "Medium Blast Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			4=> array(
					6 => "Thruster",
					8 => "Flak Cannon",
					11 => "Medium Blast Cannon",
					19 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
