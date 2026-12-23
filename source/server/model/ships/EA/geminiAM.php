<?php declare(strict_types=1);
class GeminiAM extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);       
		$this->pointCost = 1025;
        $this->faction = "Earth Alliance";
		$this->phpclass = "GeminiAM";
		$this->shipClass = "Gemini Fleet Destroyer";
		$this->shipSizeClass = 3;
		$this->imagePath = "img/ships/gemini.png";
		$this->canvasSize = 200;
		
		$this->fighters = array("heavy"=>6);
		
      	$this->occurence = "common";
      	$this->isd = 2272;		
      	$this->unofficial = true;
		
		$this->forwardDefense = 15;
		$this->sideDefense = 17;
		$this->turncost = 0.8;
		$this->turndelaycost = 0.8;
		$this->accelcost = 3;
		$this->rollcost = 2;
		$this->pivotcost = 3; 
		

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(40); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 40); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		$this->enhancementOptionsEnabled[] = 'AMMO_I';//add enhancement options for other missiles - Class-I	    
	    $this->enhancementOptionsEnabled[] = 'AMMO_K';//add enhancement options for other missiles - Class-K   
	    $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
	    $this->enhancementOptionsEnabled[] = 'AMMO_M';//add enhancement options for other missiles - Class-M	    
		$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
		$this->enhancementOptionsEnabled[] = 'AMMO_X';//add enhancement options for other missiles - Class-X
		$this->enhancementOptionsEnabled[] = 'AMMO_Z';//add enhancement options for other missiles - Class-Z   							
		
		
		$this->addPrimarySystem(1, new Reactor(6, 20, 0, 0));
		$this->addPrimarySystem(2, new CnC(6, 14, 0, 0));
		$this->addPrimarySystem(3, new Scanner(6, 16, 4, 8));
		$this->addPrimarySystem(4, new Engine(6, 17, 0, 8, 3));
		$this->addPrimarySystem(5, new Hangar(5, 8, 6));
		$this->addPrimarySystem(6, new JumpEngine(6, 20, 3, 14));
		
		$this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
		$this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
		$this->addFrontSystem(9, new MLPA(4, 9, 5, 300, 60));
		$this->addFrontSystem(10, new MLPA(4, 9, 5, 300, 60));
		$this->addFrontSystem(11, new HvyParticleCannon(5, 12, 9, 330, 30));
		$this->addFrontSystem(12, new InterceptorMkII(2, 4, 2, 240, 60));
		$this->addFrontSystem(13, new InterceptorMkII(2, 4, 2, 300, 120));
		
        $this->addAftSystem(14, new Thruster(4, 14, 0, 6, 2));
        $this->addAftSystem(15, new Thruster(4, 14, 0, 6, 2));
		$this->addAftSystem(16, new MediumPulse(4, 6, 3, 120, 300)); 
		$this->addAftSystem(17, new MediumPulse(4, 6, 3, 60, 240));
		$this->addAftSystem(18, new MLPA(4, 9, 5, 120, 240));
		$this->addAftSystem(19, new MLPA(4, 9, 5, 120, 240));
		$this->addAftSystem(20, new InterceptorMkII(2, 4, 2, 120, 300));
		$this->addAftSystem(21, new InterceptorMkII(2, 4, 2, 60, 240));
		
		$this->addLeftSystem(22, new Thruster(4, 14, 0, 5, 3));
		$this->addLeftSystem(23, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(24, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(25, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(26, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(27, new AmmoMissileRackL(4, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(28, new MLPA(4, 9, 5, 240, 0));
		$this->addLeftSystem(29, new InterceptorMkII(2, 4, 2, 180, 0)); 
		
		$this->addRightSystem(30, new Thruster(4, 14, 0, 5, 4));
		$this->addRightSystem(31, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(32, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(33, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(34, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(35, new AmmoMissileRackL(4, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(36, new MLPA(4, 9, 5, 0, 120));
		$this->addRightSystem(37, new InterceptorMkII(2, 4, 2, 0, 180)); 
		
		$this->addFrontSystem(38, new Structure( 6, 58));
		$this->addAftSystem(39, new Structure( 4, 50));
		$this->addLeftSystem(40, new Structure( 5, 64));
		$this->addRightSystem(41, new Structure( 5, 64));
		$this->addPrimarySystem(43, new Structure( 6,60));
		

		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        11 => "Jump Engine",
                        13 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Heavy Particle Cannon",
                        9 => "Medium Laser-Pulse Array",
                        11 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Medium Laser-Pulse Array",
                        10 => "Medium Pulse Cannon",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        5 => "Class-L Missile Rack",
						7 => "Medium Laser-Pulse Array",
						10 => "Standard Particle Beam",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        5 => "Class-L Missile Rack",
						7 => "Medium Laser-Pulse Array",
						10 => "Standard Particle Beam",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
		
		
    }
}
?>
