<?php declare(strict_types=1);
class SagittariusAlphaAM extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 650;
        $this->faction = "Earth Alliance";
        $this->phpclass = "SagittariusAlphaAM";
        $this->imagePath = "img/ships/sagittarius.png";
        $this->shipClass = "Sagittarius Missile Cruiser (Alpha)";
			$this->variantOf = "Sagittarius Missile Cruiser (Beta)";
			$this->occurence = "common";
 		$this->unofficial = true;
        $this->shipSizeClass = 3;
        $this->limited = 33;

        $this->isd = 2225;

        $this->forwardDefense = 14;
        $this->sideDefense = 15;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(240); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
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
        $this->addPrimarySystem(2, new Reactor(3, 18, 0, 6));
        $this->addPrimarySystem(3, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(4, new Scanner(4, 14, 3, 5));
        $this->addPrimarySystem(5, new Engine(4, 14, 0, 6, 3));
        $this->addPrimarySystem(6, new Hangar(5, 2, 1));
        $this->addPrimarySystem(7, new StdParticleBeam(2, 4, 1, 0, 360));
        $this->addPrimarySystem(8, new StdParticleBeam(2, 4, 1, 0, 360));

        $this->addFrontSystem(9, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(11, new AmmoMissileRackS(3, 0, 0, 180, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(12, new AmmoMissileRackS(3, 0, 0, 240, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(13, new AmmoMissileRackS(3, 0, 0, 240, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(14, new AmmoMissileRackS(3, 0, 0, 300, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(15, new InterceptorMkI(2, 4, 1, 270, 90));
		
        $this->addAftSystem(16, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(18, new InterceptorMkI(2, 4, 1, 90, 270));

        $this->addLeftSystem(19, new Thruster(3, 13, 0, 4, 3));
        $this->addLeftSystem(20, new AmmoMissileRackS(3, 0, 0, 60, 300, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(21, new AmmoMissileRackS(3, 0, 0, 180, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
              
              

        $this->addRightSystem(22, new Thruster(3, 13, 0, 4, 4));
        $this->addRightSystem(23, new AmmoMissileRackS(3, 0, 0, 60, 300, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(24, new AmmoMissileRackS(3, 0, 0, 60, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
              

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 42));
        $this->addAftSystem(26, new Structure( 4, 36));
        $this->addLeftSystem(27, new Structure( 4, 50));
        $this->addRightSystem(28, new Structure( 4, 50));
        $this->addPrimarySystem(30, new Structure( 4, 48));
		
		
		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        10 => "Reload Rack",
                        12 => "Standard Particle Beam",
                        14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        8 => "Class-S Missile Rack",
                        10 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        9 => "Class-S Missile Rack",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        9 => "Class-S Missile Rack",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}

?>
