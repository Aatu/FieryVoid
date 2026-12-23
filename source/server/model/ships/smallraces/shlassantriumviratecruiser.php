<?php declare(strict_types=1);
class shlassanTriumvirateCruiser extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Small Races";
		$this->phpclass = "shlassanTriumvirateCruiser";
		$this->imagePath = "img/ships/shlassanTriumvirate.png";
		$this->shipClass = "Sh'lassan Triumvirate Cruiser";
		$this->shipSizeClass = 3;
	    $this->isd = 2258;
	    $this->limited = 33; //Limited Deployment
		$this->unofficial = true;
		
		$this->notes = "Only 3 exist.";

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
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 240); //add full load of basic missiles
		
		$this->addPrimarySystem(1, new Reactor(4, 15, 0, 0));
		$this->addPrimarySystem(2, new CnC(4, 15, 0, 0));
		$this->addPrimarySystem(3, new Scanner(5, 16, 3, 6));
		$this->addPrimarySystem(4, new Engine(5, 16, 0, 8, 3));
		$this->addPrimarySystem(5, new JumpEngine(5, 20, 4, 24));
		$this->addPrimarySystem(6, new Hangar(4, 4, 2));
		$this->addPrimarySystem(7, new AmmoMissileRackS(3, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		

		$this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(9, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 300, 60));
        $this->addFrontSystem(11, new GaussCannon(2, 10, 4, 240, 120));
		$this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 300, 60));
		$this->addFrontSystem(13, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addFrontSystem(14, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addFrontSystem(15, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addFrontSystem(16, new LightParticleBeamShip(2, 2, 1, 300, 120));

		$this->addAftSystem(17, new Thruster(4, 12, 0, 4, 2));
		$this->addAftSystem(18, new Thruster(4, 12, 0, 4, 2));
		$this->addAftSystem(19, new StdParticleBeam(2, 4, 1, 120, 240));
		$this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addAftSystem(21, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addAftSystem(22, new LightParticleBeamShip(2, 2, 1, 60, 240));
		$this->addAftSystem(23, new LightParticleBeamShip(2, 2, 1, 60, 240));
		$this->addAftSystem(24, new StdParticleBeam(2, 4, 1, 120, 240));

		$this->addLeftSystem(25, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(26, new GaussCannon(2, 10, 4, 300, 360));
		$this->addLeftSystem(27, new StdParticleBeam(2, 4, 1, 180, 360));

		$this->addRightSystem(28, new Thruster(3, 15, 0, 5, 4));
		$this->addRightSystem(29, new GaussCannon(2, 10, 4, 0, 60));
		$this->addRightSystem(30, new StdParticleBeam(2, 4, 1, 0, 180));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(31, new Structure( 4, 48));
		$this->addAftSystem(32, new Structure( 3, 42));
		$this->addLeftSystem(33, new Structure( 4, 55));
		$this->addRightSystem(34, new Structure( 4, 55));
		$this->addPrimarySystem(36, new Structure( 4, 48));
		
		
		$this->hitChart = array(
                0=> array(
                        10 => "Structure",
                        11 => "Jump Engine",
                        12 => "Class-S Missile Rack",
                        14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        7 => "Standard Particle Beam",
                        8 => "Gauss Cannon",
                        11 => "Light Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Standard Particle Beam",
                        11 => "Light Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        6 => "Gauss Cannon",
                        8 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        6 => "Gauss Cannon",
                        8 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
