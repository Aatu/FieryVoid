<?php declare(strict_types=1);
class ShlassanArmakDestroyer extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 475;
        $this->faction = "Small Races";
        $this->phpclass = "ShlassanArmakDestroyer";
        $this->imagePath = "img/ships/shlassanArmak.png";
        $this->shipClass = "Sh'lassan Armak Destroyer";
	    $this->isd = 2254;
		$this->unofficial = true;
            
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(24); //pass magazine capacity - class-SO launchers hold 12 rounds per mount
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 24); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-L
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-L
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-L
      
        $this->addPrimarySystem(1, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 10, 4, 5));
        $this->addPrimarySystem(4, new Engine(4, 11, 0, 6, 3));
        $this->addPrimarySystem(5, new Hangar(4, 2, 1));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(3, 13, 0, 4, 4));
        
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(10, new LightParticleCannon(2, 6, 5, 240, 0));
        $this->addFrontSystem(11, new GaussCannon(2, 10, 4, 240, 0));
        $this->addFrontSystem(12, new LightParticleCannon(2, 6, 5, 0, 120));
        $this->addFrontSystem(13, new GaussCannon(2, 10, 4, 0, 120));
        $this->addFrontSystem(14, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addFrontSystem(15, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addFrontSystem(16, new LightParticleBeamShip(2, 2, 1, 0, 360));
        $this->addFrontSystem(17, new LightParticleBeamShip(2, 2, 1, 0, 360));
        $this->addFrontSystem(18, new LightParticleBeamShip(2, 2, 1, 0, 360));
        $this->addFrontSystem(19, new LightParticleBeamShip(2, 2, 1, 0, 360));
		

        $this->addAftSystem(20, new AmmoMissileRackSO(3, 0, 0, 240, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(21, new AmmoMissileRackSO(3, 0, 0, 0, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(22, new AmmoMissileRackSO(3, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(23, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(24, new LightParticleBeamShip(2, 2, 1, 90, 270));

        $this->addAftSystem(25, new Thruster(2, 6, 0, 1, 2));
        $this->addAftSystem(26, new Thruster(3, 7, 0, 2, 2));
        $this->addAftSystem(27, new Thruster(3, 7, 0, 2, 2));
        $this->addAftSystem(28, new Thruster(2, 6, 0, 1, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure( 4, 48));
        $this->addAftSystem(30, new Structure( 4, 42));
        $this->addPrimarySystem(32, new Structure( 4, 50));
        
        $this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        11 => "Thruster",
                        13 => "Scanner",
                        15 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        3 => "Thruster",
                        5 => "Light Particle Cannon",
                        7 => "Gauss Cannon",
                        9 => "Light Particle Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Class-SO Missile Rack",
                        10 => "Light Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );        
    }

}

?>
