<?php declare(strict_types=1);
class SshelathNakesra extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathNakesra";
        $this->imagePath = "img/ships/EscalationWars/SshelathNasarra.png";
        $this->shipClass = "Nakesra Battlecruiser";
			$this->variantOf = "Nasarra Attack Cruiser";
			$this->occurence = "rare";		
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 200px per side
		$this->unofficial = true;

 		$this->isd = 1974;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 10;
        
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 12, 4));
		$this->addPrimarySystem(4, new Hangar(3, 1, 1));
		
        $this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(9, new NexusHeavyLaserCutter(3, 8, 5, 300, 60));
		$this->addFrontSystem(10, new NexusHeavyLaserCutter(3, 8, 5, 300, 60));

        $this->addAftSystem(11, new Thruster(3, 20, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(3, 20, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(3, 20, 0, 4, 2));

        $this->addLeftSystem(14, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(15, new NexusHeavyLaserCutter(3, 8, 5, 240, 360));
		$this->addLeftSystem(16, new NexusHeavyLaserCutter(3, 8, 5, 240, 360));
        $this->addLeftSystem(17, new Thruster(3, 15, 0, 5, 3));

        $this->addRightSystem(18, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(19, new NexusHeavyLaserCutter(3, 8, 5, 0, 120));
		$this->addRightSystem(20, new NexusHeavyLaserCutter(3, 8, 5, 0, 120));
        $this->addRightSystem(21, new Thruster(3, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(4, 36));
        $this->addAftSystem(23, new Structure(4, 36));
        $this->addLeftSystem(24, new Structure(4, 36));
        $this->addRightSystem(25, new Structure(4, 36));
        $this->addPrimarySystem(27, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					13 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Light Particle Beam",
					10 => "Heavy Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					9 => "Thruster",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Light Particle Beam",
					10 => "Heavy Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Light Particle Beam",
					10 => "Heavy Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
