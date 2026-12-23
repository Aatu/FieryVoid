<?php declare(strict_types=1);
class Marata extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 550;
	$this->faction = "Abbai Matriarchate";
        $this->phpclass = "Marata";
        $this->imagePath = "img/ships/AbbaiMilani.png";
        $this->shipClass = "Marata Diplomatic Transport";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>12);
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
        
	$this->occurence = "rare";
        $this->variantOf = 'Miliani Carrier';
	$this->isd = 2233;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 5;
        
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 2));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 7, 10));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 9, 3));
        $this->addPrimarySystem(4, new ShieldGenerator(5, 16, 4, 5));
		$cA = new CargoBay(5, 12);
		$cA->displayName = "Quarters";
        $this->addPrimarySystem(5, $cA); 
		$cB = new CargoBay(5, 12); 
		$cB->displayName = "Quarters";                 
        $this->addPrimarySystem(6, $cB);              
 
        $this->addFrontSystem(7, new QuadArray(3, 0, 0, 240, 60));
        $this->addFrontSystem(8, new QuadArray(3, 0, 0, 300, 120));
        $this->addFrontSystem(9, new Particleimpeder(3, 0, 0, 240, 60));
        $this->addFrontSystem(10, new Particleimpeder(3, 0, 0, 270, 90));
        $this->addFrontSystem(11, new Particleimpeder(3, 0, 0, 300, 120));
        $this->addFrontSystem(12, new GraviticShield(0, 6, 0, 4, 300, 360));
        $this->addFrontSystem(13, new GraviticShield(0, 6, 0, 4, 0, 60));
        $this->addFrontSystem(14, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(15, new Thruster(4, 10, 0, 3, 1));
	    
        $this->addAftSystem(16, new Particleimpeder(3, 0, 0, 120, 300));
        $this->addAftSystem(17, new Particleimpeder(3, 0, 0, 90, 270));
        $this->addAftSystem(18, new Particleimpeder(3, 0, 0, 60, 240));
        $this->addAftSystem(19, new GraviticShield(0, 6, 0, 4, 180, 240));
        $this->addAftSystem(20, new GraviticShield(0, 6, 0, 4, 120, 180));
        $this->addAftSystem(21, new Thruster(4, 21, 0, 9, 2));

        $this->addLeftSystem(22, new GraviticShield(0, 6, 0, 4, 240, 300));
        $this->addLeftSystem(23, new Hangar(3, 9, 3, 5));
        $this->addLeftSystem(24, new QuadArray(3, 0, 0, 180, 360));
        $this->addLeftSystem(25, new Thruster(4, 13, 0, 5, 3));

        $this->addRightSystem(26, new GraviticShield(0, 6, 0, 4, 60, 120));
        $this->addRightSystem(27, new Hangar(3, 9, 3, 1));
        $this->addRightSystem(28, new QuadArray(3, 0, 0, 0, 180));
        $this->addRightSystem(29, new Thruster(4, 13, 0, 5, 4));
	    
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure(4, 34));
        $this->addAftSystem(31, new Structure(4, 32));
        $this->addLeftSystem(32, new Structure(4, 44));
        $this->addRightSystem(33, new Structure(4, 44));
        $this->addPrimarySystem(35, new Structure(5, 32));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Quarters",
					10 => "Shield Generator",
					13 => "Scanner",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",
					9 => "Particle Impeder",
					11 => "Quad Array",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Gravitic Shield",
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
