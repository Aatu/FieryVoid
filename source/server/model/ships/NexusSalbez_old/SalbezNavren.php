<?php declare(strict_types=1);
class SalbezNavren extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 330;
        $this->faction = "Nexus Sal-bez Coalition (early)";
        $this->phpclass = "SalbezNavren";
        $this->imagePath = "img/ships/Nexus/salbez_zefjem3.png";
			$this->canvasSize = 115; //img has 200px per side
        $this->shipClass = "Nav-ren Prospector";
			$this->unofficial = true;
        $this->isd = 2025;
		
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
         
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 4));
        $this->addPrimarySystem(3, new Engine(3, 11, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
        $this->addPrimarySystem(5, new Thruster(3, 14, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(3, 14, 0, 3, 4));
      
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(9, new NexusIndustrialLaser(2, 6, 3, 300, 60));
        $this->addFrontSystem(10, new NexusParticleGrid(1, 3, 1, 270, 90));
        $this->addFrontSystem(11, new NexusParticleGrid(1, 3, 1, 270, 90));
		$this->addFrontSystem(12, new NexusBoltTorpedo(2, 5, 2, 300, 60));
		$this->addFrontSystem(13, new CargoBay(1, 16));
                
        $this->addAftSystem(14, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(16, new NexusIndustrialLaser(2, 6, 3, 300, 360));
        $this->addAftSystem(17, new NexusParticleGrid(1, 3, 1, 120, 300));
        $this->addAftSystem(18, new NexusParticleGrid(1, 3, 1, 60, 240));
        $this->addAftSystem(19, new NexusIndustrialLaser(2, 6, 3, 0, 60));
 		$this->addAftSystem(20, new CargoBay(1, 16));
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 3, 33));
        $this->addAftSystem(22, new Structure( 3, 33));
        $this->addPrimarySystem(24, new Structure( 3, 32));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    11 => "Thruster",
                    13 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    7 => "Industrial Laser",
					9 => "Cargo Bay",
                    10 => "Bolt Torpedo",
					12 => "Particle Grid",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Industrial Laser",
					10 => "Particle Grid",
					12 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
