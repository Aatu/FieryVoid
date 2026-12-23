<?php declare(strict_types=1);
class Aldrithupgr extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 550;
	$this->faction = "Abbai Matriarchate";
        $this->phpclass = "Aldrithupgr";
        $this->imagePath = "img/ships/AbbaiBimith.png";
        $this->shipClass = "Aldrith Cruiser Upgraded";
        $this->shipSizeClass = 3;

        $this->occurence = "common";
        $this->variantOf = 'Bimith Defender';
	$this->isd = 2228;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, -4));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 7));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new ShieldGenerator(4, 14, 4, 3));
   
        $this->addFrontSystem(6, new AssaultLaser(3, 6, 4, 300, 60));
        $this->addFrontSystem(7, new QuadArray(3, 0, 0, 240, 60));
        $this->addFrontSystem(8, new QuadArray(3, 0, 0, 300, 120));
        $this->addFrontSystem(9, new GraviticShield(0, 6, 0, 2, 300, 360));
        $this->addFrontSystem(10, new GraviticShield(0, 6, 0, 2, 0, 60));
        $this->addFrontSystem(11, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(3, 10, 0, 3, 1));

        $this->addAftSystem(13, new AssaultLaser(3, 6, 4, 120, 240));
        $this->addAftSystem(14, new QuadArray(3, 0, 0, 120, 240));
        $this->addAftSystem(15, new QuadArray(3, 0, 0, 120, 240));
        $this->addAftSystem(16, new GraviticShield(0, 6, 0, 2, 180, 240));
        $this->addAftSystem(17, new GraviticShield(0, 6, 0, 2, 120, 180));
        $this->addAftSystem(18, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(19, new Thruster(3, 10, 0, 4, 2));

        $this->addLeftSystem(20, new GraviticShield(0, 6, 0, 2, 240, 300));
        $this->addLeftSystem(21, new Particleimpeder(2, 0, 0, 180, 360));
        $this->addLeftSystem(22, new AssaultLaser(3, 6, 4, 240, 360));
        $this->addLeftSystem(23, new Thruster(3, 15, 0, 5, 3));

        $this->addRightSystem(24, new GraviticShield(0, 6, 0, 2, 60, 120));
        $this->addRightSystem(25, new Particleimpeder(2, 0, 0, 0, 180));
        $this->addRightSystem(26, new AssaultLaser(3, 6, 4, 0, 120));
        $this->addRightSystem(27, new Thruster(3, 15, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure(4, 32));
        $this->addAftSystem(29, new Structure(4, 32));
        $this->addLeftSystem(30, new Structure(4, 40));
        $this->addRightSystem(31, new Structure(4, 40));
        $this->addPrimarySystem(33, new Structure(4, 36));
		
		$this->hitChart = array(
			0=> array(
					7 => "Structure",
					9 => "Shield Generator",
					12 => "Scanner",
					15 => "Engine",
					16 => "Hangar",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",
					9 => "Quad Array",
					10 => "Assault Laser",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",	
					9 => "Quad Array",
					11 => "Assault Laser",
					17 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					5 => "Gravitic Shield",
					8 => "Particle Impeder",
					9 => "Assault Laser",
					17 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					5 => "Gravitic Shield",
					8 => "Particle Impeder",
					9 => "Assault Laser",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}
?>
