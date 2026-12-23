<?php declare(strict_types=1);
class Nakarsa extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 750;
	$this->faction = "Abbai Matriarchate";
        $this->phpclass = "Nakarsa";
        $this->imagePath = "img/ships/AbbaiNakarsa.png";
        $this->shipClass = "Nakarsa Command Cruiser";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>6);

        $this->occurence = "rare";
        $this->variantOf = 'Lakara Cruiser';
	      $this->isd = 2253;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 16;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = +5;   
	    $this->notes = "Provides +5 Initiative to friendly Abbai units";
        
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        //$this->addPrimarySystem(new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(1, new FlagBridge(5, 16, 0, 1, 'Abbai Command Bonus', 60,  true, true, true, false));		        
        $this->addPrimarySystem(2, new Scanner(5, 18, 6, 10));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 10, 3));
 	    $this->addPrimarySystem(4, new Hangar(5, 8));
        $this->addPrimarySystem(5, new ShieldGenerator(5, 16, 5, 4));
   
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new CombatLaser(3, 0, 0, 300, 60));
        $this->addFrontSystem(9, new CombatLaser(3, 0, 0, 300, 60));
        $this->addFrontSystem(10, new CombatLaser(3, 0, 0, 300, 60));
        $this->addFrontSystem(11, new QuadArray(3, 0, 0, 240, 60));
        $this->addFrontSystem(12, new QuadArray(3, 0, 0, 300, 120));
        $this->addFrontSystem(13, new GraviticShield(0, 6, 0, 3, 300, 360));
        $this->addFrontSystem(14, new GraviticShield(0, 6, 0, 3, 0, 60));

        $this->addAftSystem(15, new Thruster(4, 12, 0, 5, 2));
        $this->addAftSystem(16, new Thruster(4, 12, 0, 5, 2));
        $this->addAftSystem(17, new JumpEngine(4, 14, 4, 32));
        $this->addAftSystem(18, new GraviticShield(0, 6, 0, 3, 120, 240));
        $this->addAftSystem(19, new GraviticShield(0, 6, 0, 3, 120, 240));
        $this->addAftSystem(20, new QuadArray(3, 0, 0, 90, 270));

        $this->addLeftSystem(21, new GraviticShield(0, 6, 0, 3, 240, 360));
        $this->addLeftSystem(22, new Thruster(3, 13, 0, 6, 3));
        $this->addLeftSystem(23, new QuadArray(3, 0, 0, 180, 360));
        $this->addLeftSystem(24, new Particleimpeder(2, 0, 0, 180, 360));

        $this->addRightSystem(25, new GraviticShield(0, 6, 0, 3, 0, 120));
        $this->addRightSystem(26, new Thruster(3, 13, 0, 6, 4));
        $this->addRightSystem(27, new QuadArray(3, 0, 0, 0, 180));
        $this->addRightSystem(28, new Particleimpeder(2, 0, 0, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure(4, 36));
        $this->addAftSystem(30, new Structure(4, 36));
        $this->addLeftSystem(31, new Structure(4, 44));
        $this->addRightSystem(32, new Structure(4, 44));
        $this->addPrimarySystem(34, new Structure(5, 36));
		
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
					9 => "Combat Laser",
					11 => "Quad Array",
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
