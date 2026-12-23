<?php declare(strict_types=1);
class Kirstom2006 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 575;
	$this->faction = "Abbai Matriarchate (WotCR)";
        $this->phpclass = "Kirstom2006";
        $this->imagePath = "img/ships/AbbaiBrova.png";
        $this->shipClass = "Kirstom Large Cruiser (2006)";
        $this->shipSizeClass = 3;

        $this->occurence = "rare";
        $this->variantOf = 'Brova Jump Cruiser';
        $this->isd = 2006;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 4));
		$this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new ShieldGenerator(5, 16, 4, 4));
   
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(8, new GraviticShield(0, 6, 0, 1, 300, 360));
        $this->addFrontSystem(9, new GraviticShield(0, 6, 0, 1, 0, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 300, 120));
        $this->addFrontSystem(12, new MediumLaser(4, 6, 5, 300, 60));
        $this->addFrontSystem(13, new MediumLaser(4, 6, 5, 300, 60));

        $this->addAftSystem(14, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(18, new GraviticShield(0, 6, 0, 1, 180, 240));
        $this->addAftSystem(19, new GraviticShield(0, 6, 0, 1, 120, 180));
        $this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 120, 240));
        $this->addAftSystem(21, new LightParticleBeamShip(2, 2, 1, 120, 240));

        $this->addLeftSystem(22, new LaserCutter(3, 6, 4, 240, 360));
        $this->addLeftSystem(23, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addLeftSystem(24, new GraviticShield(0, 6, 0, 1, 240, 300));
        $this->addLeftSystem(25, new Thruster(3, 15, 0, 5, 3));

        $this->addRightSystem(26, new LaserCutter(3, 6, 4, 0, 120));
        $this->addRightSystem(27, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(28, new GraviticShield(0, 6, 0, 1, 60, 120));
        $this->addRightSystem(29, new Thruster(3, 15, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure(4, 45));
        $this->addAftSystem(31, new Structure(4, 39));
        $this->addLeftSystem(32, new Structure(4, 52));
        $this->addRightSystem(33, new Structure(4, 52));
        $this->addPrimarySystem(35, new Structure(4, 36));
		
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
					6 => "Gravitic Shield",	
					8 => "Medium Laser",
					10 => "Light Particle Beam",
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
					4 => "Thruster",
					5 => "Gravitic Shield",
					7 => "Laser Cutter",
					8 => "Light Particle Beam",
					17 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					5 => "Gravitic Shield",
					7 => "Laser Cutter",
					8 => "Light Particle Beam",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>