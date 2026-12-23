<?php declare(strict_types=1);
class Tantalus  extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Earth Alliance";
        $this->phpclass = "Tantalus";
        $this->imagePath = "img/ships/tantalus.png";
        $this->shipClass = "Tantalus Assault Transport (Alpha)";
        $this->shipSizeClass = 3;
        $this->canvasSize = 200;
        $this->fighters = array("normal"=>12, "assault shuttles"=>24, "Breaching Pods"=>4);
		$this->customFighter = array("Thunderbolt"=>12);
	    
        $this->limited = 33;
	    $this->isd = 2238;
	    $this->notes = 'Thunderbolt capable.';
        
        $this->forwardDefense = 17;
        $this->sideDefense = 18;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 999; //cannot pivot (2026-12-20: it had no pivot cost, so it pivoted for free)
         
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 9, 4));
        $this->addPrimarySystem(4, new Hangar(5, 42, 6));
        $this->addPrimarySystem(5, new Quarters(5, 21));
        $this->addPrimarySystem(6, new Quarters(5, 21));
        $this->addPrimarySystem(7, new JumpEngine(5, 20, 3, 24));
		
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(4, 10, 0, 4, 1));
		$this->addFrontSystem(10, new MediumPulse(4, 6, 3, 300, 360));
		$this->addFrontSystem(11, new MediumPulse(4, 6, 3, 0, 60));
        $this->addFrontSystem(12, new InterceptorMkI(2, 4, 1, 270, 90));

        $this->addAftSystem(13, new Thruster(4, 12, 0, 3, 2));
		$this->addAftSystem(14, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(16, new InterceptorMkI(2, 4, 1, 120, 300));
        $this->addAftSystem(17, new InterceptorMkI(2, 4, 1, 60, 240));
        
		$this->addLeftSystem(18, new Thruster(4, 15, 0, 4, 3));
		$this->addLeftSystem(19, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(20, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(21, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(22, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(23, new InterceptorMkI(2, 4, 1, 240, 60));
		
		$this->addRightSystem(24, new Thruster(3, 15, 0, 4, 4));
		$this->addRightSystem(25, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(26, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(27, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(28, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(29, new InterceptorMkI(2, 4, 1, 300, 120));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure( 5, 50));
        $this->addAftSystem(31, new Structure( 5, 50 ));
        $this->addLeftSystem(32, new Structure( 5, 75));
        $this->addRightSystem(33, new Structure( 5, 75));
        $this->addPrimarySystem(35, new Structure( 5, 60));

        $this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "Jump Engine",
						12 => "Quarters",
                        14 => "Scanner",
                        16 => "Engine",
                        18 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
                        7 => "Medium Pulse Cannon",
                        9 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        10 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        8 => "Standard Particle Beam",
                        12 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        8 => "Standard Particle Beam",
                        12 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
