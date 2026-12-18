<?php declare(strict_types=1);
class PolarenColonyJumpshipRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 725;
		$this->faction = "Nexus Polaren Confederacy (early)";
        $this->phpclass = "PolarenColonyJumpshipRefit";
        $this->imagePath = "img/ships/Nexus/polarenColonyJumpship2.png";
			$this->canvasSize = 190; //img has 200px per side
        $this->shipClass = "Mathevin Colony Jumpship (refit)";
			$this->variantOf = "Mathevin Colony Jumpship";
			$this->occurence = "common";
		$this->limited = 10;
		$this->unofficial = true;
        $this->Enormous = true;
		$this->isd = 2121;
         
        $this->fighters = array("Breaching Pods"=>4);     
		
        $this->forwardDefense = 17;
        $this->sideDefense = 19;
        
        $this->turncost = 1.66;
        $this->turndelaycost = 1.66;
        $this->accelcost = 6;
        $this->rollcost = 3;
        $this->pivotcost = 5;
		$this->iniativebonus = -4;
         
        $this->addPrimarySystem(new Reactor(4, 35, 0, 0));
        $this->addPrimarySystem(new CnC(4, 28, 0, 0));
//		$this->addPrimarySystem(new FlagBridge(4, 28, 0, 1, 'Polaren Command Bonus', 60,  true, true, true, false, array("Nexus Polaren Confederacy (early)", "Nexus Polaren Confederacy (early)")));
        $this->addPrimarySystem(new ELINTScanner(3, 25, 7, 10));
		$this->addPrimarySystem(new Hangar(2, 10, 8));
		$this->addPrimarySystem(New JumpEngine(2, 30, 9, 50));

        $this->addFrontSystem(new Thruster(2, 20, 0, 4, 1));
        $this->addFrontSystem(new Thruster(2, 20, 0, 4, 1));
		$this->addFrontSystem(new LtBlastCannon(2, 4, 1, 240, 60));
		$this->addFrontSystem(new NexusHeavyMaser(3, 7, 4, 240, 360));
		$this->addFrontSystem(new NexusHeavyMaser(3, 7, 4, 0, 120));
		$this->addFrontSystem(new LtBlastCannon(2, 4, 1, 300, 120));
        $this->addFrontSystem(new NexusPolarenLCVController(5, 10, 5, 1));

        $this->addAftSystem(new Engine(3, 30, 0, 16, 5));
		$this->addAftSystem(new Thruster(2, 24, 0, 5, 2));
		$this->addAftSystem(new Thruster(2, 24, 0, 6, 2));
		$this->addAftSystem(new Thruster(2, 24, 0, 5, 2));
		$this->addAftSystem(new LtBlastCannon(2, 4, 1, 120, 300));
		$this->addAftSystem(new NexusHeavyMaser(3, 7, 4, 180, 300));
		$this->addAftSystem(new NexusHeavyMaser(3, 7, 4, 60, 180));
		$this->addAftSystem(new LtBlastCannon(2, 4, 1, 60, 240));
		$this->addAftSystem(new CargoBay(2, 35));
		$this->addAftSystem(new CargoBay(2, 35));
        
		$this->addLeftSystem(new Thruster(2, 20, 0, 8, 3));
		$this->addLeftSystem(new Maser(1, 6, 3, 180, 360));
		$this->addLeftSystem(new Maser(1, 6, 3, 180, 360));
		$this->addLeftSystem(new Maser(1, 6, 3, 180, 360));
		$this->addLeftSystem(new NexusSandCaster(1, 4, 2, 180, 360));
		$this->addLeftSystem(new NexusSandCaster(1, 4, 2, 180, 360));
		$this->addLeftSystem(new NexusRailgunAccelerator(3, 8, 6, 300, 360));
		$this->addLeftSystem(new DockingCollar(2, 10));
		$this->addLeftSystem(new DockingCollar(2, 10));
		$this->addLeftSystem(new DockingCollar(2, 10));
		
		$this->addRightSystem(new Thruster(2, 20, 0, 8, 4));
		$this->addRightSystem(new Maser(1, 6, 3, 0, 180));
		$this->addRightSystem(new Maser(1, 6, 3, 0, 180));
		$this->addRightSystem(new Maser(1, 6, 3, 0, 180));
		$this->addRightSystem(new NexusSandCaster(1, 4, 2, 0, 180));
		$this->addRightSystem(new NexusSandCaster(1, 4, 2, 0, 180));
		$this->addRightSystem(new NexusRailgunAccelerator(3, 8, 6, 0, 60));
		$this->addRightSystem(new DockingCollar(2, 10));
		$this->addRightSystem(new DockingCollar(2, 10));
		$this->addRightSystem(new DockingCollar(2, 10));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 6, 82));
        $this->addAftSystem(new Structure( 3, 72));
        $this->addLeftSystem(new Structure( 3, 90));
        $this->addRightSystem(new Structure( 3, 90));
        $this->addPrimarySystem(new Structure( 3, 82));
		
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
					12 => "Jump Engine",
					15 => "ELINT Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					6 => "Polaren LCV Controller",
					8 => "Heavy Maser",
					10 => "Light Blast Cannon",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    5 => "Thruster",
                    8 => "Cargo Bay",
					10 => "Engine",
                    11 => "Light Blast Cannon",
                    12 => "Heavy Maser",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
					5 => "Maser",
					6 => "Sand Caster",
					8 => "Railgun Accelerator",
					11 => "LCV Rail",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    3 => "Thruster",
					5 => "Maser",
					6 => "Sand Caster",
					8 => "Railgun Accelerator",
					11 => "LCV Rail",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>