<?php declare(strict_types=1);
class SshelathAlvekaRefitAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 415;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathAlvekaRefitAM";
        $this->imagePath = "img/ships/EscalationWars/SshelathAlveka.png";
        $this->shipClass = "Alveka Scout (1960 Refit)";
			$this->variantOf = "Alveka Scout";
			$this->occurence = "common";		
        $this->limited = 33;
        $this->shipSizeClass = 3;
		$this->canvasSize = 165; //img has 200px per side
		$this->unofficial = true;

		$this->isd = 1960;

	    $this->notes = 'Atmospheric capable';
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(12); //pass magazine capacity - class-SO launchers hold 12 rounds per mount
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 12); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        
        $this->addPrimarySystem(1, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(3, new ELINTScanner(4, 15, 5, 7));
        $this->addPrimarySystem(4, new Engine(4, 13, 0, 8, 5));
		$this->addPrimarySystem(5, new Hangar(4, 4, 2));
		
        $this->addFrontSystem(6, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(2, 8, 0, 3, 1));
		$this->addFrontSystem(8, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addFrontSystem(9, new LightParticleBeamShip(1, 2, 1, 300, 120));
		$this->addFrontSystem(10, new AmmoMissileRackSO(2, 0, 0, 240, 120, $ammoMagazine, false));

        $this->addAftSystem(11, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(3, 14, 0, 4, 2));
		$this->addAftSystem(13, new JumpEngine(3, 10, 3, 40));

        $this->addLeftSystem(14, new EWLightGaussCannon(3, 6, 3, 240, 60));
		$this->addLeftSystem(15, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(16, new LightParticleBeamShip(1, 2, 1, 180, 360));
        $this->addLeftSystem(17, new Thruster(2, 13, 0, 4, 3));

        $this->addRightSystem(18, new EWLightGaussCannon(3, 6, 3, 300, 120));
		$this->addRightSystem(19, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addRightSystem(20, new LightParticleBeamShip(1, 2, 1, 0, 180));
        $this->addRightSystem(21, new Thruster(2, 13, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(3, 34));
        $this->addAftSystem(23, new Structure(3, 36));
        $this->addLeftSystem(24, new Structure(3, 36));
        $this->addRightSystem(25, new Structure(3, 36));
        $this->addPrimarySystem(27, new Structure(4, 30));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					11 => "ELINT Scanner",
					14 => "Engine",
					16 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					8 => "Class-SO Missile Rack",
					11 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					10 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Light Gauss Cannon",
					8 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Light Gauss Cannon",
					8 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
