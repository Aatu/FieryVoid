<?php declare(strict_types=1);
class CircasianThraceJumpcruiser extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 475;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianThraceJumpcruiser";
        $this->imagePath = "img/ships/EscalationWars/CircasianThraceJumpcruiser.png";
        $this->shipClass = "Thrace Jump Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;
		
		$this->fighters = array("normal"=>6);


		$this->isd = 1975;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(4, 8, 6));
   
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(8, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 300, 120));
        $this->addFrontSystem(11, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(12, new MediumPlasma(3, 5, 3, 300, 60));

        $this->addAftSystem(13, new Thruster(3, 16, 0, 6, 2));
        $this->addAftSystem(14, new Thruster(3, 16, 0, 6, 2));
        $this->addAftSystem(15, new JumpEngine(3, 11, 3, 36));
        $this->addAftSystem(16, new ParticleCannon(2, 8, 7, 180, 240));
        $this->addAftSystem(17, new ParticleCannon(2, 8, 7, 120, 180));
		$this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addAftSystem(19, new LightParticleBeamShip(2, 2, 1, 60, 240));
		
		$this->addLeftSystem(20, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(21, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addLeftSystem(22, new ParticleCannon(3, 8, 7, 300, 360));
        $this->addLeftSystem(23, new Thruster(3, 15, 0, 4, 3));

		$this->addRightSystem(24, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(25, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(26, new ParticleCannon(3, 8, 7, 0, 60));
        $this->addRightSystem(27, new Thruster(3, 15, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure(4, 40));
        $this->addAftSystem(29, new Structure(4, 40));
        $this->addLeftSystem(30, new Structure(4, 44));
        $this->addRightSystem(31, new Structure(4, 44));
        $this->addPrimarySystem(33, new Structure(4, 45));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Scanner",
					14 => "Engine",
					16 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					6 => "Medium Plasma Cannon",
					8 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Particle Cannon",
					9 => "Light Particle Beam",
					11 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Particle Cannon",
					9 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Particle Cannon",
					9 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
