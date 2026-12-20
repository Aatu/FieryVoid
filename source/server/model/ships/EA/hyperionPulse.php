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
         
        $this->addPrimarySystem(new Reactor(5, 23, 0, 0));
        $this->addPrimarySystem(new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(new Scanner(5, 18, 3, 6));
        $this->addPrimarySystem(new Engine(5, 18, 0, 7, 4));
		$hyperionHangar = new Hangar(5, 8, 8);
		$hyperionHangar->directions = array(1, 5); //port + starboard launch bays — player picks per launch
		$this->addPrimarySystem($hyperionHangar);
        $this->addPrimarySystem(new StdParticleBeam(2, 4, 1, 0, 360));
		$this->addPrimarySystem(new StdParticleBeam(2, 4, 1, 0, 360));
		$this->addPrimarySystem(new StdParticleBeam(2, 4, 1, 0, 360));
        

        $this->addFrontSystem(new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(new MediumPulse(3, 6, 3, 240, 120));
		$this->addFrontSystem(new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(new InterceptorMkI(2, 4, 1, 240, 60));
        $this->addFrontSystem(new InterceptorMkI(2, 4, 1, 300, 120));

        $this->addAftSystem(new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(new JumpEngine(4, 16, 3, 24));
		$this->addAftSystem(new InterceptorMkI(2, 4, 1, 120, 300));
        $this->addAftSystem(new InterceptorMkI(2, 4, 1, 60, 240));
        
		$this->addLeftSystem(new Thruster(5, 13, 0, 5, 3));
		$this->addLeftSystem(new HeavyPulse(4, 6, 4, 300, 0));
		$this->addLeftSystem(new HeavyPulse(4, 6, 4, 180, 240));
		$this->addLeftSystem(new MediumPulse(3, 6, 3, 180, 0));

		$this->addRightSystem(new Thruster(5, 13, 0, 5, 4));
		$this->addRightSystem(new HeavyPulse(4, 6, 4, 0, 60));
		$this->addRightSystem(new HeavyPulse(4, 6, 4, 120, 180));
		$this->addRightSystem(new MediumPulse(3, 6, 3, 0, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 5, 52));
        $this->addAftSystem(new Structure( 4, 42));
        $this->addLeftSystem(new Structure( 4, 60));
        $this->addRightSystem(new Structure( 4, 60));
        $this->addPrimarySystem(new Structure( 5, 54));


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
