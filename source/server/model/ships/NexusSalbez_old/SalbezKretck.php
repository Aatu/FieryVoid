<?php declare(strict_types=1);
class SalbezKretck extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "Nexus Sal-bez Coalition (early)";
        $this->phpclass = "SalbezKretck";
        $this->imagePath = "img/ships/Nexus/salbez_kretck3.png";
			$this->canvasSize = 120; //img has 200px per side
        $this->shipClass = "Kre'tck Carrier";
			$this->variantOf = "Fel-riz Patrol Cruiser";
			$this->occurence = "uncommon";
		$this->unofficial = true;
		$this->isd = 2102;
         
        $this->fighters = array("heavy"=>12);

        $this->forwardDefense = 15;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
		$this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(3, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 16, 4, 6));
        $this->addPrimarySystem(3, new Engine(3, 18, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(1, 8, 6));
		$this->addAftSystem(5, new Thruster(3, 20, 0, 7, 2));

        $this->addFrontSystem(6, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(2, 10, 0, 3, 1));
		$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 240, 360));
		$this->addFrontSystem(9, new LightLaser(2, 4, 3, 240, 360));
		$this->addFrontSystem(10, new Hangar(3, 6, 6));
		$this->addFrontSystem(11, new LightLaser(2, 4, 3, 0, 120));
		$this->addFrontSystem(12, new LightParticleBeamShip(2, 2, 1, 0, 120));
        
		$this->addLeftSystem(13, new Thruster(3, 14, 0, 4, 3));
		$this->addLeftSystem(14, new LaserCutter(3, 6, 4, 240, 360));
		$this->addLeftSystem(15, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addLeftSystem(16, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(17, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addLeftSystem(18, new LightParticleBeamShip(1, 2, 1, 120, 300));

		$this->addRightSystem(19, new Thruster(3, 14, 0, 4, 4));
		$this->addRightSystem(20, new LaserCutter(3, 6, 4, 0, 120));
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
                    9 => "Structure",
                    11 => "2:Thruster",
					13 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
					7 => "Hangar",
					9 => "Light Laser",
					11 => "Light Particle Beam",
					18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
					7 => "Laser Cutter",
					10 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
			),
            4=> array(
                    5 => "Thruster",
					7 => "Laser Cutter",
					10 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );

		
    }
}
?>