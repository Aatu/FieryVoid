<?php declare(strict_types=1);
class CircasianNalessinFreighter extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 300;
	$this->faction = "Escalation Wars Support Units";
        $this->phpclass = "CircasianNalessinFreighter";
        $this->imagePath = "img/ships/EscalationWars/CircasianNalessin.png";
        $this->shipClass = "Circasian Nalessin Military Freighter";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;


	$this->isd = 1958;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(3, 4, 2));
		$this->addPrimarySystem(5, new CargoBay(2, 26));
   
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 270, 90));


        $this->addAftSystem(10, new Thruster(2, 8, 0, 2, 2));
        $this->addAftSystem(11, new Thruster(2, 8, 0, 2, 2));
        $this->addAftSystem(12, new Thruster(2, 8, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(2, 8, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(2, 4, 0, 1, 2));
        $this->addAftSystem(15, new Thruster(2, 4, 0, 1, 2));
        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 300));
        $this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 60, 180));


        $this->addLeftSystem(18, new LightParticleCannon(3, 6, 5, 240, 360));
        $this->addLeftSystem(19, new Thruster(3, 13, 0, 5, 3));
		$this->addLeftSystem(20, new CargoBay(2, 26));
		$this->addLeftSystem(21, new CargoBay(2, 26));


        $this->addRightSystem(22, new LightParticleCannon(3, 6, 5, 0, 120));
        $this->addRightSystem(23, new Thruster(3, 13, 0, 5, 4));
		$this->addRightSystem(24, new CargoBay(2, 26));
		$this->addRightSystem(25, new CargoBay(2, 26));

        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure(3, 36));
        $this->addAftSystem(27, new Structure(3, 28));
        $this->addLeftSystem(28, new Structure(3, 40));
        $this->addRightSystem(29, new Structure(3, 40));
        $this->addPrimarySystem(31, new Structure(4, 31));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Cargo Bay",
					12 => "Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					7 => "Thruster",
					9 => "Light Particle Beam",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Light Particle Cannon",
					9 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Light Particle Cannon",
					9 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
