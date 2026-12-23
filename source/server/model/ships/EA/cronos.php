<?php declare(strict_types=1);
class Cronos extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 800;
        $this->faction = "Earth Alliance";
        $this->phpclass = "Cronos";
        $this->imagePath = "img/ships/cronos.png";
        $this->shipClass = "Cronos Attack Frigate";
	$this->isd = 2266;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;

	$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
	$this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
	$this->addPrimarySystem(2, new Scanner(5, 18, 5, 8));
	$this->addPrimarySystem(3, new Engine(5, 18, 0, 9, 2));
	$this->addPrimarySystem(4, new Hangar(5, 2, 1));
	$this->addPrimarySystem(5, new Thruster(5, 15, 0, 5, 3));
	$this->addPrimarySystem(6, new Thruster(5, 15, 0, 5, 4));
	$this->addPrimarySystem(7, new StdParticleBeam(3, 4, 1, 180, 0));
	$this->addPrimarySystem(8, new StdParticleBeam(3, 4, 1, 180, 0));
	$this->addPrimarySystem(9, new StdParticleBeam(3, 4, 1, 0, 180));
	$this->addPrimarySystem(10, new StdParticleBeam(3, 4, 1, 0, 180));
	  
	$this->addFrontSystem(11, new Thruster(5, 10, 0, 3, 1));
	$this->addFrontSystem(12, new Thruster(5, 10, 0, 3, 1));
	$this->addFrontSystem(13, new HeavyPulse(5, 6, 4, 240, 0));	
	$this->addFrontSystem(14, new HeavyPulse(5, 6, 4, 0, 120));
	$this->addFrontSystem(15, new Railgun(4, 9, 6, 240, 0));	
	$this->addFrontSystem(16, new Railgun(4, 9, 6, 0, 120));
	$this->addFrontSystem(17, new InterceptorMkII(2, 4, 2, 240, 60));
	$this->addFrontSystem(18, new InterceptorMkII(2, 4, 2, 300, 120));

	$this->addAftSystem(19, new Thruster(5, 9, 0, 3, 2));
	$this->addAftSystem(20, new Thruster(5, 9, 0, 3, 2));
	$this->addAftSystem(21, new Thruster(5, 9, 0, 3, 2));
	$this->addAftSystem(22, new HeavyPulse(5, 6, 4, 120, 240));
	$this->addAftSystem(23, new Railgun(4, 9, 6, 180, 300));        
	$this->addAftSystem(24, new Railgun(4, 9, 6, 60, 180));
	$this->addAftSystem(25, new InterceptorMkII(2, 4, 2, 120, 300));
	$this->addAftSystem(26, new InterceptorMkII(2, 4, 2, 60, 240));
 
    //0:primary, 1:front, 2:rear, 3:left, 4:right;
    $this->addFrontSystem(27, new Structure(5, 48));
    $this->addAftSystem(28, new Structure(5, 48));
    $this->addPrimarySystem(30, new Structure(5, 50));

    $this->hitChart = array(
        0=> array(
                7 => "Structure",
                9 => "Standard Particle Beam",
                12 => "Thruster",
                14 => "Scanner",
                16 => "Engine",
                17 => "Hangar",
                19 => "Reactor",
                20 => "C&C",
        ),
        1=> array(
                3 => "Thruster",
                6 => "Heavy Pulse Cannon",
                8 => "Railgun",
                10 => "Interceptor II",
                18 => "Structure",
                20 => "Primary",
        ),
        2=> array(
                5 => "Thruster",
                7 => "Heavy Pulse Cannon",
                9 => "Railgun",
                11 => "Interceptor II",
                18 => "Structure",
                20 => "Primary",
        ),
	);


    }
}
?>
