<?php declare(strict_types=1);
class AvengerDelta extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 650;
        $this->faction = "Earth Alliance";
        $this->phpclass = "AvengerDelta";
        $this->imagePath = "img/ships/avenger.png";
        $this->shipClass = "Avenger Heavy Carrier (Delta)";
        $this->shipSizeClass = 3;
			$this->unofficial = true;
			$this->variantOf = "Avenger Heavy Carrier (Gamma)";
		$this->fighters = array("normal"=>48);			
			
	    $this->isd = 2261;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1.25;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	
        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(5, 2, 1));
        $this->addPrimarySystem(5, new JumpEngine(5, 20, 4, 24));

        $this->addFrontSystem(6, new LightPulse(2, 4, 2, 240, 0));
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new MediumPulse(3, 6, 3, 300, 60));
        $this->addFrontSystem(9, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(10, new LightPulse(2, 4, 2, 0, 120));
        $this->addFrontSystem(11, new InterceptorMkII(2, 4, 2, 240, 0));
        $this->addFrontSystem(12, new InterceptorMkII(2, 4, 2, 0, 120));

        $this->addAftSystem(13, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(15, new InterceptorMkII(2, 4, 2, 180, 300));
        $this->addAftSystem(16, new InterceptorMkII(2, 4, 2, 60, 180));

        $this->addLeftSystem(17, new Thruster(3, 15, 0, 4, 3));
        $this->addLeftSystem(18, new MediumPulse(3, 6, 3, 240, 0));
        $this->addLeftSystem(19, new LightPulse(2, 4, 2, 180, 0));
        $this->addLeftSystem(20, new LightPulse(2, 4, 2, 180, 300));
        $this->addLeftSystem(21, new InterceptorMkII(2, 4, 2, 240, 0));
        $this->addLeftSystem(22, new InterceptorMkII(2, 4, 2, 180, 300));
        $this->addLeftSystem(23, new Hangar(3, 6, 6, 5));
        $this->addLeftSystem(24, new Hangar(3, 6, 6, 5));
        $this->addLeftSystem(25, new Hangar(3, 6, 6, 4));
        $this->addLeftSystem(26, new Hangar(3, 6, 6, 4));

        $this->addRightSystem(27, new Thruster(3, 15, 0, 4, 4));
        $this->addRightSystem(28, new MediumPulse(3, 6, 3, 0, 120));
        $this->addRightSystem(29, new LightPulse(2, 4, 2, 0, 180));
        $this->addRightSystem(30, new LightPulse(2, 4, 2, 60, 180));
        $this->addRightSystem(31, new InterceptorMkII(2, 4, 2, 0, 120));
        $this->addRightSystem(32, new InterceptorMkII(2, 4, 2, 60, 180));
        $this->addRightSystem(33, new Hangar(3, 6, 6, 1));
        $this->addRightSystem(34, new Hangar(3, 6, 6, 1));
        $this->addRightSystem(35, new Hangar(3, 6, 6, 2));
        $this->addRightSystem(36, new Hangar(3, 6, 6, 2));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(37, new Structure( 4, 40));
        $this->addAftSystem(38, new Structure( 4, 40));
        $this->addLeftSystem(39, new Structure( 4, 60));
        $this->addRightSystem(40, new Structure( 4, 60));
        $this->addPrimarySystem(42, new Structure( 5, 48));


        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
                    12 => "Jump Engine",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    6 => "Light Pulse Cannon",
                    7 => "Medium Pulse Cannon",
                    10 => "Interceptor II",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    10 => "Interceptor II",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
                    4 => "Medium Pulse Cannon",
                    5 => "Light Pulse Cannon",
                    7 => "Interceptor II",
                    11 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    3 => "Thruster",
                    4 => "Medium Pulse Cannon",
                    5 => "Light Pulse Cannon",
                    7 => "Interceptor II",
                    11 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }

}
