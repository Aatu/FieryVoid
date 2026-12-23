<?php declare(strict_types=1);
class CircasianKiralinaUpgrade extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 875;
		$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianKiralinaUpgrade";
        $this->imagePath = "img/ships/EscalationWars/CircasianKiralina.png";
			$this->canvasSize = 300; //img has 300px per side
		$this->unofficial = true;
        $this->shipClass = "Kiralina Jump Ship (1962 Refit)";
			$this->variantOf = "Kiralina Jump Ship";
			$this->occurence = "common";
        $this->fighters = array("normal"=>12);
			$this->limited = 10;
		$this->isd = 1962;
	    
        $this->Enormous = true;
        $this->forwardDefense = 17;
        $this->sideDefense = 20;
		
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 4;
        $this->rollcost = 5; 
        $this->pivotcost = 8;    

        $this->iniativebonus = -2*5; //-2 Ini
         
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 28, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(3, 25, 6, 8));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 8, 5));
		$this->addPrimarySystem(4, new Hangar(3, 18, 6));
		$this->addPrimarySystem(5, new JumpEngine(4, 20, 5, 36));

        $this->addFrontSystem(6, new Thruster(3, 15, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(3, 15, 0, 2, 1));
		$this->addFrontSystem(8, new CargoBay(2, 30));
		$this->addFrontSystem(9, new CargoBay(2, 30));
		$this->addFrontSystem(10, new EWHeavyRocketLauncher(2, 6, 2, 270, 90));
		$this->addFrontSystem(11, new EWHeavyRocketLauncher(2, 6, 2, 270, 90));
		$this->addFrontSystem(12, new LightParticleBeamShip(1, 2, 1, 240, 60));
		$this->addFrontSystem(13, new LightParticleBeamShip(1, 2, 1, 300, 120));

		
        $this->addAftSystem(14, new Thruster(2, 16, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(2, 16, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(2, 16, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(2, 16, 0, 2, 2));
		$this->addAftSystem(18, new LightParticleBeamShip(1, 2, 1, 180, 360));
		$this->addAftSystem(19, new LightParticleBeamShip(1, 2, 1, 120, 300));
		$this->addAftSystem(20, new LightParticleBeamShip(1, 2, 1, 60, 240));
		$this->addAftSystem(21, new LightParticleBeamShip(1, 2, 1, 0, 180));
		$this->addAftSystem(22, new CargoBay(2, 50));
        
		$this->addLeftSystem(23, new Thruster(2, 20, 0, 6, 3));
		$this->addLeftSystem(24, new CargoBay(3, 30));
		$this->addLeftSystem(25, new EWRocketLauncher(1, 4, 1, 180, 360));
		$this->addLeftSystem(26, new EWRocketLauncher(1, 4, 1, 180, 360));
		$this->addLeftSystem(27, new EWRocketLauncher(1, 4, 1, 180, 360));
		
		$this->addRightSystem(28, new Thruster(2, 20, 0, 6, 4));
		$this->addRightSystem(29, new CargoBay(3, 30));
		$this->addRightSystem(30, new EWRocketLauncher(1, 4, 1, 0, 180));
		$this->addRightSystem(31, new EWRocketLauncher(1, 4, 1, 0, 180));
		$this->addRightSystem(32, new EWRocketLauncher(1, 4, 1, 0, 180));


        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(33, new Structure( 3, 60));
        $this->addAftSystem(34, new Structure( 3, 62));
        $this->addLeftSystem(35, new Structure( 3, 90));
        $this->addRightSystem(36, new Structure( 3, 90));
        $this->addPrimarySystem(38, new Structure( 3, 84));
		
        $this->hitChart = array(
			0=> array(
					8 => "Structure",
					11 => "Jump Engine",
					13 => "ELINT Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Heavy Rocket Launcher",
					8 => "Light Particle Beam",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Light Particle Beam",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Rocket Launcher",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Rocket Launcher",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
             ),
        );
    }
}

?>
