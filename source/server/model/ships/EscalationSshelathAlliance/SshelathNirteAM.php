<?php declare(strict_types=1);
class SshelathNirteAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 475;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathNirteAM";
        $this->imagePath = "img/ships/EscalationWars/SshelathNirte.png";
        $this->shipClass = "Nirte Medium Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 150; //img has 200px per side
		$this->unofficial = true;

		$this->isd = 1945;
		$this->fighters = array("light"=>6);
	
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1.0;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(24); //pass magazine capacity - class-SO launchers hold 12 rounds per mount
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 24); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        
        $this->addPrimarySystem(1, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 3, 5));
        $this->addPrimarySystem(4, new Engine(4, 13, 0, 7, 4));
		$this->addPrimarySystem(5, new Hangar(4, 8, 6));
   
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new LaserCutter(3, 6, 4, 300, 360));
        $this->addFrontSystem(9, new LaserCutter(3, 6, 4, 0, 60));
        $this->addFrontSystem(10, new EWLightGaussCannon(2, 6, 3, 240, 120));

        $this->addAftSystem(11, new Thruster(3, 20, 0, 7, 2));
		$this->addAftSystem(12, new LightLaser(2, 4, 3, 180, 300));
		$this->addAftSystem(13, new EWLightGaussCannon(2, 6, 3, 180, 300));
		$this->addAftSystem(14, new EWLightGaussCannon(2, 6, 3, 60, 180));
		$this->addAftSystem(15, new LightLaser(2, 4, 3, 60, 180));

		$this->addLeftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(18, new AmmoMissileRackSO(3, 0, 0, 240, 60, $ammoMagazine, false));
        $this->addLeftSystem(19, new Thruster(3, 13, 0, 3, 3));

		$this->addRightSystem(20, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(21, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(22, new AmmoMissileRackSO(3, 0, 0, 300, 120, $ammoMagazine, false));
        $this->addRightSystem(23, new Thruster(3, 13, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure(3, 35));
        $this->addAftSystem(25, new Structure(3, 36));
        $this->addLeftSystem(26, new Structure(3, 40));
        $this->addRightSystem(27, new Structure(3, 40));
        $this->addPrimarySystem(29, new Structure(4, 36));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					12 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Laser Cutter",
					8 => "Light Gauss Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					8 => "Light Gauss Cannon",
					10 => "Light Laser",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Class-SO Missile Rack",
					10 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Class-SO Missile Rack",
					10 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
