<?php declare(strict_types=1);
class ArcticAlpha extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
		$this->pointCost = 875;
        $this->faction = "Earth Alliance";
		$this->phpclass = "ArcticAlpha";
		$this->imagePath = "img/ships/arctic.png";
		$this->shipClass = "Arctic Heavy Cruiser (Alpha)";

        	$this->occurence = "unique";
	    	$this->unofficial = true;

		$this->shipSizeClass = 3;
		$this->limited = 33;

        	$this->fighters = array("heavy" => 12);
			$this->customFighter = array("Thunderbolt"=>12);
	        $this->isd = 2258;

		$this->forwardDefense = 15;
		$this->sideDefense = 17;
		$this->turncost = 0.66;
		$this->turndelaycost = 0.66;
		$this->accelcost = 3;
		$this->rollcost = 2;
		$this->pivotcost = 3;
		$this->iniativebonus = 0;


		$this->addPrimarySystem(0, new Reactor(7, 26, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(6, 20, 4, 8));
		$this->addPrimarySystem(3, new Engine(6, 24, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(6, 16,12));
		$this->addPrimarySystem(5, new Jumpengine(6, 20, 3, 20));
		$this->addPrimarySystem(6, new StdParticleBeam(2, 4, 1, 240, 120));
		$this->addPrimarySystem(7, new StdParticleBeam(2, 4, 1, 240, 120));
		$this->addPrimarySystem(8, new StdParticleBeam(2, 4, 1, 120, 240));
		$this->addPrimarySystem(9, new StdParticleBeam(2, 4, 1, 120, 240));

		$this->addFrontSystem(10, new HeavyLaser(4, 8, 6, 300, 60));
		$this->addFrontSystem(11, new HvyParticleCannon(4, 12, 9, 330, 30));
		$this->addFrontSystem(12, new HeavyLaser(4, 8, 6, 300, 60));
		$this->addFrontSystem(13, new InterceptorMkII(2, 4, 2, 240, 60));
		$this->addFrontSystem(14, new InterceptorMkII(2, 4, 2, 300, 120));
		$this->addFrontSystem(15, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(16, new Thruster(3, 10, 0, 3, 1));

		$this->addAftSystem(17, new MLPA(4, 9, 5, 90, 270));
		$this->addAftSystem(18, new MLPA(4, 9, 5, 90, 270));
		$this->addAftSystem(19, new InterceptorMkII(2, 4, 2, 120, 300));
		$this->addAftSystem(20, new InterceptorMkII(2, 4, 2, 60, 240));
		$this->addAftSystem(21, new Thruster(4, 20, 0, 5, 2));
		$this->addAftSystem(22, new Thruster(4, 20, 0, 5, 2));

		$this->addLeftSystem(23, new MLPA(4, 9, 5, 240, 120));
		$this->addLeftSystem(24, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(25, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(26, new Thruster(3, 15, 0, 5, 3));

		$this->addRightSystem(27, new MLPA(4, 9, 5, 240, 120));
		$this->addRightSystem(28, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(29, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(30, new Thruster(3, 15, 0, 5, 4));


        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure( 6, 66));
        $this->addAftSystem(32, new Structure( 5, 48));
        $this->addLeftSystem(33, new Structure( 5, 65));
        $this->addRightSystem(34, new Structure( 5, 65));
        $this->addPrimarySystem(36, new Structure(6, 50));
		
		$this->hitChart = array(
                0=> array(
                        7 => "Structure",
                        9 => "Jump Engine",
			11 => "Standard Particle Beam",
                        13 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Heavy Laser",
                        8 => "Interceptor II",
                        10 => "Heavy Particle Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Medium Laser-Pulse Array",
                        10 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        6 => "Thruster",
			8 => "Standard Particle Beam",
			10 => "Medium Laser-Pulse Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        6 => "Thruster",
			8 => "Standard Particle Beam",
			10 => "Medium Laser-Pulse Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>
