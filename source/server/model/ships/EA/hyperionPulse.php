<?php declare(strict_types=1);
class HyperionPulse extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 740;
		$this->faction = "Earth Alliance";
        $this->phpclass = "HyperionPulse";
        $this->imagePath = "img/ships/hyperion.png";
        $this->shipClass = "Hyperion Pulse Cruiser (Delta)";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>6);

        $this->occurence = "uncommon";
	$this->variantOf = 'Hyperion Heavy Cruiser (Theta)';
	$this->isd = 2240;

        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;        
         
        $this->addPrimarySystem(0, new Reactor(5, 23, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 7, 4));
		$hyperionHangar = new Hangar(5, 8, 8);
		$hyperionHangar->directions = array(1, 5); //port + starboard launch bays — player picks per launch
		$this->addPrimarySystem(4, $hyperionHangar);
        $this->addPrimarySystem(5, new StdParticleBeam(2, 4, 1, 0, 360));
		$this->addPrimarySystem(6, new StdParticleBeam(2, 4, 1, 0, 360));
		$this->addPrimarySystem(7, new StdParticleBeam(2, 4, 1, 0, 360));
        

        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(11, new MediumPulse(3, 6, 3, 240, 120));
		$this->addFrontSystem(12, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(13, new InterceptorMkI(2, 4, 1, 240, 60));
        $this->addFrontSystem(14, new InterceptorMkI(2, 4, 1, 300, 120));

        $this->addAftSystem(15, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(16, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(18, new JumpEngine(4, 16, 3, 24));
		$this->addAftSystem(19, new InterceptorMkI(2, 4, 1, 120, 300));
        $this->addAftSystem(20, new InterceptorMkI(2, 4, 1, 60, 240));
        
		$this->addLeftSystem(21, new Thruster(5, 13, 0, 5, 3));
		$this->addLeftSystem(22, new HeavyPulse(4, 6, 4, 300, 0));
		$this->addLeftSystem(23, new HeavyPulse(4, 6, 4, 180, 240));
		$this->addLeftSystem(24, new MediumPulse(3, 6, 3, 180, 0));

		$this->addRightSystem(25, new Thruster(5, 13, 0, 5, 4));
		$this->addRightSystem(26, new HeavyPulse(4, 6, 4, 0, 60));
		$this->addRightSystem(27, new HeavyPulse(4, 6, 4, 120, 180));
		$this->addRightSystem(28, new MediumPulse(3, 6, 3, 0, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure( 5, 52));
        $this->addAftSystem(30, new Structure( 4, 42));
        $this->addLeftSystem(31, new Structure( 4, 60));
        $this->addRightSystem(32, new Structure( 4, 60));
        $this->addPrimarySystem(34, new Structure( 5, 54));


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
                        5 => "Medium Plasma Cannon",
                        8 => "Medium Pulse Cannon",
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
                        4 => "Thruster",
                        9 => "Heavy Pulse Cannon",
                        11 => "Medium Pulse Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        9 => "Heavy Pulse Cannon",
                        11 => "Medium Pulse Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
