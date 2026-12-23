<?php declare(strict_types=1);
class Nota extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "Abbai Matriarchate (WotCR)";
        $this->phpclass = "Nota";
        $this->imagePath = "img/ships/AbbaiNota.png";
        $this->shipClass = "Nota Deep Scout";
        $this->shipSizeClass = 3;

        $this->limited = 10;
        $this->isd = 1972;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 16, 6, 9));
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 8, 3));
 	$this->addPrimarySystem(4, new Hangar(5, 2, 1));
        $this->addPrimarySystem(5, new ShieldGenerator(5, 12, 4, 4));
        $this->addPrimarySystem(6, new CommJammer(3, 0, 0, 0, 360));
        $this->addPrimarySystem(7, new JumpEngine(5, 12, 4, 32));
   
        $this->addFrontSystem(8, new GraviticShield(0, 6, 0, 1, 300, 360));
        $this->addFrontSystem(9, new GraviticShield(0, 6, 0, 1, 0, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 300, 120));
        $this->addFrontSystem(12, new LaserCutter(3, 0, 0, 300, 60));
        $this->addFrontSystem(13, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(14, new Thruster(3, 8, 0, 3, 1));

        $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 120, 300));
        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 60, 240));
        $this->addAftSystem(17, new GraviticShield(0, 6, 0, 1, 180, 240));
        $this->addAftSystem(18, new GraviticShield(0, 6, 0, 1, 120, 180));
        $this->addAftSystem(19, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(20, new Thruster(3, 10, 0, 4, 2));

        $this->addLeftSystem(21, new LightParticleBeamShip(2, 2, 1, 180, 0));
        $this->addLeftSystem(22, new SensorSpear(3, 0, 0, 240, 360));
        $this->addLeftSystem(23, new GraviticShield(0, 6, 0, 1, 240, 300));
        $this->addLeftSystem(24, new Thruster(3, 13, 0, 4, 3));

        $this->addRightSystem(25, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(26, new SensorSpear(3, 0, 0, 0, 120));
        $this->addRightSystem(27, new GraviticShield(0, 6, 0, 1, 60, 120));
        $this->addRightSystem(28, new Thruster(3, 13, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure(4, 45));
        $this->addAftSystem(30, new Structure(3, 39));
        $this->addLeftSystem(31, new Structure(3, 44));
        $this->addRightSystem(32, new Structure(3, 44));
        $this->addPrimarySystem(34, new Structure(5, 28));
		
		$this->hitChart = array(
			0=> array(
					7 => "Structure",
					9 => "Shield Generator",
					10 => "Comm Jammer",
					11 => "Jump Engine",
					12 => "Hangar",
					14 => "Elint Scanner",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",	
					7 => "Laser Cutter",
					9 => "Light Particle Beam",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Gravitic Shield",	
					10 => "Light Particle Beam",
					17 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Gravitic Shield",
					9 => "Light Particle Beam",
					11 => "Sensor Spear",
					17 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Gravitic Shield",
					9 => "Light Particle Beam",
					11 => "Sensor Spear",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
