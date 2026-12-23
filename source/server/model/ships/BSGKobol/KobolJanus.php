<?php declare(strict_types=1);
class KobolJanus extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
         $this->pointCost = 900;
         $this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolJanus";
        $this->imagePath = "img/ships/BSG/KobolJanus.png";
        $this->shipClass = "Janus Heavy Cruiser (Alpha prototype)";
 //       $this->isd = 2160;
        $this->canvasSize = 145;

		$this->unofficial = true;
	    $this->notes = 'May only boost sensors by 2.';
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 6, 5));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(4, 2));
        $this->addPrimarySystem(5, new Thruster(4, 9, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(4, 9, 0, 3, 4));
        $this->addPrimarySystem(7, new ReloadRack(4, 9));
        $this->addPrimarySystem(8, new SMissileRack(4, 6, 0, 0, 360));
        $this->addPrimarySystem(9, new SMissileRack(4, 6, 0, 0, 360));
        $this->addPrimarySystem(10, new SMissileRack(4, 6, 0, 0, 360));
        
        $this->addFrontSystem(11, new Thruster(4, 9, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(4, 9, 0, 3, 1));
		$this->addFrontSystem(13, new HvyBlastCannon(4, 6, 4, 270, 60)); 
        $this->addFrontSystem(14, new HeavyRailGun(4, 12, 9, 300, 60)); 
		$this->addFrontSystem(15, new HvyBlastCannon(4, 6, 4, 300, 90)); 
		$this->addFrontSystem(16, new GromeFlakCannon(3, 4, 2, 180, 30));
		$this->addFrontSystem(17, new GromeFlakCannon(3, 4, 2, 330, 180));
		$this->addFrontSystem(18, new Bulkhead(0, 4));
		$this->addFrontSystem(19, new Bulkhead(0, 4));

        $this->addAftSystem(20, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(21, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(22, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(23, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(24, new Bulkhead(0, 4));
        $this->addAftSystem(25, new Bulkhead(0, 4));
		$this->addAftSystem(26, new MedBlastCannon(4, 5, 2, 180, 360)); 
		$this->addAftSystem(27, new MedBlastCannon(4, 5, 2, 0, 180)); 
		$this->addAftSystem(28, new GromeFlakCannon(3, 4, 2, 120, 240)); 
		$this->addAftSystem(29, new GromeFlakCannon(3, 4, 2, 120, 240)); 
        $hyperdrive = new JumpEngine(4, 12, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addAftSystem(30, $hyperdrive);

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure( 5, 45));
        $this->addAftSystem(32, new Structure( 4, 35));
        $this->addPrimarySystem(34, new Structure( 5, 40));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Thruster",
					11 => "Class-S Missile Rack",
					13 => "Scanner",
					15 => "Engine",
					16 => "Hangar",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Heavy Railgun",
					9 => "Heavy Blast Cannon",
					11 => "Flak Cannon",
                    19 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Medium Blast Cannon",
					10 => "Flak Cannon",
					12 => "FTL Drive",
                    19 => "Structure",
					20 => "Primary",
			),
		);
		

    }
}
?>
