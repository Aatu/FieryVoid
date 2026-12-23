<?php declare(strict_types=1);
class SalbezUshkrit extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 500;
		$this->faction = "Nexus Sal-bez Coalition (early)";
        $this->phpclass = "SalbezUshkrit";
        $this->imagePath = "img/ships/Nexus/salbez_ushkrit3.png";
			$this->canvasSize = 160; //img has 200px per side
        $this->shipClass = "Ush-k'rit Command Cruiser";
			$this->variantOf = "Fel-riz Patrol Cruiser";
			$this->occurence = "rare";
		$this->unofficial = true;
		$this->isd = 2078;
         
        $this->fighters = array("heavy"=>6);

        $this->forwardDefense = 15;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
		$this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(3, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 16, 4, 6));
        $this->addPrimarySystem(3, new Engine(3, 18, 0, 7, 3));
		$this->addPrimarySystem(4, new Hangar(1, 8));
		$this->addAftSystem(5, new Thruster(3, 20, 0, 7, 2));
		$this->addAftSystem(6, new JumpEngine(4, 12, 4, 36));

        $this->addFrontSystem(7, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(2, 10, 0, 3, 1));
		$this->addFrontSystem(9, new LightLaser(2, 4, 3, 240, 360));
		$this->addFrontSystem(10, new LaserCutter(3, 6, 4, 300, 60));
		$this->addFrontSystem(11, new NexusBoltTorpedo(2, 5, 2, 300, 60));
		$this->addFrontSystem(12, new LightLaser(2, 4, 3, 0, 120));
        
		$this->addLeftSystem(13, new Thruster(3, 14, 0, 4, 3));
		$this->addLeftSystem(14, new NexusHeavyLaserCutter(3, 8, 5, 300, 360));
		$this->addLeftSystem(15, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addLeftSystem(16, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(17, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(18, new LightParticleBeamShip(1, 2, 1, 120, 300));

		$this->addRightSystem(19, new Thruster(3, 14, 0, 4, 4));
		$this->addRightSystem(20, new NexusHeavyLaserCutter(3, 8, 5, 0, 60));
		$this->addRightSystem(21, new LightParticleBeamShip(1, 2, 1, 300, 120));
		$this->addRightSystem(22, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addRightSystem(23, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addRightSystem(24, new LightParticleBeamShip(1, 2, 1, 60, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 36));
        $this->addLeftSystem(26, new Structure( 4, 36));
        $this->addRightSystem(27, new Structure( 4, 36));
        $this->addPrimarySystem(29, new Structure( 4, 36));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "2:Jump Engine",
                    12 => "2:Thruster",
					14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
					7 => "Laser Cutter",
					9 => "Light Laser",
					11 => "Bolt Torpedo",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
					7 => "Heavy Laser Cutter",
					11 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    5 => "Thruster",
					7 => "Heavy Laser Cutter",
					11 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>