<?php declare(strict_types=1);
class SalbezTavertez extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 400;
		$this->faction = "Nexus Sal-bez Coalition (early)";
        $this->phpclass = "SalbezTavertez";
        $this->imagePath = "img/ships/Nexus/salbez_tavertez3.png";
			$this->canvasSize = 130; //img has 200px per side
        $this->shipClass = "Ta'ver'tez Mining Cruiser";
		$this->unofficial = true;
		$this->isd = 2037;
         
        $this->fighters = array("heavy"=>6);

        $this->forwardDefense = 15;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
		$this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(3, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 14, 4, 5));
        $this->addPrimarySystem(3, new Engine(3, 18, 0, 7, 3));
		$this->addPrimarySystem(4, new Hangar(1, 8, 6));
		$this->addAftSystem(5, new Thruster(3, 18, 0, 7, 2));

        $this->addFrontSystem(6, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(2, 10, 0, 3, 1));
		$this->addFrontSystem(8, new NexusLightIndustrialLaser(2, 4, 2, 240, 360));
		$this->addFrontSystem(9, new LaserCutter(2, 6, 4, 300, 60));
		$this->addFrontSystem(10, new CargoBay(1, 16));
		$this->addFrontSystem(11, new NexusBoltTorpedo(2, 5, 2, 300, 60));
		$this->addFrontSystem(12, new NexusLightIndustrialLaser(2, 4, 3, 0, 120));
        
		$this->addLeftSystem(13, new Thruster(3, 14, 0, 4, 3));
		$this->addLeftSystem(14, new NexusIndustrialLaser(2, 6, 3, 240, 360));
		$this->addLeftSystem(15, new NexusParticleGrid(1, 3, 1, 240, 60));
		$this->addLeftSystem(16, new NexusParticleGrid(1, 3, 1, 180, 360));
		$this->addLeftSystem(17, new NexusParticleGrid(1, 3, 1, 120, 300));

		$this->addRightSystem(18, new Thruster(3, 14, 0, 4, 4));
		$this->addRightSystem(19, new NexusIndustrialLaser(2, 6, 3, 0, 120));
		$this->addRightSystem(20, new NexusParticleGrid(1, 3, 1, 300, 120));
		$this->addRightSystem(21, new NexusParticleGrid(1, 3, 1, 0, 180));
		$this->addRightSystem(22, new NexusParticleGrid(1, 3, 1, 60, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 3, 36));
        $this->addLeftSystem(24, new Structure( 3, 36));
        $this->addRightSystem(25, new Structure( 3, 36));
        $this->addPrimarySystem(27, new Structure( 3, 36));
		
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    11 => "2:Thruster",
					13 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					6 => "Laser Cutter",
					8 => "Bolt Torpedo",
					10 => "Light Industrial Laser",
					12 => "Cargo Bay",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
					7 => "Industrial Laser",
					9 => "Particle Grid",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    5 => "Thruster",
					7 => "Industrial Laser",
					9 => "Particle Grid",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>