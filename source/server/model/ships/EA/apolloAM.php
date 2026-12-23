<?php declare(strict_types=1);
class ApolloAM extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 900;
        $this->faction = "Earth Alliance";
        $this->phpclass = "ApolloAM";
        $this->imagePath = "img/ships/apollo.png";
        $this->shipClass = "Apollo Bombardment Cruiser";
        $this->shipSizeClass = 3;
        $this->canvasSize = 200;
        $this->limited = 33;
  	    $this->isd = 2264;        

        $this->forwardDefense = 16;
        $this->sideDefense = 17;

        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(240); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 240); //add full load of basic missiles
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
		
        $this->addPrimarySystem(1, new ReloadRack(5, 9));
        $this->addPrimarySystem(2, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(3, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(4, new Scanner(5, 16, 5, 8));
        $this->addPrimarySystem(5, new Engine(5, 20, 0, 12, 3));
        $this->addPrimarySystem(6, new Hangar(4, 4, 2));
        $this->addPrimarySystem(7, new JumpEngine(5, 20, 5, 24));

        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(4, 10, 0, 4, 1));

        $this->addFrontSystem(10, new AmmoMissileRackL(4, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(11, new AmmoMissileRackL(4, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(12, new InterceptorMkII(2, 4, 2, 270, 90));
        $this->addFrontSystem(13, new InterceptorMkII(2, 4, 2, 270, 90));

        $this->addAftSystem(14, new Thruster(4, 14, 0, 6, 2));
        $this->addAftSystem(15, new Thruster(4, 14, 0, 6, 2));
        $this->addAftSystem(16, new InterceptorMkII(2, 4, 2, 120, 300));
        $this->addAftSystem(17, new InterceptorMkII(2, 4, 2, 60, 240));
        $this->addAftSystem(18, new AmmoMissileRackL(4, 0, 0, 120, 300, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(19, new AmmoMissileRackL(4, 0, 0, 60, 240, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base


        $this->addLeftSystem(20, new Thruster(4, 15, 0, 6, 3));
        $this->addLeftSystem(21, new AmmoMissileRackL(4, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(22, new AmmoMissileRackLH(4, 0, 0, 240, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(23, new StdParticleBeam(2, 4, 1, 180, 0));
    	$this->addLeftSystem(24, new StdParticleBeam(2, 4, 1, 180, 0));
    	$this->addLeftSystem(25, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addLeftSystem(26, new InterceptorMkII(2, 4, 2, 180, 0));

        $this->addRightSystem(27, new Thruster(4, 15, 0, 6, 4));
        $this->addRightSystem(28, new AmmoMissileRackL(4, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(29, new AmmoMissileRackLH(4, 0, 0, 300, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(30, new StdParticleBeam(2, 4, 1, 0, 180));
    	$this->addRightSystem(31, new StdParticleBeam(2, 4, 1, 0, 180));
    	$this->addRightSystem(32, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(33, new InterceptorMkII(2, 4, 2, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(34, new Structure( 4, 50));
        $this->addAftSystem(35, new Structure( 4, 48));
        $this->addLeftSystem(36, new Structure( 5, 60));
        $this->addRightSystem(37, new Structure( 5, 60));
        $this->addPrimarySystem(39, new Structure( 5, 56));

    
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "Reload Rack",
                    12 => "Jump Engine",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
                    8 => "Class-L Missile Rack",
                    11 => "Interceptor II",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Class-L Missile Rack",
                    11 => "Interceptor II",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
                    6 => "Class-LH Missile Rack",
                    8 => "Class-L Missile Rack",
                    10 => "Standard Particle Beam",
                    12 => "Interceptor II",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
                    6 => "Class-LH Missile Rack",
                    8 => "Class-L Missile Rack",
                    10 => "Standard Particle Beam",
                    12 => "Interceptor II",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}

?>
