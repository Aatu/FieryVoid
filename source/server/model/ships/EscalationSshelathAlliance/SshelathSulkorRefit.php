<?php declare(strict_types=1);
class SshelathSulkorRefit extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 525;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathSulkorRefit";
        $this->imagePath = "img/ships/EscalationWars/SshelathSulkor.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Sulkor Scout Destroyer (1982 Refit)";
			$this->variantOf = "Karaut Stealth Destroyer";
			$this->occurence = "uncommon";		
			$this->unofficial = true;
			$this->limited = 33;
        $this->isd = 1982;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
        
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(4, 16, 4, 8));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new Thruster(3, 10, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(3, 10, 0, 5, 4));
      
        $this->addFrontSystem(7, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(2, 8, 0, 3, 1));
		$this->addFrontSystem(9, new LaserCutter(2, 6, 4, 240, 360));
		$this->addFrontSystem(10, new LaserCutter(2, 6, 4, 300, 60));
		$this->addFrontSystem(11, new LaserCutter(2, 6, 4, 300, 60));
		$this->addFrontSystem(12, new LaserCutter(2, 6, 4, 0, 120));
		$this->addFrontSystem(13, new LightParticleBeamShip(2, 2, 1, 240, 120));
                
        $this->addAftSystem(14, new Thruster(3, 16, 0, 9, 2));
        $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 90, 270));
        $this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 90, 270));
        $this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addAftSystem(19, new JumpEngine(4, 10, 3, 40));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 4, 44));
        $this->addAftSystem(21, new Structure( 4, 48));
        $this->addPrimarySystem(23, new Structure( 5, 48));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "Thruster",
                    13 => "ELINT Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
					8 => "Laser Cutter",
					9 => "Light Particle Beam",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    5 => "Thruster",
                    7 => "Jump Engine",
					11 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
