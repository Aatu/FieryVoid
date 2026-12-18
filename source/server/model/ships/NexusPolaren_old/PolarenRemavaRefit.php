<?php declare(strict_types=1);
class PolarenRemavaRefit extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 550;
		$this->faction = "Nexus Polaren Confederacy (early)";
        $this->phpclass = "PolarenRemavaRefit";
        $this->imagePath = "img/ships/Nexus/polarenRemava.png";
			$this->canvasSize = 165; //img has 200px per side
        $this->shipClass = "Remava Medium Cruiser (refit)";
			$this->variantOf = "Remava Medium Cruiser";
			$this->occurence = "common";
		$this->unofficial = true;
		$this->isd = 2119;
         
        $this->fighters = array("Breaching Pods"=>2); 
		
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
		$this->iniativebonus = 0;
         
        $this->addPrimarySystem(new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(new Engine(4, 16, 0, 8, 3));
		$this->addPrimarySystem(new Hangar(2, 4, 4));
		$this->addAftSystem(new Thruster(2, 15, 0, 4, 2));
		$this->addAftSystem(new Thruster(2, 15, 0, 4, 2));

        $this->addFrontSystem(new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(new Thruster(2, 10, 0, 3, 1));
		$this->addFrontSystem(new Maser(2, 6, 3, 240, 60));
		$this->addFrontSystem(new StunBeam(2, 6, 5, 240, 360));
		$this->addFrontSystem(new NexusHeavyMaser(3, 7, 4, 300, 60));
		$this->addFrontSystem(new StunBeam(2, 6, 5, 0, 120));
		$this->addFrontSystem(new Maser(2, 6, 3, 300, 120));
        
		$this->addLeftSystem(new Thruster(2, 15, 0, 4, 3));
		$this->addLeftSystem(new NexusHeavyMaser(3, 7, 4, 240, 360));
		$this->addLeftSystem(new Maser(2, 6, 3, 240, 60));
		$this->addLeftSystem(new NexusSandCaster(1, 4, 2, 180, 360));
		$this->addLeftSystem(new Maser(2, 6, 3, 180, 360));
		$this->addLeftSystem(new LtBlastCannon(2, 4, 1, 180, 360));
		$this->addLeftSystem(new NexusRailgunAccelerator(3, 8, 6, 300, 360));
		
		$this->addRightSystem(new Thruster(2, 15, 0, 4, 4));
		$this->addRightSystem(new NexusHeavyMaser(3, 7, 4, 0, 120));
		$this->addRightSystem(new Maser(2, 6, 3, 300, 120));
		$this->addRightSystem(new NexusSandCaster(1, 4, 2, 0, 180));
		$this->addRightSystem(new Maser(2, 6, 3, 0, 180));
		$this->addRightSystem(new LtBlastCannon(2, 4, 1, 0, 180));
		$this->addRightSystem(new NexusRailgunAccelerator(3, 8, 6, 0, 60));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 4, 36));
        $this->addLeftSystem(new Structure( 4, 36));
        $this->addRightSystem(new Structure( 4, 36));
        $this->addPrimarySystem(new Structure( 4, 36));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "2:Thruster",
					13 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					6 => "Heavy Maser",
					8 => "Stun Beam",
					10 => "Maser",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
					5 => "Railgun Accelerator",
					7 => "Heavy Maser",
					9 => "Maser",
					10 => "Light Blast Cannon",
					11 => "Sand Caster",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    3 => "Thruster",
					5 => "Railgun Accelerator",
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