<?php declare(strict_types=1);
class OracleScoutBetaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 475;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "OracleScoutBetaAM";
        $this->imagePath = "img/ships/oracle.png";
        $this->shipClass = "Oracle Armed Explorer (Beta)";
			$this->occurence = "common";
	        $this->variantOf = "Oracle Explorer (Alpha)";
			$this->limited = 33;
 		$this->unofficial = 'S'; //HRT design released after AoG demise
        $this->shipSizeClass = 3;
	    
		$this->isd = 2168;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
		
		
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(20); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 20); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F        
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
		//I assume "Old" EA is Dilgar War era, at the latest - so no Minbari War-designed Piercing Missile, Starburst or Multiwarhead.
		
        $this->addPrimarySystem(1, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(3, new ElintScanner(4, 16, 4, 5));
        $this->addPrimarySystem(4, new Engine(4, 12, 0, 6, 3));
        $this->addPrimarySystem(5, new JumpEngine(4, 20, 4, 30));
		$this->addPrimarySystem(6, new Hangar(4, 4, 2));
        $this->addPrimarySystem(7, new AmmoMissileRackSO(3, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

		$this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
		$this->addFrontSystem(9, new Thruster(3, 8, 0, 2, 1));
		$this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 300, 60));
		$this->addFrontSystem(11, new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(12, new InterceptorPrototype(2, 4, 1, 270, 90));
		$this->addFrontSystem(13, new LightParticleBeamShip(2, 2, 1, 300, 60));

		$this->addAftSystem(14, new Thruster(3, 10, 0, 3, 2));
		$this->addAftSystem(15, new Thruster(3, 10, 0, 3, 2));
		$this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 120, 240));
		$this->addAftSystem(17, new InterceptorPrototype(2, 4, 1, 90, 270));
		$this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 120, 240));

		$this->addLeftSystem(19, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(20, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(21, new CargoBay(2, 24));

		$this->addRightSystem(22, new Thruster(3, 15, 0, 5, 4));
		$this->addRightSystem(23, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(24, new CargoBay(2, 24));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 48));
        $this->addAftSystem(26, new Structure( 4, 42));
        $this->addLeftSystem(27, new Structure( 4, 55));
        $this->addRightSystem(28, new Structure( 4, 55));
        $this->addPrimarySystem(30, new Structure( 4, 48));
		
	
		$this->hitChart = array(
                0=> array(
                        10 => "Structure",
                        11 => "Jump Engine",
                        12 => "Class-SO Missile Rack",
                        14 => "ELINT Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        7 => "Light Particle Beam",
                        9 => "Medium Plasma Cannon",
						11 => "Interceptor Prototype",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Light Particle Beam",
						11 => "Interceptor Prototype",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        6 => "Cargo Bay",
						8 => "Light Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        6 => "Cargo Bay",
						8 => "Light Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
