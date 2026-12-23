<?php declare(strict_types=1);
class SalbezBevtun extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 575;
		$this->faction = "Nexus Sal-bez Coalition (early)";
        $this->phpclass = "SalbezBevtun";
        $this->imagePath = "img/ships/Nexus/salbez_bevtun3.png";
        $this->shipClass = "Bev'tun Long-Range Miner (2029)";
			$this->variantOf = "Av'rtz Explorer";
			$this->occurence = "common";
//        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 10;

        $this->fighters = array("normal"=>12);

        $this->Enormous = true;
		$this->isd = 2029;
        
        $this->forwardDefense = 17;
        $this->sideDefense = 19;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;

   		$this->enhancementOptionsEnabled[] = 'ELT_MRN'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MRN'; //To enable extra Marines enhancement
        
        $this->addPrimarySystem(0, new Reactor(3, 24, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 16, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(3, 25, 6, 6));
        $this->addPrimarySystem(3, new Engine(3, 18, 0, 8, 4));
		$this->addPrimarySystem(4, new Hangar(2, 18, 6));
		$this->addPrimarySystem(5, new CargoBay(2, 20));
		
        $this->addFrontSystem(6, new Thruster(2, 15, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(2, 15, 0, 4, 1));
		$this->addFrontSystem(8, new NexusIndustrialLaser(2, 6, 3, 300, 60));
		$this->addFrontSystem(9, new NexusIndustrialLaser(2, 6, 3, 300, 60));
		$this->addFrontSystem(10, new NexusParticleGrid(1, 3, 1, 240, 60));
		$this->addFrontSystem(11, new NexusParticleGrid(1, 3, 1, 300, 120));
		$this->addFrontSystem(12, new CargoBay(2, 30));
		$this->addFrontSystem(13, new CargoBay(2, 30));

        $this->addAftSystem(14, new Thruster(2, 16, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(2, 16, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(2, 16, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(2, 16, 0, 2, 2));
		$this->addAftSystem(18, new NexusIndustrialLaser(2, 6, 3, 120, 240));
		$this->addAftSystem(19, new NexusIndustrialLaser(2, 6, 3, 120, 240));
		$this->addAftSystem(20, new CargoBay(2, 50));
		$this->addAftSystem(21, new JumpEngine(3, 20, 5, 50));

        $this->addLeftSystem(22, new NexusIndustrialLaser(2, 6, 3, 240, 360));
		$this->addLeftSystem(23, new NexusParticleGrid(1, 3, 1, 180, 360));
		$this->addLeftSystem(24, new NexusParticleGrid(1, 3, 1, 180, 360));
		$this->addLeftSystem(25, new NexusParticleGrid(1, 3, 1, 180, 360));
        $this->addLeftSystem(26, new Thruster(2, 20, 0, 4, 3));
		$this->addLeftSystem(27, new GrapplingClaw(2, 0, 0, 300, 0, 8, false));
		$this->addLeftSystem(28, new CargoBay(2, 30));

        $this->addRightSystem(29, new NexusIndustrialLaser(2, 6, 3, 0, 120));
		$this->addRightSystem(30, new NexusParticleGrid(1, 3, 1, 0, 180));
		$this->addRightSystem(31, new NexusParticleGrid(1, 3, 1, 0, 180));
		$this->addRightSystem(32, new NexusParticleGrid(1, 3, 1, 0, 180));
        $this->addRightSystem(33, new Thruster(2, 20, 0, 4, 4));
		$this->addRightSystem(34, new GrapplingClaw(2, 0, 0, 0, 60, 8, false));
		$this->addRightSystem(35, new CargoBay(2, 30));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(36, new Structure(3, 60));
        $this->addAftSystem(37, new Structure(3, 60));
        $this->addLeftSystem(38, new Structure(3, 80));
        $this->addRightSystem(39, new Structure(3, 80));
        $this->addPrimarySystem(41, new Structure(3, 75));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					11 => "Cargo Bay",
					13 => "ELINT Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Industrial Laser",
					8 => "Particle Grid",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Industrial Laser",
					9 => "Cargo Bay",
					11 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Industrial Laser",
					9 => "Particle Grid",
					10 => "Grappling Claw",
					12 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Industrial Laser",
					9 => "Particle Grid",
					10 => "Grappling Claw",
					12 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
