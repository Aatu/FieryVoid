<?php declare(strict_types=1);
class Miliani extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "Abbai Matriarchate";
        $this->phpclass = "Miliani";
        $this->imagePath = "img/ships/AbbaiMilani.png";
        $this->shipClass = "Miliani Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>24);
        
	//$this->occurence = "uncommon";
        //$this->variantOf = 'Miliani Carrier';
	$this->isd = 2230;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 6, 8));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new ShieldGenerator(4, 14, 4, 4));
   
        $this->addFrontSystem(5, new CombatLaser(3, 0, 0, 300, 60));
        $this->addFrontSystem(6, new QuadArray(3, 0, 0, 240, 60));
        $this->addFrontSystem(7, new QuadArray(3, 0, 0, 300, 120));
        $this->addFrontSystem(8, new Particleimpeder(2, 0, 0, 240, 60));
        $this->addFrontSystem(9, new Particleimpeder(2, 0, 0, 300, 120));
        $this->addFrontSystem(10, new GraviticShield(0, 6, 0, 3, 300, 360));
        $this->addFrontSystem(11, new GraviticShield(0, 6, 0, 3, 0, 60));
        $this->addFrontSystem(12, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(13, new Thruster(3, 10, 0, 3, 1));
	    
        $this->addAftSystem(14, new Particleimpeder(2, 0, 0, 120, 300));
        $this->addAftSystem(15, new Particleimpeder(2, 0, 0, 60, 240));
        $this->addAftSystem(16, new GraviticShield(0, 6, 0, 2, 180, 240));
        $this->addAftSystem(17, new GraviticShield(0, 6, 0, 2, 120, 180));
        $this->addAftSystem(18, new Thruster(3, 19, 0, 8, 2));

        $this->addLeftSystem(19, new GraviticShield(0, 6, 0, 3, 240, 300));
        $this->addLeftSystem(20, new Hangar(3, 13, 6, 5));
        $this->addLeftSystem(21, new QuadArray(3, 0, 0, 180, 360));
        $this->addLeftSystem(22, new Thruster(3, 13, 0, 5, 3));

        $this->addRightSystem(23, new GraviticShield(0, 6, 0, 3, 60, 120));
        $this->addRightSystem(24, new Hangar(3, 13, 6, 1));
        $this->addRightSystem(25, new QuadArray(3, 0, 0, 0, 180));
        $this->addRightSystem(26, new Thruster(3, 13, 0, 5, 4));
	    
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(3, 30));
        $this->addAftSystem(28, new Structure(3, 30));
        $this->addLeftSystem(29, new Structure(3, 40));
        $this->addRightSystem(30, new Structure(3, 40));
        $this->addPrimarySystem(32, new Structure(4, 32));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Shield Generator",
					13 => "Scanner",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",
					7 => "Combat Laser",
					9 => "Particle Impeder",
					11 => "Quad Array",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Gravitic Shield",
					10 => "Particle Impeder",
					17 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Gravitic Shield",
					9 => "Quad Array",
					11 => "Hangar",
					17 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Gravitic Shield",
					9 => "Quad Array",
					11 => "Hangar",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}
?>
