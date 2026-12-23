<?php declare(strict_types=1);
class KobolBerserk extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 850;
	$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolBerserk";
        $this->imagePath = "img/ships/BSG/ColonialBerserk.png";
        $this->shipClass = "Berserk Carrier (Alpha prototype)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 140; //img has 140px per side
//		$this->unlimited 
		$this->unofficial = true;

	    $this->notes = 'May only boost sensors by 2.';

        $this->fighters = array("normal"=>12, "superheavy"=>2);

        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 9, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 15));
		$hyperdrive = new JumpEngine(4, 12, 4, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(5, $hyperdrive);

        $this->addFrontSystem(6, new Thruster(4, 9, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 9, 0, 3, 1));
		$this->addFrontSystem(8, new GromeFlakCannon(3, 4, 2, 300, 60));

        $this->addAftSystem(9, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(10, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(11, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(12, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(13, new GromeFlakCannon(3, 4, 2, 120, 240));

        $this->addLeftSystem(14, new Thruster(4, 9, 0, 3, 3));
        $this->addLeftSystem(15, new GromeFlakCannon(3, 4, 2, 210, 330));
        $this->addLeftSystem(16, new GromeFlakCannon(3, 4, 2, 210, 330));
        $this->addLeftSystem(17, new GromeFlakCannon(3, 4, 2, 210, 330));
        $this->addLeftSystem(18, new GromeFlakCannon(3, 4, 2, 210, 330));
        $this->addLeftSystem(19, new GromeFlakCannon(3, 4, 2, 210, 330));
        $this->addLeftSystem(20, new MedBlastCannon(4, 5, 2, 210, 330));
        $this->addLeftSystem(21, new MedBlastCannon(4, 5, 2, 210, 330));
        $this->addLeftSystem(22, new MedBlastCannon(4, 5, 2, 210, 330));

        $this->addRightSystem(23, new Thruster(4, 9, 0, 3, 4));
        $this->addRightSystem(24, new GromeFlakCannon(3, 4, 2, 30, 150));
        $this->addRightSystem(25, new GromeFlakCannon(3, 4, 2, 30, 150));
        $this->addRightSystem(26, new GromeFlakCannon(3, 4, 2, 30, 150));
        $this->addRightSystem(27, new GromeFlakCannon(3, 4, 2, 30, 150));
        $this->addRightSystem(28, new GromeFlakCannon(3, 4, 2, 30, 150));
        $this->addRightSystem(29, new MedBlastCannon(4, 5, 2, 30, 150));
        $this->addRightSystem(30, new MedBlastCannon(4, 5, 2, 30, 150));
        $this->addRightSystem(31, new MedBlastCannon(4, 5, 2, 30, 150));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(32, new Structure(4, 40));
        $this->addAftSystem(33, new Structure(4, 30));
        $this->addLeftSystem(34, new Structure(4, 35));
        $this->addRightSystem(35, new Structure(4, 35));
        $this->addPrimarySystem(37, new Structure(3, 40));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Scanner",
					12 => "Engine",
					14 => "Hangar",
					16 => "Reactor",
					18 => "FTL Drive",
					20 => "C&C",
			),
			1=> array(
					8 => "Thruster",
					10 => "Flak Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			2=> array(
                    8 => "Thruster",
					10 => "Flak Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Flak Cannon",
                    11 => "Medium Blast Cannon",
					19 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Flak Cannon",
                    11 => "Medium Blast Cannon",
					19 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>