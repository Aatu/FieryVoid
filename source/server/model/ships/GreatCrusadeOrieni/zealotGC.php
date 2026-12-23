<?php declare(strict_types=1);
class zealotGC extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 625;
		$this->faction = "Great Crusade Orieni Imperium";
        $this->phpclass = "zealotGC";
        $this->imagePath = "img/ships/GCzealot.png";
		$this->canvasSize = 165; //img has 200px per side
        $this->shipClass = "Zealot Cruiser";
		$this->unofficial = true;
		$this->isd = 2050;
         
        $this->forwardDefense = 15;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 3;
		$this->iniativebonus = 10;
         
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 15, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(2, 2, 2));
		$this->addPrimarySystem(5, new JumpEngine(5, 10, 5, 36));
		$this->addPrimarySystem(6, new Thruster(5, 21, 0, 12, 2));

        $this->addFrontSystem(7, new Thruster(3, 13, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(3, 13, 0, 4, 1));
		$this->addFrontSystem(9, new GaussCannon(3, 10, 4, 300, 60));
		$this->addFrontSystem(10, new GaussCannon(3, 10, 4, 300, 60));
		$this->addFrontSystem(11, new GaussCannon(3, 10, 4, 300, 60));
        $this->addFrontSystem(12, new ImpRapidGatling(2, 4, 2, 240, 360));
        $this->addFrontSystem(13, new ImpRapidGatling(2, 4, 2, 0, 120));
        
		$this->addLeftSystem(14, new Thruster(3, 15, 0, 6, 3));
        $this->addLeftSystem(15, new LightLaser(2, 4, 3, 120, 300));
        $this->addLeftSystem(16, new LightLaser(2, 4, 3, 240, 360));
        $this->addLeftSystem(17, new LightLaser(2, 4, 3, 240, 360));
        $this->addLeftSystem(18, new ImpRapidGatling(2, 4, 2, 180, 300));
        $this->addLeftSystem(19, new ImpRapidGatling(2, 4, 2, 300, 60));
		
		$this->addRightSystem(20, new Thruster(3, 15, 0, 6, 4));
        $this->addRightSystem(21, new LightLaser(2, 4, 3, 60, 240));
        $this->addRightSystem(22, new LightLaser(2, 4, 3, 0, 120));
        $this->addRightSystem(23, new LightLaser(2, 4, 3, 0, 120));
        $this->addRightSystem(24, new ImpRapidGatling(2, 4, 2, 60, 180));
        $this->addRightSystem(25, new ImpRapidGatling(2, 4, 2, 300, 60));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 4, 40));
        $this->addLeftSystem(27, new Structure( 4, 40));
        $this->addRightSystem(28, new Structure( 4, 40));
        $this->addPrimarySystem(30, new Structure( 5, 40));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    9 => "Jump Engine",
                    12 => "Thruster",
					14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					7 => "Gauss Cannon",
					9 => "Improved Gatling Railgun",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					8 => "Light Laser",
					10 => "Improved Gatling Railgun",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    4 => "Thruster",
					8 => "Light Laser",
					10 => "Improved Gatling Railgun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>