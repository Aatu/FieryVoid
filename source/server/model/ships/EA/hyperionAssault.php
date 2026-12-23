<?php declare(strict_types=1);
class HyperionAssault extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 600;
        $this->faction = "Earth Alliance";
        $this->phpclass = "HyperionAssault";
        $this->imagePath = "img/ships/hyperion.png";
        $this->shipClass = "Hyperion Assault Cruiser (Gamma)";
        $this->shipSizeClass = 3;
        
        $this->variantOf = 'Hyperion Heavy Cruiser (Theta)';
        $this->isd = 2230;
        
        $this->fighters = array("assault shuttles"=>12, "Breaching Pods"=>2);

        $this->forwardDefense = 14;
        $this->sideDefense = 16;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
        $this->addPrimarySystem(3, new Engine(6, 16, 0, 6, 4));

	$hyperionHangar = new Hangar(5, 16, 2);
	$hyperionHangar->directions = array(1, 5); //port + starboard launch bays — player picks per launch
	$this->addPrimarySystem(4, $hyperionHangar);        
        $this->addPrimarySystem(5, new StdParticleBeam(2, 4, 1, 0, 360));
        $this->addPrimarySystem(6, new StdParticleBeam(2, 4, 1, 0, 360));
        $this->addPrimarySystem(7, new StdParticleBeam(2, 4, 1, 0, 360));

        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(11, new HeavyPlasma(3, 8, 5, 300, 60));
        $this->addFrontSystem(12, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(13, new InterceptorMkI(2, 4, 1, 240, 60));
        $this->addFrontSystem(14, new InterceptorMkI(2, 4, 1, 300, 120));

        $this->addAftSystem(15, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(18, new JumpEngine(4, 16, 3, 24));
        $this->addAftSystem(19, new InterceptorMkI(2, 4, 1, 120, 300));
        $this->addAftSystem(20, new InterceptorMkI(2, 4, 1, 60, 240));

        $this->addLeftSystem(21, new Thruster(3, 13, 0, 4, 3));
        $this->addLeftSystem(22, new HeavyPlasma(4, 8, 5, 240, 0));

        $this->addRightSystem(23, new Thruster(3, 13, 0, 4, 4));
        $this->addRightSystem(24, new HeavyPlasma(4, 8, 5, 0, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 52));
        $this->addAftSystem(26, new Structure( 4, 42));
        $this->addLeftSystem(27, new Structure( 4, 60));
        $this->addRightSystem(28, new Structure( 4, 60));
        $this->addPrimarySystem(30, new Structure( 5, 60));


        $this->hitChart = array(
                0=> array(
                        10 => "Structure",
                        12 => "Standard Particle Beam",
                        14 => "Scanner",
                        16 => "Engine",
                        18 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        7 => "Medium Plasma Cannon",
                        8 => "Heavy Plasma Cannon",
                        12 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        10 => "Jump Engine",
                        13 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        5 => "Thruster",
                        9 => "Heavy Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
                        9 => "Heavy Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}

?>
