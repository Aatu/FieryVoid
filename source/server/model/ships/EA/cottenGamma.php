<?php declare(strict_types=1);
class CottenGamma extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 550;
        $this->faction = "Civilians";
        $this->phpclass = "CottenGamma";
        $this->imagePath = "img/ships/cotton.png";
        $this->shipClass = "Cotten Long-Range Tender (Gamma)";
			$this->variantOf = "Cotten Long-Range Tender (Beta)";
			$this->occurence = "common";
        $this->shipSizeClass = 3;
//			$this->canvasSize = 175; //img has 200px per side
 		$this->unofficial = true;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
       
        $this->isd = 2246;

        $this->forwardDefense = 16;
        $this->sideDefense = 16;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(5, 12));

        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new InterceptorMkI(2, 4, 1, 0, 120));
        $this->addFrontSystem(8, new MediumPulse(4, 6, 3, 240, 120));
		$this->addFrontSystem(9, new CargoBay(2, 25));
		$this->addFrontSystem(10, new CargoBay(2, 25));

        $this->addAftSystem(11, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(12, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(15, new JumpEngine(5, 20, 4, 24));
        $this->addAftSystem(16, new InterceptorMkI(2, 4, 1, 90, 270));
        $this->addAftSystem(17, new CargoBay(2, 25));
        $this->addAftSystem(18, new CargoBay(2, 25));

        $this->addLeftSystem(19, new Thruster(3, 15, 0, 4, 3));
		$this->addLeftSystem(20, new MediumPulse(4, 6, 3, 180, 360));
        $this->addLeftSystem(21, new CargoBay(2, 25));
        $this->addLeftSystem(22, new CargoBay(2, 25));

        $this->addRightSystem(23, new Thruster(3, 15, 0, 4, 4));
		$this->addRightSystem(24, new MediumPulse(4, 6, 3, 0, 180));
        $this->addRightSystem(25, new CargoBay(2, 25));
        $this->addRightSystem(26, new CargoBay(2, 25));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 4, 54));
        $this->addAftSystem(28, new Structure( 4, 48));
        $this->addLeftSystem(29, new Structure( 4, 50));
        $this->addRightSystem(30, new Structure( 4, 50));
        $this->addPrimarySystem(32, new Structure( 5, 50));
		
        $this->hitChart = array(
        	0=> array(
        		11 => "Structure",
        		13 => "Scanner",
				15 => "Engine",
        		17 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		5 => "Thruster",
				7 => "Medium Pulse Cannon",
        		8 => "Interceptor I",
				12 => "Cargo Bay",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		7 => "Interceptor I",
				9 => "Jump Engine",
				12 => "Cargo Bay",
        		18 => "Structure",
        		20 => "Primary",           			
        	),
        	3=> array(
        		4 => "Thruster",
				6 => "Medium Pulse Cannon",
				12 => "Cargo Bay",
        		18 => "Structure",
        		20 => "Primary",           			
        	),			
        	4=> array(
        		4 => "Thruster",
				6 => "Medium Pulse Cannon",
				12 => "Cargo Bay",
        		18 => "Structure",
        		20 => "Primary",           		 	
            ),			
		);		
		
    }
}

?>
