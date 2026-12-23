<?php declare(strict_types=1);
class Lystala1995 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 400;
		$this->faction = "Abbai Matriarchate (WotCR)";
        $this->phpclass = "Lystala1995";
        $this->imagePath = "img/ships/AbbaiKastona.png";
        $this->shipClass = "Lystala Patrol Cruiser (1995)";
			$this->occurence = "uncommon";
			$this->variantOf = 'Kastona Cruiser';
        $this->shipSizeClass = 3;

        $this->isd = 1995;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 4, 5));
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(5, 1, 1));
        $this->addPrimarySystem(5, new ShieldGenerator(5, 12, 4, 2));
   
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new LaserCutter(3, 6, 4, 240, 360));
        $this->addFrontSystem(9, new SensorSpear(2, 0, 0, 240, 360));
        $this->addFrontSystem(10, new ImpCommJammer(3, 0, 0, 300, 60));
        $this->addFrontSystem(11, new SensorSpear(2, 0, 0, 0, 120));
        $this->addFrontSystem(12, new LaserCutter(3, 6, 4, 0, 120));
        $this->addFrontSystem(13, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(14, new LightParticleBeamShip(2, 2, 1, 300, 120));

        $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addAftSystem(17, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(18, new JumpEngine(4, 12, 4, 32));
        $this->addAftSystem(19, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(20, new GraviticShield(0, 6, 0, 1, 180, 270));
        $this->addAftSystem(21, new GraviticShield(0, 6, 0, 1, 90, 180));

        $this->addLeftSystem(22, new GraviticShield(0, 6, 0, 1, 270, 360));
        $this->addLeftSystem(23, new Thruster(3, 13, 0, 4, 3));

        $this->addRightSystem(24, new GraviticShield(0, 6, 0, 1, 0, 90));
        $this->addRightSystem(25, new Thruster(3, 13, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure(4, 39));
        $this->addAftSystem(27, new Structure(4, 39));
        $this->addLeftSystem(28, new Structure(4, 40));
        $this->addRightSystem(29, new Structure(4, 40));
        $this->addPrimarySystem(31, new Structure(5, 28));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "Scanner",
					13 => "Shield Generator",
					14 => "Hangar",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Laser Cutter",
					7 => "Improved Comm Jammer",
					9 => "Sensor Spear",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",	
					8 => "Light Particle Beam",
					10 => "Jump Engine",
					17 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",
					17 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>