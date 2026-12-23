<?php declare(strict_types=1);

class OmegaBeta  extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 950;
        $this->faction = "Earth Alliance";
        $this->phpclass = "OmegaBeta";
        $this->imagePath = "img/ships/omega.png";
        $this->shipClass = "Omega Pulse Destroyer (Beta)";
        $this->shipSizeClass = 3;
        $this->canvasSize = 280;
        $this->fighters = array("normal"=>24);
		$this->customFighter = array("Thunderbolt"=>24);
	    $this->notes = 'Thunderbolt capable.';
	    
	$this->isd = 2255;
	$this->variantOf = 'Omega Destroyer (Alpha)';
	$this->occurence = 'common';
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 20, 4, 8));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(6, 26, 12));
        $this->addPrimarySystem(5, new JumpEngine(6, 20, 3, 20));

        $this->addFrontSystem(6, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(8, new HeavyPulse(4, 6, 4, 300, 0));
		$this->addFrontSystem(9, new HeavyPulse(4, 6, 4, 300, 0));
		$this->addFrontSystem(10, new HeavyPulse(4, 6, 4, 0, 60));
		$this->addFrontSystem(11, new HeavyPulse(4, 6, 4, 0, 60));
        $this->addFrontSystem(12, new InterceptorMkII(2, 4, 2, 240, 60));
        $this->addFrontSystem(13, new InterceptorMkII(2, 4, 2, 300, 120));

        $this->addAftSystem(14, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(15, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(17, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(18, new MediumPulse(4, 6, 3, 180, 240));
		$this->addAftSystem(19, new MediumPulse(4, 6, 3, 180, 240));
		$this->addAftSystem(20, new MediumPulse(4, 6, 3, 120, 180));
		$this->addAftSystem(21, new MediumPulse(4, 6, 3, 120, 180));
        $this->addAftSystem(22, new InterceptorMkII(2, 4, 2, 120, 300));
        $this->addAftSystem(23, new InterceptorMkII(2, 4, 2, 60, 240));
        
		$this->addLeftSystem(24, new Thruster(3, 15, 0, 5, 3));
        $this->addLeftSystem(25, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(26, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(27, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(28, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(29, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(30, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(31, new InterceptorMkII(2, 4, 2, 180, 0));


        $this->addRightSystem(32, new Thruster(3, 15, 0, 5, 4));
        $this->addRightSystem(33, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(34, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(35, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(36, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(37, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(38, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(39, new InterceptorMkII(2, 4, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(40, new Structure( 6, 60));
        $this->addAftSystem(41, new Structure( 4, 50 ));
        $this->addLeftSystem(42, new Structure( 4, 70));
        $this->addRightSystem(43, new Structure( 4, 70));
        $this->addPrimarySystem(45, new Structure( 6,60));
		
		
		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "Jump Engine",
                        14 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        3 => "Thruster",
                        8 => "Heavy Pulse Cannon",
                        11 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Medium Pulse Cannon",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        9 => "Standard Particle Beam",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        9 => "Standard Particle Beam",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );		
    }
}
?>
