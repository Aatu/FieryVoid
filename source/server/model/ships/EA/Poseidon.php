<?php declare(strict_types=1);
class Poseidon extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 950;
		$this->faction = "Earth Alliance";
		$this->phpclass = "Poseidon";
		$this->imagePath = "img/ships/Poseidon.png";
		$this->shipClass = "Poseidon Supercarrier (Alpha)";
		$this->shipSizeClass = 3;
		$this->canvasSize= 400;
		$this->limited = 10;
		$this->fighters = array("normal"=>96);
		$this->customFighter = array("Thunderbolt"=>96);
	        $this->isd = 2255;
	        $this->notes = 'Thunderbolt capable';
	        $this->notes .= '<br>Provides +5 Initiative to friendly EA units';

		$this->forwardDefense = 16;
		$this->sideDefense = 19;

		$this->turncost = 1.5;
		$this->turndelaycost = 1.5;
		$this->accelcost = 4;
		$this->rollcost = 3;
		$this->pivotcost = 4;
		
		$this->iniativebonus = 5;

		$this->addPrimarySystem(0, new Reactor(5, 28, 0, 0));
		//$this->addPrimarySystem(new CnC(6, 24, 0, 0));
		$this->addPrimarySystem(1, new FlagBridge(6, 24, 0, 1, 'EA Command Bonus', 60,  true, true, true, false, array("Earth Alliance", "Earth Alliance (Early)")));				
		$this->addPrimarySystem(2, new Scanner(5, 20, 3, 8));
		$this->addPrimarySystem(3, new Engine(6, 25, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(5, 4, 2));
		$this->addPrimarySystem(5, new Jumpengine(5, 20, 4, 24));

		$this->addFrontSystem(6, new MediumPulse(3, 6, 3, 240, 0));
		$this->addFrontSystem(7, new MediumPulse(3, 6, 3, 0, 120));
		$this->addFrontSystem(8, new HeavyInterceptorBattery(2, 6, 3, 240, 0));
		$this->addFrontSystem(9, new HeavyInterceptorBattery(2, 6, 3, 0, 120));
		$this->addFrontSystem(10, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(11, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(12, new Thruster(4, 10, 0, 3, 1));		

		$this->addAftSystem(13, new MediumPulse(3, 6, 3, 180, 300));
		$this->addAftSystem(14, new MediumPulse(3, 6, 3, 60, 180));
		$this->addAftSystem(15, new HeavyInterceptorBattery(2, 6, 3, 180, 300));
		$this->addAftSystem(16, new HeavyInterceptorBattery(2, 6, 3, 60, 180));
		$this->addAftSystem(17, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(18, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(19, new Thruster(4, 10, 0, 3, 2));
		$this->addAftSystem(20, new Thruster(4, 10, 0, 3, 2));

		$this->addLeftSystem(21, new Thruster(3, 20, 0, 5, 3));
		$this->addLeftSystem(22, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(23, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(24, new InterceptorMkII(2, 4, 2, 180, 300));
		$this->addLeftSystem(25, new InterceptorMkII(2, 4, 2, 180, 360));
		$this->addLeftSystem(26, new InterceptorMkII(2, 4, 2, 240, 360));
		$this->addLeftSystem(27, new Hangar(4, 12, 12, 5));
		$this->addLeftSystem(28, new Hangar(4, 12, 12, 5));	
		$this->addLeftSystem(29, new Hangar(4, 12, 12, 4));	
		$this->addLeftSystem(30, new Hangar(4, 12, 12, 4));											

		$this->addRightSystem(31, new Thruster(3, 20, 0, 5, 4));
		$this->addRightSystem(32, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(33, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(34, new InterceptorMkII(2, 4, 2, 60, 180));
		$this->addRightSystem(35, new InterceptorMkII(2, 4, 2, 0, 180));
		$this->addRightSystem(36, new InterceptorMkII(2, 4, 2, 0, 120));
		$this->addRightSystem(37, new Hangar(4, 12, 12, 1));
		$this->addRightSystem(38, new Hangar(4, 12, 12, 1));	
		$this->addRightSystem(39, new Hangar(4, 12, 12, 2));	
		$this->addRightSystem(40, new Hangar(4, 12, 12, 2));	
		

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(41, new Structure( 5, 70));
        $this->addAftSystem(42, new Structure( 4, 70));
        $this->addLeftSystem(43, new Structure( 4, 80));
        $this->addRightSystem(44, new Structure( 4, 80));
        $this->addPrimarySystem(46, new Structure(5, 75));
		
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
                        6 => "Medium Pulse Cannon",
                        9 => "Heavy Interceptor Battery",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Medium Pulse Cannon",
                        12 => "Heavy Interceptor Battery",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        3 => "Thruster",
                        4 => "Standard Particle Beam",
                        7 => "Interceptor II",
                        12 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        3 => "Thruster",
                        4 => "Standard Particle Beam",
                        7 => "Interceptor II",
                        12 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>
