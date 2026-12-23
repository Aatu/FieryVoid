<?php declare(strict_types=1);
class Bimith extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 550;
	$this->faction = "Abbai Matriarchate";
        $this->phpclass = "Bimith";
        $this->imagePath = "img/ships/AbbaiBimith.png";
        $this->shipClass = "Bimith Defender";
        $this->shipSizeClass = 3;
	$this->isd = 2246;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 5;
        
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 6, 9));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
 	$this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new ShieldGenerator(4, 16, 4, 4));
   
        $this->addFrontSystem(6, new Particleimpeder(2, 0, 0, 270, 90));
        $this->addFrontSystem(7, new QuadArray(3, 0, 0, 240, 60));
        $this->addFrontSystem(8, new QuadArray(3, 0, 0, 300, 120));
        $this->addFrontSystem(9, new GraviticShield(0, 6, 0, 3, 300, 360));
        $this->addFrontSystem(10, new GraviticShield(0, 6, 0, 3, 0, 60));
        $this->addFrontSystem(11, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(3, 10, 0, 3, 1));

        $this->addAftSystem(13, new Particleimpeder(2, 0, 0, 90, 270));
        $this->addAftSystem(14, new QuadArray(3, 0, 0, 120, 240));
        $this->addAftSystem(15, new QuadArray(3, 0, 0, 120, 240));
        $this->addAftSystem(16, new GraviticShield(0, 6, 0, 3, 180, 240));
        $this->addAftSystem(17, new GraviticShield(0, 6, 0, 3, 120, 180));
        $this->addAftSystem(18, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(19, new Thruster(3, 10, 0, 4, 2));

        $this->addLeftSystem(20, new GraviticShield(0, 6, 0, 3, 240, 300));
        $this->addLeftSystem(21, new QuadArray(3, 0, 0, 180, 360));
        $this->addLeftSystem(22, new Particleimpeder(2, 0, 0, 180, 360));
        $this->addLeftSystem(23, new Thruster(3, 15, 0, 5, 3));

        $this->addRightSystem(24, new GraviticShield(0, 6, 0, 3, 60, 120));
        $this->addRightSystem(25, new QuadArray(3, 0, 0, 0, 180));
        $this->addRightSystem(26, new Particleimpeder(2, 0, 0, 0, 180));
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
					10 => "Particle Impeder",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",	
					9 => "Quad Array",
					11 => "Particle Impeder",
					17 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					4 => "Gravitic Shield",
					6 => "Quad Array",
					8 => "Particle Impeder",
					17 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					4 => "Gravitic Shield",
					6 => "Quad Array",
					8 => "Particle Impeder",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}
?>
