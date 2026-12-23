<?php declare(strict_types=1);
class CraytanEpironRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 570;
	$this->faction = "Nexus Craytan Union (early)";
        $this->phpclass = "CraytanEpironRefit";
        $this->imagePath = "img/ships/Nexus/craytan_epiron.png";
        $this->shipClass = "Epiron Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; 
		$this->unofficial = true;
//        $this->limited = 33;

        $this->fighters = array("assault shuttles"=>6);

		$this->isd = 2085;
        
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
        $this->addPrimarySystem(2, new Scanner(4, 16, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 6, 6));
		$this->addPrimarySystem(5, new Magazine(4, 9));
		
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(8, new LightPlasma(2, 4, 2, 240, 60));
		$this->addFrontSystem(9, new HeavyPlasma(3, 8, 5, 240, 360));
		$this->addFrontSystem(10, new NexusCIDS(2, 4, 2, 300, 60));
		$this->addFrontSystem(11, new HeavyPlasma(3, 8, 5, 0, 120));
		$this->addFrontSystem(12, new LightPlasma(2, 4, 2, 300, 120));

        $this->addAftSystem(13, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(3, 9, 0, 2, 2));
		$this->addAftSystem(17, new NexusLightAssaultCannon(3, 6, 3, 180, 300));
		$this->addAftSystem(18, new NexusLightAssaultCannon(3, 6, 3, 60, 180));
		$this->addAftSystem(19, new LightPlasma(2, 4, 2, 120, 300));
		$this->addAftSystem(20, new LightPlasma(2, 4, 2, 60, 240));

        $this->addLeftSystem(21, new NexusAssaultCannon(4, 8, 5, 300, 360));
		$this->addLeftSystem(22, new NexusCIDS(2, 4, 2, 180, 360));
		$this->addLeftSystem(23, new LightPlasma(2, 4, 2, 180, 360));
        $this->addLeftSystem(24, new Thruster(4, 15, 0, 5, 3));

        $this->addRightSystem(25, new NexusAssaultCannon(4, 8, 5, 0, 60));
		$this->addRightSystem(26, new NexusCIDS(2, 4, 2, 0, 180));
		$this->addRightSystem(27, new LightPlasma(2, 4, 2, 0, 180));
        $this->addRightSystem(28, new Thruster(4, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure(4, 48));
        $this->addAftSystem(30, new Structure(4, 42));
        $this->addLeftSystem(31, new Structure(4, 48));
        $this->addRightSystem(32, new Structure(4, 48));
        $this->addPrimarySystem(34, new Structure(4, 54));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					10 => "Magazine",
					13 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					8 => "Heavy Plasma Cannon",
					10 => "Light Plasma Cannon",
					12 => "Close-In Defense System",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Light Assault Cannon",
					10 => "Light Plasma Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Close-In Defense System",
					9 => "Light Plasma Cannon",
					11 => "Assault Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Close-In Defense System",
					9 => "Light Plasma Cannon",
					11 => "Assault Cannon",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
