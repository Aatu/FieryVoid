<?php declare(strict_types=1);
class zealotBGC extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 725;
		$this->faction = "Great Crusade Orieni Imperium";
        $this->phpclass = "zealotBGC";
        $this->imagePath = "img/ships/GCzealot.png";
		$this->canvasSize = 165; //img has 200px per side
        $this->shipClass = "Zealot Cruiser (Beta)";
        	$this->variantOf = "Zealot Cruiser";
			$this->occurence = "common";
		$this->unofficial = true;
		$this->isd = 2238;
         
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
		$this->addFrontSystem(9, new GaussRifle(3, 8, 4, 300, 60));
		$this->addFrontSystem(10, new GaussRifle(3, 8, 4, 300, 60));
		$this->addFrontSystem(11, new GaussRifle(3, 8, 4, 300, 60));
        $this->addFrontSystem(12, new ImpRapidGatling(2, 4, 2, 240, 360));
        $this->addFrontSystem(13, new ImpRapidGatling(2, 4, 2, 0, 120));
        
		$this->addLeftSystem(14, new Thruster(3, 15, 0, 6, 3));
        $this->addLeftSystem(15, new LightLaser(2, 4, 3, 120, 300));
        $this->addLeftSystem(16, new LightLaserLance(2, 6, 5, 240, 360));
        $this->addLeftSystem(17, new ImpRapidGatling(2, 4, 2, 180, 300));
        $this->addLeftSystem(18, new ImpRapidGatling(2, 4, 2, 300, 60));
		
		$this->addRightSystem(19, new Thruster(3, 15, 0, 6, 4));
        $this->addRightSystem(20, new LightLaser(2, 4, 3, 60, 240));
        $this->addRightSystem(21, new LightLaserLance(2, 6, 5, 0, 120));
        $this->addRightSystem(22, new ImpRapidGatling(2, 4, 2, 60, 180));
        $this->addRightSystem(23, new ImpRapidGatling(2, 4, 2, 300, 60));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 5, 40));
        $this->addLeftSystem(25, new Structure( 4, 40));
        $this->addRightSystem(26, new Structure( 4, 40));
        $this->addPrimarySystem(28, new Structure( 6, 40));
		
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
					7 => "Gauss Rifle",
					9 => "Improved Gatling Railgun",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					6 => "Light Laser",
					8 => "Light Laser Lance",
					10 => "Improved Gatling Railgun",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    4 => "Thruster",
					6 => "Light Laser",
					8 => "Light Laser Lance",
					10 => "Improved Gatling Railgun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>