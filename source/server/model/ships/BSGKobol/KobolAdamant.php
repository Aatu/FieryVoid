<?php declare(strict_types=1);
class KobolAdamant extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
         $this->pointCost = 650;
         $this->faction = "12 Colonies of Kobol";
        $this->phpclass = "KobolAdamant";
        $this->imagePath = "img/ships/BSG/ColonialAdamant.png";
        $this->shipClass = "Adamant Frigate (Alpha prototype)";
        $this->fighters = array("normal" => 12, "superheavy" => 2);
 //       $this->isd = 2160;
        $this->canvasSize = 145;

		$this->unofficial = true;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 9, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 15));
        $this->addPrimarySystem(5, new Thruster(3, 9, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(3, 9, 0, 3, 4));
        $this->addPrimarySystem(7, new ReloadRack(4, 9));
        $this->addPrimarySystem(8, new SMissileRack(4, 6, 0, 0, 360));
        $hyperdrive = new JumpEngine(4, 12, 6, 20);
			$hyperdrive->displayName = 'FTL Drive';
			$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
			$this->addPrimarySystem(9, $hyperdrive);
        
        $this->addFrontSystem(10, new Thruster(3, 9, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(3, 9, 0, 3, 1));
		$this->addFrontSystem(12, new LightRailGun(3, 6, 3, 210, 360));
		$this->addFrontSystem(13, new LightRailGun(3, 6, 3, 210, 360)); 
        $this->addFrontSystem(14, new LightRailGun(3, 6, 3, 0, 150)); 
		$this->addFrontSystem(15, new LightRailGun(3, 6, 3, 0, 150)); 
		$this->addFrontSystem(16, new GromeFlakCannon(3, 4, 2, 270, 30));
		$this->addFrontSystem(17, new GromeFlakCannon(3, 4, 2, 330, 90));
		$this->addFrontSystem(18, new Bulkhead(0, 4));
		$this->addFrontSystem(19, new Bulkhead(0, 4));

        $this->addAftSystem(20, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(21, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(22, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(23, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(24, new Bulkhead(0, 4));
        $this->addAftSystem(25, new Bulkhead(0, 4));
		$this->addAftSystem(26, new LightRailGun(3, 6, 3, 180, 330)); 
		$this->addAftSystem(27, new LightRailGun(3, 6, 3, 180, 330)); 
		$this->addAftSystem(28, new LightRailGun(3, 6, 3, 30, 180)); 
		$this->addAftSystem(29, new LightRailGun(3, 6, 3, 30, 180)); 
		$this->addAftSystem(30, new GromeFlakCannon(3, 4, 2, 150, 270)); 
		$this->addAftSystem(31, new GromeFlakCannon(3, 4, 2, 90, 210)); 

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(32, new Structure( 4, 40));
        $this->addAftSystem(33, new Structure( 3, 30));
        $this->addPrimarySystem(35, new Structure( 4, 40));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Thruster",
					10 => "Scanner",
					12 => "Engine",
					14 => "Hangar",
					16 => "Reactor",
					18 => "FTL Drive",
					20 => "C&C",
			),
			1=> array(
					6 => "Thruster",
					10 => "Light Railgun",
					12 => "Flak Cannon",
                    19 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					10 => "Light Railgun",
					12 => "Flak Cannon",
                    19 => "Structure",
					20 => "Primary",
			),
		);
		

    }
}
?>
