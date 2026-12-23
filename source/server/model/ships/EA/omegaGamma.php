<?php declare(strict_types=1);
class OmegaGamma  extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 1100;
        $this->faction = "Earth Alliance";
        $this->phpclass = "omegaGamma";
        $this->imagePath = "img/ships/omega.png";
        $this->shipClass = "Omega Command Destroyer (Gamma)";
        $this->shipSizeClass = 3;
        $this->canvasSize = 280;
        $this->fighters = array("normal"=>24);
		$this->customFighter = array("Thunderbolt"=>24);
	    $this->notes = 'Thunderbolt capable.';
	    
	$this->isd = 2259;
	$this->variantOf = 'Omega Destroyer (Alpha)';
	$this->occurence = 'rare';
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	    
	$this->iniativebonus = 1*5; 
         
		 
		/* let's replace this with appropriate two C&Cs!
        $this->addPrimarySystem(new ProtectedCnC(7, 20, 0, 0)); //One armor 6/str16 and a second one 4/4
		*/
		$cnc = new CnC(6, 16, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(4, 4, 0, 0); //all-around by default
        $this->addPrimarySystem(1, $cnc);
		
        $this->addPrimarySystem(2, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(3, new Scanner(6, 20, 4, 8));
        $this->addPrimarySystem(4, new Engine(6, 20, 0, 8, 3));
	$this->addPrimarySystem(5, new Hangar(6, 26, 12));
        $this->addPrimarySystem(6, new JumpEngine(6, 20, 3, 20));
	    
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(9, new HLPA(4, 0, 0, 300, 0));
		$this->addFrontSystem(10, new HLPA(4, 0, 0, 300, 0));
		$this->addFrontSystem(11, new HLPA(4, 0, 0, 0, 60));
		$this->addFrontSystem(12, new HLPA(4, 0, 0, 0, 60));
        $this->addFrontSystem(13, new InterceptorMkII(2, 4, 2, 240, 60));
        $this->addFrontSystem(14, new InterceptorMkII(2, 4, 2, 300, 120));
	    
        $this->addAftSystem(15, new Thruster(4, 9, 0, 2, 2));
	$this->addAftSystem(16, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(18, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(19, new HLPA(4, 0, 0, 180, 240));
		$this->addAftSystem(20, new HLPA(4, 0, 0, 120, 180));
        $this->addAftSystem(21, new InterceptorMkII(2, 4, 2, 120, 300));
        $this->addAftSystem(22, new InterceptorMkII(2, 4, 2, 60, 240));
        
	$this->addLeftSystem(23, new Thruster(3, 15, 0, 5, 3));
        $this->addLeftSystem(24, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(25, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(26, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(27, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(28, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(29, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(30, new InterceptorMkII(2, 4, 2, 180, 0));
	    
        $this->addRightSystem(31, new Thruster(3, 15, 0, 5, 4));
        $this->addRightSystem(32, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(33, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(34, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(35, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(36, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(37, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(38, new InterceptorMkII(2, 4, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(39, new Structure( 6, 60));
        $this->addAftSystem(40, new Structure( 4, 50 ));
        $this->addLeftSystem(41, new Structure( 4, 70));
        $this->addRightSystem(42, new Structure( 4, 70));
        $this->addPrimarySystem(44, new Structure( 6,60));
		
		
		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "Jump Engine",
                        14 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "TAG:C&C",
                ),
                1=> array(
                        3 => "Thruster",
                        8 => "Heavy Laser-Pulse Array",
                        11 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Heavy Laser-Pulse Array",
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
