<?php declare(strict_types=1);
class BAMediumGunboatPulse extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 385;
        $this->faction = "Belt Alliance";
        $this->phpclass = "BAMediumGunboatPulse";
        $this->imagePath = "img/ships/BAMediumGunboat2.png";
        $this->shipClass = "BA Medium Gunboat (Pulse)";

        $this->occurence = "common";
        $this->variantOf = 'BA Medium Gunboat';
        $this->isd = 2251;

	$this->canvasSize = 100;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new Reactor(3, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 4, 6));
	$this->addPrimarySystem(3, new Hangar(3, 1, 1));
        $this->addPrimarySystem(4, new LightPulse(3, 4, 2, 240, 60));
        $this->addPrimarySystem(5, new LightPulse(3, 4, 2, 300, 120));
	$this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 3));
	$this->addPrimarySystem(7, new Thruster(3, 10, 0, 4, 4));
		
        $this->addFrontSystem(8, new Thruster(3, 12, 0, 4, 1));
        $this->addFrontSystem(9, new MediumPulse(3, 6, 3, 270, 90));
        $this->addFrontSystem(10, new BAInterceptorMkI(2, 4, 1, 270, 90));
	$this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 180, 60));
	$this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 300, 180)); 
		
        $this->addAftSystem(13, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(15, new Engine(3, 13, 0, 6, 2));
        $this->addAftSystem(16, new BAInterceptorMkI(2, 4, 1, 90, 270));
	
        $this->addPrimarySystem(18, new Structure(3, 45));
        
		$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        12 => "Light Pulse Cannon",
                        15 => "Scanner",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        8 => "Medium Pulse Cannon",
                        10 => "Standard Particle Beam",
                        11 => "BA Interceptor I",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        10 => "Engine",
                        11 => "BA Interceptor I",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>
