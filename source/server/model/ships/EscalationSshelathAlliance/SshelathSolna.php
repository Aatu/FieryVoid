<?php declare(strict_types=1);

class SshelathSolna extends BaseShipNoAft{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 350;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathSolna";
        $this->imagePath = "img/ships/EscalationWars/SshelathSolna.png";
        $this->shipClass = "Solna Light Cruiser";
        $this->isd = 1957;
        $this->canvasSize = 160;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(3, 2, 1));
        $this->addAftSystem(5, new Thruster(3, 18, 0, 8, 2));

        $this->addFrontSystem(6, new Railgun(2, 9, 6, 270, 90));
		$this->addFrontSystem(7, new LightLaser(2, 4, 3, 240, 360));
		$this->addFrontSystem(8, new LightLaser(2, 4, 3, 0, 120));
        $this->addFrontSystem(9, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(2, 8, 0, 3, 1));

        $this->addLeftSystem(11, new LaserCutter(2, 6, 4, 300, 360));
        $this->addLeftSystem(12, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addLeftSystem(13, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addLeftSystem(14, new LightLaser(2, 4, 3, 180, 300));
        $this->addLeftSystem(15, new Thruster(2, 10, 0, 3, 3));

        $this->addRightSystem(16, new LaserCutter(2, 6, 4, 0, 60));
        $this->addRightSystem(17, new LightParticleBeamShip(2, 2, 1, 300, 120));
        $this->addRightSystem(18, new LightParticleBeamShip(2, 2, 1, 60, 240));
		$this->addRightSystem(19, new LightLaser(2, 4, 3, 60, 180));
        $this->addRightSystem(20, new Thruster(2, 10, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 3, 32));
        $this->addLeftSystem(22, new Structure( 3, 30));
        $this->addRightSystem(23, new Structure( 3, 30));
        $this->addPrimarySystem(25, new Structure( 4, 30));
    
            $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "2:Thruster",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				7 => "Railgun",
        				9 => "Light Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				6 => "Laser Cutter",
        				7 => "Light Laser",
                        10 => "Light Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				6 => "Laser Cutter",
        				7 => "Light Laser",
                        10 => "Light Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
