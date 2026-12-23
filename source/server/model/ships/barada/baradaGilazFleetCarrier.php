<?php declare(strict_types=1);
class baradaGilazFleetCarrier extends BaseShip{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 850;
		$this->faction = "Barada Imperium";
		$this->shipClass = "Gilaz Fleet Carrier";
		$this->phpclass = "baradaGilazFleetCarrier";
		$this->imagePath = "img/ships/baradaGilazFleetCarrier.png";
		$this->canvasSize = 280;
		$this->shipSizeClass = 3;
		$this->limited = 33;
		$this->fighters = array("LCVs"=>4,"normal"=>72);
		$this->isd = 2217;
		$this->unofficial = true;


		$this->forwardDefense = 15;
		$this->sideDefense = 17;

		$this->turncost = 1.0;
		$this->turndelaycost = 1.0;
		$this->accelcost = 4;
		$this->rollcost = 3;
		$this->pivotcost = 3;
		$this->iniativebonus = 0 *5;

		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 20, 3, 5));
		$this->addPrimarySystem(3, new Engine(5, 16, 0, 4, 4));
		$GilazHangar = new Hangar(5, 74, 12);
		$GilazHangar->directions = array(0, 1, 5); 
		$this->addPrimarySystem(4, $GilazHangar);
		$this->addPrimarySystem(5, new JumpEngine(5, 10, 2, 40)); 


        $this->addFrontSystem(6, new StdParticleBeam(2, 4, 1, 270, 90));
		$this->addFrontSystem(7, new StdParticleBeam(2, 4, 1, 270, 90));
		$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(10, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(11, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(12, new Thruster(4, 6, 0, 2, 1));
		$this->addFrontSystem(13, new Thruster(4, 6, 0, 2, 1));
			
		$this->addAftSystem(14, new StdParticleBeam(2, 4, 1, 90, 270));
        $this->addAftSystem(15, new StdParticleBeam(2, 4, 1, 90, 270));
		$this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 90, 270));
		$this->addAftSystem(18, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(19, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(20, new Thruster(4, 6, 0, 2, 2));
		$this->addAftSystem(21, new Thruster(4, 6, 0, 2, 2));


        $this->addLeftSystem(22, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(23, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(24, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addLeftSystem(25, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addLeftSystem(26, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(27, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(28, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addLeftSystem(29, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addLeftSystem(30, new LightParticleBeamShip(2, 2, 1, 120, 300));
		$this->addLeftSystem(31, new Thruster(4, 6, 0, 2, 3));
		$this->addLeftSystem(32, new Thruster(4, 6, 0, 2, 3));
		$this->addLeftSystem(33, new Thruster(4, 6, 0, 2, 3));
		$LCVRail = new DockingCollar(3, 6);
        $LCVRail->displayName = "LCV Rail";
        $this->addLeftSystem(34, $LCVRail);
        $LCVRail = new DockingCollar(3, 6);
        $LCVRail->displayName = "LCV Rail";
        $this->addLeftSystem(35, $LCVRail);

        $this->addRightSystem(36, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(37, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(38, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addRightSystem(39, new LightParticleBeamShip(2, 2, 1, 300, 120));
		$this->addRightSystem(40, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(41, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(42, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(43, new LightParticleBeamShip(2, 2, 1, 60, 240));
		$this->addRightSystem(44, new LightParticleBeamShip(2, 2, 1, 60, 240));
		$this->addRightSystem(45, new Thruster(4, 6, 0, 2, 4));
		$this->addRightSystem(46, new Thruster(4, 6, 0, 2, 4));
		$this->addRightSystem(47, new Thruster(4, 6, 0, 2, 4));
		$LCVRail = new DockingCollar(3, 6);
        $LCVRail->displayName = "LCV Rail";
        $this->addRightSystem(48, $LCVRail);
        $LCVRail = new DockingCollar(3, 6);
        $LCVRail->displayName = "LCV Rail";
        $this->addRightSystem(49, $LCVRail);

		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(50, new Structure(5, 62));
		$this->addAftSystem(51, new Structure(5, 58));
		$this->addLeftSystem(52, new Structure(5, 55));
		$this->addRightSystem(53, new Structure(5, 55));
		$this->addPrimarySystem(55, new Structure(4, 50));

		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				11 => "Jump Engine",
				13 => "Scanner",
				15 => "Engine",
				18 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				7 => "Light Particle Beam",
				10 => "Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				7 => "Thruster",
				10 => "Light Particle Beam",
				13 => "Standard Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				5 => "Thruster",
				7 => "Light Particle Beam",
				11 => "Light Particle Beam",
				13 => "LCV Rail",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				5 => "Thruster",
				7 => "Light Particle Beam",
				11 => "Light Particle Beam",
				13 => "LCV Rail",
				18 => "Structure",
				20 => "Primary",
			),
		);
	}
}



?>
