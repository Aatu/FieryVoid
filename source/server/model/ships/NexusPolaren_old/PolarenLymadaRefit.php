<?php declare(strict_types=1);
class PolarenLymadaRefit extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 475;
		$this->faction = "Nexus Polaren Confederacy (early)";
        $this->phpclass = "PolarenLymadaRefit";
        $this->imagePath = "img/ships/Nexus/polarenLymada.png";
			$this->canvasSize = 165; //img has 200px per side
        $this->shipClass = "Lymada Salvage Cruiser (refit)";
			$this->variantOf = "Lymada Salvage Cruiser";
			$this->occurence = "common";
		$this->limited = 10;
		$this->unofficial = true;
		$this->isd = 2121;
         
        $this->fighters = array("Breaching Pods"=>2); 
		
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
		$this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 5));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(2, 4, 4));
		$this->addAftSystem(5, New JumpEngine(3, 12, 6, 36));
		$this->addAftSystem(6, new Thruster(2, 15, 0, 4, 2));
		$this->addAftSystem(7, new Thruster(2, 15, 0, 4, 2));

        $this->addFrontSystem(8, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(2, 10, 0, 3, 1));
		$this->addFrontSystem(10, new DockingCollar(2, 10));
		$this->addFrontSystem(11, new DockingCollar(2, 10));
		$this->addFrontSystem(12, new DockingCollar(2, 10));
		$this->addFrontSystem(13, new DockingCollar(2, 10));
		$this->addFrontSystem(14, new Maser(2, 6, 3, 240, 60));
		$this->addFrontSystem(15, new Maser(2, 6, 3, 300, 120));
        
		$this->addLeftSystem(16, new Thruster(2, 15, 0, 4, 3));
		$this->addLeftSystem(17, new NexusHeavyMaser(3, 7, 4, 240, 360));
		$this->addLeftSystem(18, new Maser(2, 6, 3, 240, 60));
		$this->addLeftSystem(19, new NexusSandCaster(1, 4, 2, 180, 360));
		$this->addLeftSystem(20, new Maser(2, 6, 3, 180, 360));
		$this->addLeftSystem(21, new LtBlastCannon(2, 4, 1, 180, 360));
		
		$this->addRightSystem(22, new Thruster(2, 15, 0, 4, 4));
		$this->addRightSystem(23, new NexusHeavyMaser(3, 7, 4, 0, 120));
		$this->addRightSystem(24, new Maser(2, 6, 3, 300, 120));
		$this->addRightSystem(25, new NexusSandCaster(1, 4, 2, 0, 180));
		$this->addRightSystem(26, new Maser(2, 6, 3, 0, 180));
		$this->addRightSystem(27, new LtBlastCannon(2, 4, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure( 3, 36));
        $this->addLeftSystem(29, new Structure( 3, 36));
        $this->addRightSystem(30, new Structure( 3, 36));
        $this->addPrimarySystem(32, new Structure( 3, 36));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "2:Jump Engine",
                    12 => "2:Thruster",
					14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					6 => "Maser",
					12 => "LCV Rail",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
					7 => "Heavy Maser",
					9 => "Maser",
					10 => "Light Blast Cannon",
					11 => "Sand Caster",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    5 => "Thruster",
					7 => "Heavy Maser",
					9 => "Maser",
					10 => "Light Blast Cannon",
					11 => "Sand Caster",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>