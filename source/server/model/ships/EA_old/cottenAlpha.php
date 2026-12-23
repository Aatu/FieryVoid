<?php declare(strict_types=1);
class CottenAlpha extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 250;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "CottenAlpha";
        $this->imagePath = "img/ships/cotton.png";
        $this->shipClass = "Cotten Long-Range Tender (Alpha)";
        $this->shipSizeClass = 3;
//			$this->canvasSize = 175; //img has 200px per side
 		$this->unofficial = 'S'; //HRT design released after AoG demise
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("cargo shuttles"=>12); 

        $this->isd = 2176;

        $this->forwardDefense = 16;
        $this->sideDefense = 16;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(4, 12, 12));

        $this->addFrontSystem(5, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(7, new InterceptorPrototype(2, 4, 1, 270, 90));
		$this->addFrontSystem(8, new CargoBay(2, 25));
		$this->addFrontSystem(9, new CargoBay(2, 25));

        $this->addAftSystem(10, new Thruster(3, 6, 0, 1, 2));
        $this->addAftSystem(11, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(12, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 6, 0, 1, 2));
        $this->addAftSystem(14, new JumpEngine(4, 20, 3, 24));
        $this->addAftSystem(15, new InterceptorPrototype(2, 4, 1, 90, 270));
        $this->addAftSystem(16, new CargoBay(2, 25));
        $this->addAftSystem(17, new CargoBay(2, 25));

        $this->addLeftSystem(18, new Thruster(3, 13, 0, 3, 3));
        $this->addLeftSystem(19, new CargoBay(2, 25));
        $this->addLeftSystem(20, new CargoBay(2, 25));

        $this->addRightSystem(21, new Thruster(3, 13, 0, 3, 4));
        $this->addRightSystem(22, new CargoBay(2, 25));
        $this->addRightSystem(23, new CargoBay(2, 25));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 3, 54));
        $this->addAftSystem(25, new Structure( 3, 48));
        $this->addLeftSystem(26, new Structure( 3, 50));
        $this->addRightSystem(27, new Structure( 3, 50));
        $this->addPrimarySystem(29, new Structure( 4, 50));
		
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
        		6 => "Thruster",
        		8 => "Interceptor Prototype",
				12 => "Cargo Bay",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		7 => "Interceptor Prototype",
				9 => "Jump Engine",
				12 => "Cargo Bay",
        		18 => "Structure",
        		20 => "Primary",           			
        	),
        	3=> array(
        		6 => "Thruster",
				12 => "Cargo Bay",
        		18 => "Structure",
        		20 => "Primary",           			
        	),			
        	4=> array(
        		6 => "Thruster",
				12 => "Cargo Bay",
        		18 => "Structure",
        		20 => "Primary",              	),			
		);		
		
    }
}

?>
