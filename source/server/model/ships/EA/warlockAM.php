<?php declare(strict_types=1);
class WarlockAM extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 1800;
		$this->faction = "Earth Alliance";
		$this->phpclass = "WarlockAM";
		$this->imagePath = "img/ships/warlock.png";
		$this->shipClass = "Warlock Advanced Destroyer";
		$this->shipSizeClass = 3;
		$this->canvasSize= 400;
		$this->limited = 10;
		$this->fighters = array("normal"=>24);
		$this->customFighter = array("Thunderbolt"=>24);
	        $this->isd = 2261;
	        $this->notes = 'Thunderbolt capable';

		$this->forwardDefense = 15;
		$this->sideDefense = 19;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 4;
		$this->rollcost = 2;
		$this->pivotcost = 3;
		$this->iniativebonus = 0;

		//$this->messageOP = array(1 =>'Warlock Advanced Destroyer moves this fleet into Superior Tier.');        
		$this->outOfTier = array('WARLOCK'=>1);

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(80); //pass magazine capacity - 20 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 80); //add full load of basic missiles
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
		
		$this->addPrimarySystem(1, new Reactor(6, 30, 0, 0));
		$this->addPrimarySystem(2, new CnC(6, 20, 0, 0));
		$this->addPrimarySystem(3, new Scanner(6, 20, 5, 9));
		$this->addPrimarySystem(4, new Engine(6, 23, 0, 10, 3));
		$this->addPrimarySystem(5, new Hangar(5, 26, 12));
		$this->addPrimarySystem(6, new Jumpengine(6, 20, 4, 16));

		$this->addFrontSystem(7, new Railgun(4, 9, 6, 300, 60));
		$this->addFrontSystem(8, new Railgun(4, 9, 6, 300, 60));
		$this->addFrontSystem(9, new HvyParticleCannon(5, 12, 9, 330, 30));
		$this->addFrontSystem(10, new HvyParticleCannon(5, 12, 9, 330, 30));
		$this->addFrontSystem(11, new MLPA(4, 9, 5, 300, 60));
		$this->addFrontSystem(12, new MLPA(4, 9, 5, 300, 60));
		$this->addFrontSystem(13, new InterceptorMkII(2, 4, 2, 240, 60));
		$this->addFrontSystem(14, new InterceptorMkII(2, 4, 2, 300, 120));
		$this->addFrontSystem(15, new Thruster(4, 15, 0, 4, 1));
		$this->addFrontSystem(16, new Thruster(4, 15, 0, 4, 1));

		$this->addAftSystem(17, new Railgun(4, 9, 6, 120, 240));
		$this->addAftSystem(18, new Railgun(4, 9, 6, 120, 240));
		$this->addAftSystem(19, new MLPA(4, 9, 5, 120, 240));
		$this->addAftSystem(20, new MLPA(4, 9, 5, 120, 240));
		$this->addAftSystem(21, new InterceptorMkII(2, 4, 2, 120, 300));
		$this->addAftSystem(22, new InterceptorMkII(2, 4, 2, 60, 240));
		$this->addAftSystem(23, new Thruster(4, 12, 0, 2, 2));
		$this->addAftSystem(24, new Thruster(4, 12, 0, 2, 2));
		$this->addAftSystem(25, new Thruster(4, 12, 0, 2, 2));
		$this->addAftSystem(26, new Thruster(4, 12, 0, 2, 2));
		$this->addAftSystem(27, new Thruster(3, 6, 0, 1, 2));
		$this->addAftSystem(28, new Thruster(3, 6, 0, 1, 2));

        $this->addLeftSystem(29, new AmmoMissileRackL(3, 0, 0, 240, 0, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(30, new AmmoMissileRackLH(3, 0, 0, 240, 0, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(31, new MLPA(4, 9, 5, 240, 0));
		$this->addLeftSystem(32, new MLPA(4, 9, 5, 240, 0));
		$this->addLeftSystem(33, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(34, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(35, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(36, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(37, new InterceptorMkII(2, 4, 2, 180, 360));
		$this->addLeftSystem(38, new Thruster(4, 20, 0, 6, 3));

        $this->addRightSystem(39, new AmmoMissileRackL(3, 0, 0, 0, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(40, new AmmoMissileRackLH(3, 0, 0, 0, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(41, new MLPA(4, 9, 5, 0, 120));
		$this->addRightSystem(42, new MLPA(4, 9, 5, 0, 120));
		$this->addRightSystem(43, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(44, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(45, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(46, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(47, new InterceptorMkII(2, 4, 2, 0, 180));
		$this->addRightSystem(48, new Thruster(4, 20, 0, 6, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(49, new Structure( 6, 72));
        $this->addAftSystem(50, new Structure( 5, 60));
        $this->addLeftSystem(51, new Structure( 5, 80));
        $this->addRightSystem(52, new Structure( 5, 80));
        $this->addPrimarySystem(54, new Structure(6, 60));
		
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
                        8 => "Medium Laser-Pulse Array",
                        10 => "Railgun",
                        13 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Medium Laser-Pulse Array",
                        10 => "Railgun",
                        13 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        5 => "Class-L Missile Rack",
                        6 => "Class-LH Missile Rack",
						8 => "Medium Laser-Pulse Array",
						11 => "Standard Particle Beam",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        5 => "Class-L Missile Rack",
                        6 => "Class-LH Missile Rack",
						8 => "Medium Laser-Pulse Array",
						11 => "Standard Particle Beam",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>
