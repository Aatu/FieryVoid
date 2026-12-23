<?php declare(strict_types=1);
class SshelathSkreltoraRefitAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 430;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathSkreltoraRefitAM";
        $this->imagePath = "img/ships/EscalationWars/SshelathSkraltna.png";
        $this->shipClass = "Skreltora Missile Cruiser (1944 Refit)";
			$this->variantOf = "Skraltna Assault Cruiser";
			$this->occurence = "uncommon";		        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 200px per side
		$this->unofficial = true;

		$this->fighters = array("medium"=>6);

		$this->isd = 1944;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(48); //pass magazine capacity - class-SO launchers hold 12 rounds per mount
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 48); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        
        $this->addPrimarySystem(1, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 12, 3, 5));
        $this->addPrimarySystem(4, new Engine(3, 11, 0, 9, 5));
		$this->addPrimarySystem(5, new Hangar(3, 8, 6));
		
        $this->addFrontSystem(6, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(2, 8, 0, 3, 1));
		$this->addFrontSystem(8, new AmmoMissileRackSO(2, 0, 0, 270, 90, $ammoMagazine, false));
		$this->addFrontSystem(9, new AmmoMissileRackSO(2, 0, 0, 270, 90, $ammoMagazine, false));
		$this->addFrontSystem(10, new LightRailGun(2, 6, 3, 300, 60));

        $this->addAftSystem(11, new Thruster(2, 26, 0, 9, 2));
		$this->addAftSystem(12, new LightRailGun(2, 6, 3, 120, 240));
		$this->addAftSystem(13, new LightRailGun(2, 6, 3, 120, 240));

		$this->addLeftSystem(14, new AmmoMissileRackSO(3, 0, 0, 240, 60, $ammoMagazine, false));
		$this->addLeftSystem(15, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(16, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(17, new LightParticleBeamShip(1, 2, 1, 180, 360));
        $this->addLeftSystem(18, new Thruster(2, 13, 0, 4, 3));

		$this->addRightSystem(19, new AmmoMissileRackSO(3, 0, 0, 300, 120, $ammoMagazine, false));
		$this->addRightSystem(20, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addRightSystem(21, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addRightSystem(22, new LightParticleBeamShip(1, 2, 1, 0, 180));
        $this->addRightSystem(23, new Thruster(2, 13, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure(3, 36));
        $this->addAftSystem(25, new Structure(3, 35));
        $this->addLeftSystem(26, new Structure(3, 32));
        $this->addRightSystem(27, new Structure(3, 32));
        $this->addPrimarySystem(29, new Structure(3, 30));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					7 => "Class-SO Missile Rack",
					9 => "Light Railgun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Light Railgun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Class-SO Missile Rack",
					9 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Class-SO Missile Rack",
					9 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
