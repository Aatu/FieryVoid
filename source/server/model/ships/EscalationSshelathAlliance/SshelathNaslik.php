<?php declare(strict_types=1);
class SshelathNaslik extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 400;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathNaslik";
        $this->imagePath = "img/ships/EscalationWars/SshelathNirte.png";
        $this->shipClass = "Naslik Escort Carrier";
			$this->variantOf = "Nirte Medium Cruiser";
			$this->occurence = "common";		
        $this->shipSizeClass = 3;
		$this->canvasSize = 150; //img has 200px per side
		$this->unofficial = true;

		$this->isd = 1962;
		$this->fighters = array("light"=>24);
	
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1.0;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 7, 4));
		$this->addPrimarySystem(4, new Hangar(4, 14, 6));
   
        $this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 0, 120));
        $this->addFrontSystem(9, new EWLightGaussCannon(2, 6, 3, 240, 120));

        $this->addAftSystem(10, new Thruster(3, 20, 0, 7, 2));
		$this->addAftSystem(11, new LightParticleBeamShip(2, 2, 1, 180, 300));
		$this->addAftSystem(12, new EWLightGaussCannon(2, 6, 3, 180, 300));
		$this->addAftSystem(13, new EWLightGaussCannon(2, 6, 3, 60, 180));
		$this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 60, 180));

		$this->addLeftSystem(15, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addLeftSystem(17, new Hangar(3, 6, 6));
        $this->addLeftSystem(18, new Thruster(3, 13, 0, 3, 3));

		$this->addRightSystem(19, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(20, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(21, new Hangar(3, 6, 6));
        $this->addRightSystem(22, new Thruster(3, 13, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure(3, 35));
        $this->addAftSystem(24, new Structure(3, 36));
        $this->addLeftSystem(25, new Structure(3, 40));
        $this->addRightSystem(26, new Structure(3, 40));
        $this->addPrimarySystem(28, new Structure(4, 36));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					12 => "Scanner",
					15 => "Engine",
					18 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Light Particle Beam",
					8 => "Light Gauss Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					8 => "Light Gauss Cannon",
					10 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Hangar",
					10 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Hangar",
					10 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
