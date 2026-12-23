<?php declare(strict_types=1);
class HyperionMissileAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 650;
        $this->faction = "Earth Alliance";
        $this->phpclass = "HyperionMissileAM";
        $this->imagePath = "img/ships/hyperion.png";
        $this->shipClass = "Hyperion Missile Cruiser (Beta)";
        
        $this->occurence = "uncommon";
        $this->variantOf = 'Hyperion Heavy Cruiser (Theta)';
        $this->isd = 2217;

        $this->forwardDefense = 14;
        $this->sideDefense = 16;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;


        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(220); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 220); //add full load of basic missiles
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
		
        $this->addPrimarySystem(1, new Reactor(5, 20, 0, 4));
        $this->addPrimarySystem(2, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 16, 3, 6));
        $this->addPrimarySystem(4, new Engine(6, 16, 0, 6, 4));
	$hyperionHangar = new Hangar(5, 2, 2);
	$hyperionHangar->directions = array(1, 5); //port + starboard launch bays — player picks per launch
	$this->addPrimarySystem(5, $hyperionHangar);
        $this->addPrimarySystem(6, new ReloadRack(5, 9));
        $this->addPrimarySystem(7, new StdParticleBeam(2, 4, 1, 0, 360));

        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(10, new AmmoMissileRackS(3, 0, 0, 240, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(11, new InterceptorMkI(2, 4, 1, 240, 60));
        $this->addFrontSystem(12, new InterceptorMkI(2, 4, 1, 300, 120));

        $this->addAftSystem(13, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(16, new JumpEngine(4, 16, 3, 24));
        $this->addAftSystem(17, new InterceptorMkI(2, 4, 1, 120, 300));
        $this->addAftSystem(18, new InterceptorMkI(2, 4, 1, 60, 240));

        $this->addLeftSystem(19, new Thruster(3, 13, 0, 5, 3));
        $this->addLeftSystem(20, new AmmoMissileRackS(4, 0, 0, 120, 240, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(21, new AmmoMissileRackS(3, 0, 0, 180, 0, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(22, new AmmoMissileRackS(4, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addRightSystem(23, new Thruster(3, 13, 0, 5, 4));
        $this->addRightSystem(24, new AmmoMissileRackS(4, 0, 0, 120, 240, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(25, new AmmoMissileRackS(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(26, new AmmoMissileRackS(4, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 4, 52));
        $this->addAftSystem(28, new Structure( 4, 42));
        $this->addLeftSystem(29, new Structure( 4, 60));
        $this->addRightSystem(30, new Structure( 4, 60));
        $this->addPrimarySystem(32, new Structure( 5, 54));

        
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
                        5 => "Thruster",
                        8 => "Class-S Missile Rack",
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
