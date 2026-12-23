<?php declare(strict_types=1);
class Deliverer extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 480;
        $this->faction = "Deneth Tribes";
        $this->phpclass = "deliverer";
        $this->imagePath = "img/ships/DenethDeliverer.png";
		$this->canvasSize = 200;
        $this->shipClass = "Deliverer Strike Carrier";
        $this->shipSizeClass = 3;
		$this->fighters = array("LCVs" => 4);        

        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        //$this->limited = 10;
	//$this->occurence = "rare";
	$this->isd = 2226;
	//$this->unofficial = true;        
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(5, 27, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 17, 5, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 2));
		$this->addPrimarySystem(4, new CargoBay(5, 12));
        $this->addPrimarySystem(5, new Hangar(5, 2, 2));
        $this->addPrimarySystem(6, new JumpEngine(5, 15, 4, 24));
  
        $this->addFrontSystem(7, new Thruster(4, 15, 0, 4, 1));
		$this->addFrontSystem(8, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(9, new AssaultLaser(4, 6, 4, 300, 60));
		$this->addFrontSystem(10, new AssaultLaser(4, 6, 4, 300, 60));
        $this->addFrontSystem(11, new TwinArray(2, 6, 2, 240, 60));
        $this->addFrontSystem(12, new TwinArray(2, 6, 2, 300, 120));

        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addFrontSystem(13, $LCVRail);
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
		$this->addFrontSystem(14, $LCVRail);

        $this->addAftSystem(15, new TwinArray(2, 6, 2, 120, 300));
        $this->addAftSystem(16, new TwinArray(2, 6, 2, 60, 240));
        $this->addAftSystem(17, new Thruster(4, 16, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(4, 16, 0, 4, 2));
                
        $this->addLeftSystem(19, new Thruster(4, 15, 0, 6, 3));
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";        
        $this->addLeftSystem(20, $LCVRail);
        $this->addLeftSystem(21, new TwinArray(2, 6, 2, 180, 360));
  
        $this->addRightSystem(22, new Thruster(4, 15, 0, 6, 4));
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";        
        $this->addRightSystem(23, $LCVRail);
        $this->addRightSystem(24, new TwinArray(2, 6, 2, 0, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 5, 52));
        $this->addAftSystem(26, new Structure( 4, 52));
        $this->addLeftSystem(27, new Structure( 5, 52));
        $this->addRightSystem(28, new Structure( 5, 52));
        $this->addPrimarySystem(30, new Structure( 5, 55));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
					9 => "Cargo Bay",
        				11 => "Jump Engine",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "LCV Rail",
        				10 => "Assault Laser",
        				12 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				8 => "Thruster",
        				10 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				5 => "Twin Array",
					7 => "LCV Rail",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				5 => "Twin Array",
					7 => "LCV Rail",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
