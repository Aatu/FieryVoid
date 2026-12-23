<?php declare(strict_types=1);
class MakarIkrunRefit extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 500;
        $this->faction = "Nexus Makar Federation";
        $this->phpclass = "MakarIkrunRefit"; //2026-12-20: was "MakarIkrun" (the early faction's class - so the game built that one, without the RAM Launchers)
        $this->imagePath = "img/ships/Nexus/makar_niskan2.png";
		$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Ikrun Assault Cruiser (2111)";
			$this->variantOf = "Niskan Half Cruiser (2109)";
			$this->occurence = "uncommon";
		$this->unofficial = true;
        $this->isd = 2111;

        $this->fighters = array("assault shuttles"=>8, "Breaching Pods"=>2);

        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
         
        $this->addPrimarySystem(0, new Reactor(4, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 18, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 16, 5, 6));
        $this->addPrimarySystem(3, new Hangar(2, 8, 4));
        $this->addPrimarySystem(4, new Engine(4, 20, 0, 8, 3));
        $this->addPrimarySystem(5, new Thruster(3, 15, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 15, 0, 4, 4));
      
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(9, new NexusLightXRayLaser(2, 3, 1, 270, 90));
		$this->addFrontSystem(10, new NexusRAMLauncher(3, 8, 4, 300, 60));
		$this->addFrontSystem(11, new Hangar(2, 4, 4));
		$this->addFrontSystem(12, new NexusRAMLauncher(3, 8, 4, 300, 60));
                
        $this->addAftSystem(13, new Thruster(3, 15, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(3, 15, 0, 4, 2));
		$this->addAftSystem(15, new CargoBay(3, 10));
		$this->addAftSystem(16, new NexusLightXRayLaser(2, 3, 1, 180, 360));
		$this->addAftSystem(17, new NexusXRayLaser(3, 5, 2, 180, 300));
		$this->addAftSystem(18, new NexusXRayLaser(3, 5, 2, 60, 180));
		$this->addAftSystem(19, new NexusLightXRayLaser(2, 3, 1, 0, 180));
		$this->addAftSystem(20, new CargoBay(3, 10));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 50));
        $this->addAftSystem(22, new Structure( 4, 40));
        $this->addPrimarySystem(24, new Structure( 5, 48));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    11 => "Thruster",
					12 => "Hangar",
                    15 => "Scanner",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    6 => "RAM Launcher",
                    8 => "Light X-Ray Laser",
					10 => "Hangar",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    5 => "Thruster",
					7 => "Cargo Bay",
                    9 => "Light X-Ray Laser",
					11 => "X-Ray Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
