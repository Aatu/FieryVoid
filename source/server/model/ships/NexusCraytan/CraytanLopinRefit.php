<?php declare(strict_types=1);
class CraytanLopinRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 490;
	$this->faction = "Nexus Craytan Union";
        $this->phpclass = "CraytanLopinRefit";
        $this->imagePath = "img/ships/Nexus/craytan_epiron.png";
        $this->shipClass = "Lopin Explorer (2125)";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; 
		$this->unofficial = true;
        $this->limited = 10;
			$this->variantOf = 'NONE';	//In development? 		

        $this->fighters = array("assault shuttles"=>6);

		$this->isd = 2125;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(4, 16, 7, 8));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 6, 6));
		$this->addPrimarySystem(5, new Magazine(4, 9));
		
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(8, new NexusLightEnhPlasma(2, 5, 2, 240, 60));
		$this->addFrontSystem(9, new NexusHeavyEnhPlasma(3, 9, 5, 240, 360));
		$this->addFrontSystem(10, new CargoBay(3, 16));
		$this->addFrontSystem(11, new NexusHeavyEnhPlasma(3, 9, 5, 0, 120));
		$this->addFrontSystem(12, new NexusLightEnhPlasma(2, 5, 2, 300, 120));

        $this->addAftSystem(13, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(3, 9, 0, 2, 2));
		$this->addAftSystem(17, new JumpEngine(3, 12, 8, 50));

        $this->addLeftSystem(18, new CargoBay(3, 20));
		$this->addLeftSystem(19, new NexusCIDS(2, 4, 2, 180, 360));
        $this->addLeftSystem(20, new NexusCIDS(2, 4, 2, 180, 360));
		$this->addLeftSystem(21, new NexusLightEnhPlasma(2, 5, 2, 180, 360));
        $this->addLeftSystem(22, new Thruster(4, 15, 0, 5, 3));

        $this->addRightSystem(23, new CargoBay(3, 20));
		$this->addRightSystem(24, new NexusCIDS(2, 4, 2, 0, 180));
        $this->addRightSystem(25, new NexusCIDS(2, 4, 2, 0, 180));
		$this->addRightSystem(26, new NexusLightEnhPlasma(2, 5, 2, 0, 180));
        $this->addRightSystem(27, new Thruster(4, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure(4, 48));
        $this->addAftSystem(29, new Structure(4, 48));
        $this->addLeftSystem(30, new Structure(4, 52));
        $this->addRightSystem(31, new Structure(4, 52));
        $this->addPrimarySystem(33, new Structure(4, 54));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					10 => "Magazine",
					13 => "ELINT Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Heavy Enhanced Plasma",
					9 => "Light Enhanced Plasma",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					8 => "Thruster",
					10 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Cargo Bay",
					8 => "Light Enhanced Plasma",
					10 => "Close-In Defense System",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Cargo Bay",
					8 => "Light Enhanced Plasma",
					10 => "Close-In Defense System",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
