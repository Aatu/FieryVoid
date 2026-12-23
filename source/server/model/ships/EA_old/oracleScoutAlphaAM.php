<?php declare(strict_types=1);
class OracleScoutAlphaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 425;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "OracleScoutAlphaAM";
        $this->imagePath = "img/ships/oracle.png";
        $this->shipClass = "Oracle Explorer (Alpha)";
//			$this->occurence = "common";
//	        $this->variantOf = "Oracle Scout Cruiser (Gamma)";
			$this->limited = 10;
 		$this->unofficial = 'S'; //HRT design released after AoG demise
        $this->shipSizeClass = 3;
	    
		$this->isd = 2163;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(8); //pass magazine capacity - 12 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 8); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-L
		
        $this->addPrimarySystem(1, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(3, new ElintScanner(4, 16, 4, 5));
        $this->addPrimarySystem(4, new Engine(4, 12, 0, 6, 3));
        $this->addPrimarySystem(5, new JumpEngine(4, 20, 4, 30));
		$this->addPrimarySystem(6, new Hangar(4, 4, 2));
		$this->addPrimarySystem(7, new AmmoMissileRackO(3, 0, 0, 0, 360, $ammoMagazine, false));

		$this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
		$this->addFrontSystem(9, new Thruster(3, 8, 0, 2, 1));
		$this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(11, new CargoBay(2, 24));

		$this->addAftSystem(12, new Thruster(3, 10, 0, 3, 2));
		$this->addAftSystem(13, new Thruster(3, 10, 0, 3, 2));
		$this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 90, 270));

		$this->addLeftSystem(15, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(16, new CargoBay(2, 24));

		$this->addRightSystem(17, new Thruster(3, 15, 0, 5, 4));
		$this->addRightSystem(18, new CargoBay(2, 24));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 3, 48));
        $this->addAftSystem(20, new Structure( 3, 42));
        $this->addLeftSystem(21, new Structure( 3, 55));
        $this->addRightSystem(22, new Structure( 3, 55));
        $this->addPrimarySystem(24, new Structure( 4, 48));
		
	
		$this->hitChart = array(
                0=> array(
                        10 => "Structure",
                        11 => "Jump Engine",
                        12 => "Class-O Missile Rack",
                        14 => "ELINT Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        7 => "Light Particle Beam",
                        10 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        10 => "Light Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        5 => "Thruster",
                        8 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
                        8 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
