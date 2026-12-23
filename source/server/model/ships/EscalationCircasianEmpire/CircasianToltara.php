<?php declare(strict_types=1);
class CircasianToltara extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 300;
        $this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianToltara";
        $this->imagePath = "img/ships/EscalationWars/CircasianToltara.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Toltara Destroyer";
			$this->unofficial = true;
        $this->isd = 1942;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
        
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 9, 4, 5));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 10, 4));
        $this->addPrimarySystem(4, new Hangar(3, 2, 2));
		$this->addPrimarySystem(5, new EWDualRocketLauncher(3, 6, 2, 270, 90));
		$this->addPrimarySystem(6, new EWDualRocketLauncher(3, 6, 2, 270, 90));
        $this->addPrimarySystem(7, new Thruster(2, 10, 0, 3, 3));
        $this->addPrimarySystem(8, new Thruster(2, 10, 0, 3, 4));
      
        $this->addFrontSystem(9, new Thruster(2, 6, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(2, 6, 0, 3, 1));
		$this->addFrontSystem(11, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addFrontSystem(12, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addFrontSystem(13, new LightParticleBeamShip(1, 2, 1, 300, 120));
		$this->addFrontSystem(14, new LightParticleBeamShip(1, 2, 1, 300, 120));
                
        $this->addAftSystem(15, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(16, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(17, new LightParticleBeamShip(1, 2, 1, 120, 300));
        $this->addAftSystem(18, new LightParticleBeamShip(1, 2, 1, 60, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 3, 36));
        $this->addAftSystem(20, new Structure( 3, 36));
        $this->addPrimarySystem(22, new Structure( 3, 36));
		
        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
					9 => "Dual Rocket Launcher",
                    12 => "Thruster",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
					9 => "Light Particle Beam",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    9 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
