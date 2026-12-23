<?php declare(strict_types=1);
class KobolValkyrie extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 900;
		$this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolValkyrie";
        $this->imagePath = "img/ships/BSG/ColonialOdin.png";
        $this->shipClass = "Valkyrie Battlestar (Alpha prototype)";
        $this->fighters = array("normal" => 12, "superheavy" => 2);
 //       $this->isd = 2238;
        $this->canvasSize = 145;

		$this->unofficial = true;
	    $this->notes = 'May only boost sensors by 2.';
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        
        $this->iniativebonus = 0;

        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(5, 9, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new ReloadRack(5, 9));
        $this->addPrimarySystem(5, new SMissileRack(5, 6, 0, 0, 360));
        $this->addPrimarySystem(6, new SMissileRack(5, 6, 0, 0, 360));
		$hyperdrive = new JumpEngine(4, 16, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(7, $hyperdrive);

        $this->addFrontSystem(8, new Railgun(4, 9, 6, 330, 30));
		$this->addFrontSystem(9, new MedBlastCannon(4, 5, 2, 240, 120));
		$this->addFrontSystem(10, new MedBlastCannon(4, 5, 2, 240, 120));
        $this->addFrontSystem(11, new LightRailGun(4, 6, 3, 300, 60));        
        $this->addFrontSystem(12, new LightRailGun(4, 6, 3, 300, 60));     
		$this->addFrontSystem(13, new GromeFlakCannon(4, 4, 2, 210, 30));
		$this->addFrontSystem(14, new GromeFlakCannon(4, 4, 2, 330, 150));
		$this->addFrontSystem(15, new Bulkhead(0, 4));
        $this->addFrontSystem(16, new Bulkhead(0, 4));
        $this->addFrontSystem(17, new Thruster(4, 9, 0, 3, 1));
        $this->addFrontSystem(18, new Thruster(4, 9, 0, 3, 1));

        $this->addAftSystem(19, new Thruster(4, 9, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(4, 9, 0, 3, 2));
        $this->addAftSystem(21, new Thruster(4, 9, 0, 3, 2));
        $this->addAftSystem(22, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(23, new Bulkhead(0, 4));
		$this->addAftSystem(24, new Bulkhead(0, 4));
		$this->addAftSystem(25, new MedBlastCannon(4, 5, 2, 180, 330));
		$this->addAftSystem(26, new MedBlastCannon(4, 5, 2, 30, 180));
		$this->addAftSystem(27, new GromeFlakCannon(4, 4, 2, 60, 300));

		$this->addLeftSystem(28, new MedBlastCannon(4, 5, 2, 210, 360));
		$this->addLeftSystem(29, new MedBlastCannon(4, 5, 2, 210, 360));
		$this->addLeftSystem(30, new GromeFlakCannon(4, 4, 2, 210, 330));
		$this->addLeftSystem(31, new GromeFlakCannon(4, 4, 2, 210, 330));
		$this->addLeftSystem(32, new Bulkhead(0, 4));
        $this->addLeftSystem(33, new Bulkhead(0, 4));
        $this->addLeftSystem(34, new Thruster(4, 9, 0, 3, 3));
		$this->addLeftSystem(35, new Hangar(5, 8));

		$this->addRightSystem(36, new MedBlastCannon(4, 5, 2, 0, 150));
		$this->addRightSystem(37, new MedBlastCannon(4, 5, 2, 0, 150));
		$this->addRightSystem(38, new GromeFlakCannon(4, 4, 2, 30, 150));
		$this->addRightSystem(39, new GromeFlakCannon(4, 4, 2, 30, 150));
		$this->addRightSystem(40, new Bulkhead(0, 4));
        $this->addRightSystem(41, new Bulkhead(0, 4));
        $this->addRightSystem(42, new Thruster(4, 9, 0, 3, 4));
		$this->addRightSystem(43, new Hangar(5, 8));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(44, new Structure( 5, 50));
        $this->addAftSystem(45, new Structure(5, 45));
        $this->addLeftSystem(46, new Structure( 5, 70));
        $this->addRightSystem(47, new Structure( 5, 70));
        $this->addPrimarySystem(49, new Structure( 5, 50));
    
            $this->hitChart = array(
        		0=> array(
        				6 => "Structure",
						8 => "Class-S Missile Rack",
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
						8 => "Light Railgun",
        				10 => "Medium Blast Cannon",
						12 => "Flak Cannon",
        				19 => "Structure",
        				20 => "Primary",
        		),
			2=> array(
					8 => "Thruster",
					9 => "Flak Cannon",
					12 => "Medium Blast Cannon",
					19 => "Structure",
					20 => "Primary",
				),
        		3=> array(
        				4 => "Thruster",
        				6 => "Medium Blast Cannon",
                        9 => "Flak Cannon",
						11 => "Hangar",
        				19 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				6 => "Medium Blast Cannon",
                        9 => "Flak Cannon",
						11 => "Hangar",
        				19 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}

?>
