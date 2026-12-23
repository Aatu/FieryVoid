<?php declare(strict_types=1);
class SshelathSkraltana extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 425;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathSkraltana";
        $this->imagePath = "img/ships/EscalationWars/SshelathSkraltna.png";
        $this->shipClass = "Skraltana Cruiser";
			$this->variantOf = "Skraltna Assault Cruiser";
			$this->occurence = "common";	
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 200px per side
		$this->unofficial = true;

		$this->fighters = array("medium"=>12);

		$this->isd = 1960;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(3, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 11, 0, 9, 5));
		$this->addPrimarySystem(4, new Hangar(3, 14, 6));
		
        $this->addFrontSystem(5, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(2, 8, 0, 3, 1));
		$this->addFrontSystem(7, new RailGun(2, 9, 6, 180, 60));
		$this->addFrontSystem(8, new RailGun(2, 9, 6, 300, 180));
		$this->addFrontSystem(9, new LaserCutter(2, 6, 4, 300, 60));

        $this->addAftSystem(10, new Thruster(2, 26, 0, 9, 2));
		$this->addAftSystem(11, new NexusLightLaserCutter(1, 4, 3, 120, 240));
		$this->addAftSystem(12, new NexusLightLaserCutter(1, 4, 3, 120, 240));
		$this->addAftSystem(13, new EWLightGaussCannon(2, 6, 3, 180, 300));
		$this->addAftSystem(14, new EWLightGaussCannon(2, 6, 3, 60, 180));

        $this->addLeftSystem(15, new EWLightGaussCannon(2, 6, 3, 240, 360));
		$this->addLeftSystem(16, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(17, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(18, new LightParticleBeamShip(1, 2, 1, 180, 360));
        $this->addLeftSystem(19, new Thruster(2, 13, 0, 4, 3));

        $this->addRightSystem(20, new EWLightGaussCannon(2, 6, 3, 0, 120));
		$this->addRightSystem(21, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addRightSystem(22, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addRightSystem(23, new LightParticleBeamShip(1, 2, 1, 0, 180));
        $this->addRightSystem(24, new Thruster(2, 13, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure(3, 36));
        $this->addAftSystem(26, new Structure(3, 35));
        $this->addLeftSystem(27, new Structure(3, 32));
        $this->addRightSystem(28, new Structure(3, 32));
        $this->addPrimarySystem(30, new Structure(4, 30));
		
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
					7 => "Railgun",
					9 => "Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Light Gauss Cannon",
					10 => "Light Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Light Gauss Cannon",
					9 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Light Gauss Cannon",
					9 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
