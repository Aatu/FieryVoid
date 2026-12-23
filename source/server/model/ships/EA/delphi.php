<?php declare(strict_types=1);
class Delphi extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

	$this->pointCost = 825;
	$this->faction = "Earth Alliance";
        $this->phpclass = "Delphi";
        $this->imagePath = "img/ships/delphi.png";
        $this->shipClass = "Delphi Advanced Scout";
        $this->shipSizeClass = 3;
        $this->canvasSize = 200;
  	    $this->isd = 2268;       
        $this->limited = 33; //Limited Deployment 33%

        $this->forwardDefense = 15;
        $this->sideDefense = 16;

        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 24, 6, 12));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
        $this->addPrimarySystem(4, new JumpEngine(5, 20, 5, 24));
        $this->addPrimarySystem(5, new Hangar(4, 4, 2));

        $this->addFrontSystem(6, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(8, new MediumPulse(4, 6, 3, 240, 60));
        $this->addFrontSystem(9, new MediumPulse(4, 6, 3, 300, 120));
        $this->addFrontSystem(10, new InterceptorMkII(2, 4, 2, 240, 60));
        $this->addFrontSystem(11, new InterceptorMkII(2, 4, 2, 300, 120));

        $this->addAftSystem(12, new Thruster(4, 12, 0, 5, 2));
        $this->addAftSystem(13, new Thruster(4, 12, 0, 5, 2));
        $this->addAftSystem(14, new MediumPulse(4, 6, 3, 120, 300));
        $this->addAftSystem(15, new MediumPulse(4, 6, 3, 60, 240));
        $this->addAftSystem(16, new InterceptorMkII(2, 4, 2, 90, 270));

        $this->addLeftSystem(17, new Thruster(4, 15, 0, 5, 3));
        $this->addLeftSystem(18, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(19, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(20, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(21, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(22, new InterceptorMkII(2, 4, 2, 180, 0));

        $this->addRightSystem(23, new Thruster(4, 15, 0, 5, 4));
        $this->addRightSystem(24, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(25, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(26, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(27, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(28, new InterceptorMkII(2, 4, 2, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure( 5, 50));
        $this->addAftSystem(30, new Structure( 5, 48));
        $this->addLeftSystem(31, new Structure( 5, 60));
        $this->addRightSystem(32, new Structure( 5, 60));
        $this->addPrimarySystem(34, new Structure( 5, 48));


        $this->hitChart = array(
                0=> array(
                        10 => "Structure",
                        12 => "Jump Engine",
                        14 => "ELINT Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
                        7 => "Medium Pulse Cannon",
                        10 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Medium Pulse Cannon",
                        11 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        8 => "Standard Particle Beam",
                        11 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        8 => "Standard Particle Beam",
                        11 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
