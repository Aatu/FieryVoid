<?php declare(strict_types=1);
class KobolRanger extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
         $this->pointCost = 750;
		 $this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolRanger";
        $this->imagePath = "img/ships/BSG/ColonialRanger.png";
        $this->shipClass = "Ranger Missile Cruiser (Alpha prototype)";
 //       $this->isd = 2160;
        $this->canvasSize = 145;

		$this->unofficial = true;
	    $this->notes = 'May only boost sensors by 2.';
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;

        $this->turncost = 0.75;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 18, 6, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2));
        $this->addPrimarySystem(5, new Thruster(4, 9, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(4, 9, 0, 3, 4));
        $this->addPrimarySystem(7, new ReloadRack(5, 9));
        $this->addPrimarySystem(8, new SMissileRack(4, 6, 0, 0, 360));
        $this->addPrimarySystem(9, new SMissileRack(4, 6, 0, 0, 360));
        $hyperdrive = new JumpEngine(4, 12, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addAftSystem(10, $hyperdrive);
        
        $this->addFrontSystem(11, new Thruster(4, 9, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(4, 9, 0, 3, 1));
		$this->addFrontSystem(13, new Railgun(4, 9, 6, 300, 60)); 
        $this->addFrontSystem(14, new Railgun(4, 9, 6, 300, 60)); 
		$this->addFrontSystem(15, new LMissileRack(4, 6, 0, 240, 60)); 
		$this->addFrontSystem(16, new LMissileRack(4, 6, 0, 300, 120)); 
		$this->addFrontSystem(17, new GromeFlakCannon(3, 4, 2, 210, 330));
		$this->addFrontSystem(18, new GromeFlakCannon(3, 4, 2, 30, 150));
		$this->addFrontSystem(19, new LtBlastCannon(3, 4, 1, 210, 330));
		$this->addFrontSystem(20, new LtBlastCannon(3, 4, 1, 30, 150));
		$this->addFrontSystem(21, new Bulkhead(0, 4));
		$this->addFrontSystem(22, new Bulkhead(0, 4));

        $this->addAftSystem(23, new Thruster(4, 9, 0, 4, 2));
        $this->addAftSystem(24, new Thruster(4, 9, 0, 4, 2));
        $this->addAftSystem(25, new Bulkhead(0, 4));
		$this->addAftSystem(26, new LtBlastCannon(3, 4, 1, 210, 330)); 
		$this->addAftSystem(27, new LtBlastCannon(3, 4, 1, 30, 150)); 
		$this->addAftSystem(28, new GromeFlakCannon(3, 4, 2, 210, 330)); 
		$this->addAftSystem(29, new GromeFlakCannon(3, 4, 2, 30, 150)); 

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure( 4, 45));
        $this->addAftSystem(31, new Structure( 4, 35));
        $this->addPrimarySystem(33, new Structure( 4, 45));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Thruster",
					10 => "Reload Rack",
					11 => "Class-S Missile Rack",
					13 => "Scanner",
					15 => "Engine",
					16 => "Hangar",
					18 => "2:FTL Drive",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Railgun",
					8 => "Class-L Missile Rack",
					9 => "Flak Cannon",
					11 => "Light Blast Cannon",
                    19 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Light Blast Cannon",
					11 => "Flak Cannon",
                    19 => "Structure",
					20 => "Primary",
			),
		);
		

    }
}
?>
