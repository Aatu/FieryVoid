<?php declare(strict_types=1);
class EarthforceOne  extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
        $this->faction = "Civilians";
        $this->phpclass = "EarthforceOne";
        $this->imagePath = "img/ships/earthforce_one.png";
        $this->shipClass = "EarthForce One (Delta)";
        $this->shipSizeClass = 3;
        $this->canvasSize = 180;
        $this->fighters = array("normal"=>12, "presidential shuttle"=> 2);
		$this->customFighter = array("Thunderbolt"=>12);
        $this->occurence = "unique";
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup 
	    
	    $this->isd = 2251;
	    $this->notes = 'Thunderbolt capable.';
	    $this->notes .= '<br>Only one in service.';
        
        $this->forwardDefense = 17;
        $this->sideDefense = 14;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 4;	
        
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 9));
		$this->addPrimarySystem(1, new ProtectedCnC(6, 28, 0, 0)); //originally 2 systems (one in forward structure) with sructure 12+16, armor 5 each
        $this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(5, 7, 6, 3));
        $this->addPrimarySystem(5, new Hangar(5, 7, 6, 3));        
        $this->addPrimarySystem(6, new JumpEngine(6, 15, 5, 20));
		$this->addPrimarySystem(7, new Quarters(5, 21));
		$this->addPrimarySystem(8, new Quarters(5, 21));
		
        $this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(11, new InterceptorMkII(3, 4, 2, 240, 120));

        $this->addAftSystem(12, new Thruster(5, 12, 0, 4, 2));
		$this->addAftSystem(13, new Thruster(5, 12, 0, 4, 2));
        $this->addAftSystem(14, new InterceptorMkII(3, 4, 2, 120, 300));
        $this->addAftSystem(15, new InterceptorMkII(3, 4, 2, 60, 240));
        
		$this->addLeftSystem(16, new Thruster(4, 13, 0, 5, 3));
		$this->addLeftSystem(17, new StdParticleBeam(3, 4, 1, 180, 0));
		
		$this->addRightSystem(18, new Thruster(4, 13, 0, 5, 4));
		$this->addRightSystem(19, new StdParticleBeam(2, 4, 1, 0, 180));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 5, 48));
        $this->addAftSystem(21, new Structure( 5, 42 ));
        $this->addLeftSystem(22, new Structure( 5, 50));
        $this->addRightSystem(23, new Structure( 5, 50));
        $this->addPrimarySystem(25, new Structure( 5, 54));

        $this->hitChart = array(
                0=> array(
                        9 => "Structure",
						11 => "Quarters",
                        12 => "Jump Engine",
                        14 => "Scanner",
                        16 => "Engine",
                        18 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        8 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        6 => "Thruster",
                        8 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        6 => "Thruster",
                        8 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
