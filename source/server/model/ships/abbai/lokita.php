<?php declare(strict_types=1);
class Lokita extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 650;
	$this->faction = "Abbai Matriarchate";
        $this->phpclass = "Lokita";
        $this->imagePath = "img/ships/AbbaiLakara.png";
        $this->shipClass = "Lokita Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>12);

        $this->occurence = "uncommon";
        $this->variantOf = 'Lakara Cruiser';
	$this->isd = 2243;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 16;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 6, 10));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 10, 3));
 	    $this->addPrimarySystem(4, new Hangar(5, 2, 1));
        $this->addPrimarySystem(5, new ShieldGenerator(5, 16, 4, 3));
   

        $this->addFrontSystem(6, new CombatLaser(3, 0, 0, 300, 60));
        $this->addFrontSystem(7, new CombatLaser(3, 0, 0, 300, 60));
        $this->addFrontSystem(8, new QuadArray(3, 0, 0, 240, 60));
        $this->addFrontSystem(9, new QuadArray(3, 0, 0, 300, 120));
        $this->addFrontSystem(10, new GraviticShield(0, 6, 0, 3, 300, 360));
        $this->addFrontSystem(11, new GraviticShield(0, 6, 0, 3, 0, 60));
        $this->addFrontSystem(12, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(13, new Thruster(4, 10, 0, 3, 1));
	    


        $this->addAftSystem(14, new JumpEngine(4, 14, 4, 32));
        $this->addAftSystem(15, new QuadArray(3, 0, 0, 90, 270));
        $this->addAftSystem(16, new GraviticShield(0, 6, 0, 3, 180, 240));
        $this->addAftSystem(17, new GraviticShield(0, 6, 0, 3, 120, 180));
        $this->addAftSystem(18, new Thruster(4, 12, 0, 5, 2));
        $this->addAftSystem(19, new Thruster(4, 12, 0, 5, 2));

        $this->addLeftSystem(20, new GraviticShield(0, 6, 0, 2, 240, 300));
        $this->addLeftSystem(21, new Hangar(3, 6, 6, 5));
        $this->addLeftSystem(22, new Particleimpeder(2, 0, 0, 180, 360));
        $this->addLeftSystem(23, new Thruster(3, 13, 0, 6, 3));

        $this->addRightSystem(24, new GraviticShield(0, 6, 0, 2, 60, 120));
        $this->addRightSystem(25, new Hangar(3, 6, 6, 1));
        $this->addRightSystem(26, new Particleimpeder(2, 0, 0, 0, 180));
        $this->addRightSystem(27, new Thruster(3, 13, 0, 6, 4));
	    
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure(4, 36));
        $this->addAftSystem(29, new Structure(4, 36));
        $this->addLeftSystem(30, new Structure(4, 44));
        $this->addRightSystem(31, new Structure(4, 44));
        $this->addPrimarySystem(33, new Structure(5, 36));
		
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
					8 => "Combat Laser",
					10 => "Quad Array",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Gravitic Shield",
					8 => "Quad Array",	
					11 => "Jump Engine",
					17 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					4 => "Gravitic Shield",
					6 => "Hangar",
					8 => "Particle Impeder",
					17 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					4 => "Gravitic Shield",
					6 => "Hangar",
					8 => "Particle Impeder",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
