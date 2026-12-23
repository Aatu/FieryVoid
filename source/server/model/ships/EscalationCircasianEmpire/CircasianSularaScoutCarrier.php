<?php declare(strict_types=1);
class CircasianSularaScoutCarrier extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 575;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianSularaScoutCarrier";
        $this->imagePath = "img/ships/EscalationWars/CircasianMisha.png";
        $this->shipClass = "Sulara Scout Carrier";
			$this->variantOf = "Misha Jump Carrier";
			$this->occurence = "rare";		
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;
		
		$this->fighters = array("medium"=>18);


	$this->isd = 1986;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(4, 20, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(5, 20, 12));
        $this->addPrimarySystem(5, new JumpEngine(4, 15, 3, 32));
		
   
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(8, new EWGatlingParticleBeam(2, 4, 3, 240, 60));
        $this->addFrontSystem(9, new EWGatlingParticleBeam(2, 4, 3, 300, 120));
        $this->addFrontSystem(10, new EWParticleMaul(3, 8, 3, 300, 60));
        $this->addFrontSystem(11, new EWParticleMaul(3, 8, 3, 300, 60));

        $this->addAftSystem(12, new Thruster(3, 15, 0, 6, 2));
        $this->addAftSystem(13, new Thruster(3, 15, 0, 6, 2));
        $this->addAftSystem(14, new EWParticleMaul(3, 8, 3, 120, 240));
        $this->addAftSystem(15, new EWParticleMaul(3, 8, 3, 120, 240));
		
		$this->addLeftSystem(16, new EWGatlingParticleBeam(2, 4, 3, 180, 360));
		$this->addLeftSystem(17, new EWGatlingParticleBeam(2, 4, 3, 180, 360));
        $this->addLeftSystem(18, new Thruster(3, 15, 0, 4, 3));

		$this->addRightSystem(19, new EWGatlingParticleBeam(2, 4, 3, 0, 180));
		$this->addRightSystem(20, new EWGatlingParticleBeam(2, 4, 3, 0, 180));
        $this->addRightSystem(21, new Thruster(3, 15, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(4, 42));
        $this->addAftSystem(23, new Structure(4, 42));
        $this->addLeftSystem(24, new Structure(4, 48));
        $this->addRightSystem(25, new Structure(4, 48));
        $this->addPrimarySystem(27, new Structure(4, 42));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Jump Engine",
					12 => "ELINT Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					6 => "Gatling Particle Beam",
					9 => "Particle Maul",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Particle Maul",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Gatling Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Gatling Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
