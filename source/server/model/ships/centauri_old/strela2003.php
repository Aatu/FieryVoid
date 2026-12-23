<?php declare(strict_types=1);
class Strela2003 extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 440;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Strela2003";
        $this->imagePath = "img/ships/strela.png";
        $this->shipClass = "Strela Light Jump Ship (2003)";
			$this->variantOf = "Strela Light Jump Ship";
        $this->fighters = array("heavy"=>6);
	    $this->isd = 2003;
		$this->limited = 33;  //Limited Deployment
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
         
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(5, 7));
        $this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
		
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new ParticleProjector(2, 6, 1, 240, 60));
        $this->addFrontSystem(10, new ParticleProjector(2, 6, 1, 300, 120));
        $this->addFrontSystem(11, new TacLaser(3, 5, 4, 240, 360));
        $this->addFrontSystem(12, new TacLaser(3, 5, 4, 0, 120));
        
        $this->addAftSystem(13, new Thruster(4, 14, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(4, 14, 0, 4, 2));
        $this->addAftSystem(15, new JumpEngine(3, 15, 3, 25));
        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addAftSystem(19, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addAftSystem(20, new TacLaser(3, 4, 4, 120, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 50));
        $this->addAftSystem(22, new Structure( 4, 50));
        $this->addPrimarySystem(24, new Structure( 5, 40 ));
		
        $this->hitChart = array(
            0=> array(
                    6 => "Structure",
                    9 => "Thruster",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    7 => "Tactical Laser",
                    9 => "Particle Projector",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    4 => "Thruster",
                    6 => "Tactical Laser",
                    8 => "Light Particle Beam",
					9 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
        
    }
}
?>