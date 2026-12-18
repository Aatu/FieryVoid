<?php declare(strict_types=1);
class CircasianIlostaLaser extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianIlostaLaser";
        $this->imagePath = "img/ships/EscalationWars/CircasianIlustris.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Ilosta Laser Destroyer";
			$this->variantOf = "Ilustris Heavy Destroyer";
			$this->occurence = "unique";
			$this->unofficial = true;
        $this->isd = 1951;

		$this->critRollMod += 1;
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';
		$this->enhancementOptionsDisabled[] = 'IMPR_REA';
		
//		$this->notes = "Power fluctuations. Rolls for reactor critical every turn with +5% penalty. Effect lasts one turn.";
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
         
		$reactor = new Reactor(3, 12, 0, 0);
			$reactor->markPowerFlux();
			$this->addPrimarySystem($reactor);
//        $this->addPrimarySystem(new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(new Scanner(3, 10, 4, 5));
        $this->addPrimarySystem(new Engine(3, 13, 0, 10, 4));
        $this->addPrimarySystem(new Hangar(3, 2, 2));
        $this->addPrimarySystem(new Thruster(2, 10, 0, 4, 3));
        $this->addPrimarySystem(new Thruster(2, 10, 0, 4, 4));
      
        $this->addFrontSystem(new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(new Thruster(2, 8, 0, 3, 1));
		$this->addFrontSystem(new LightLaser(2, 4, 3, 300, 60));
		$this->addFrontSystem(new LightLaser(2, 4, 3, 300, 60));
		$this->addFrontSystem(new EWProtoMedLaser(3, 6, 6, 300, 60));
		$this->addFrontSystem(new LightParticleBeamShip(2, 2, 1, 240, 360));
		$this->addFrontSystem(new LightParticleBeamShip(2, 2, 1, 0, 120));
                
        $this->addAftSystem(new Thruster(2, 6, 0, 2, 2));
        $this->addAftSystem(new Thruster(3, 7, 0, 3, 2));
		$this->addAftSystem(new LightParticleBeamShip(2, 2, 1, 180, 300));
        $this->addAftSystem(new EWProtoMedLaser(3, 6, 6, 300, 360));
        $this->addAftSystem(new EWProtoMedLaser(3, 6, 6, 0, 60));
		$this->addAftSystem(new LightParticleBeamShip(2, 2, 1, 60, 180));
        $this->addAftSystem(new Thruster(3, 7, 0, 3, 2));
        $this->addAftSystem(new Thruster(2, 6, 0, 2, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 3, 48));
        $this->addAftSystem(new Structure( 3, 42));
        $this->addPrimarySystem(new Structure( 3, 46));
		
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    12 => "Thruster",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					6 => "Light Laser",
					8 => "Proto Medium Laser",
					11 => "Light Particle Beam",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Proto Medium Laser",
                    10 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
