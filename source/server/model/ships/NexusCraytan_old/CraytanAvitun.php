<?php declare(strict_types=1);
class CraytanAvitun extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 570;
	$this->faction = "Nexus Craytan Union (early)";
        $this->phpclass = "CraytanAvitun";
        $this->imagePath = "img/ships/Nexus/craytan_epiron.png";
        $this->shipClass = "Avitun Gun Cruiser";
			$this->variantOf = "Epiron Cruiser";
			$this->occurence = "uncommon";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; 
		$this->unofficial = true;

        $this->fighters = array("assault shuttles"=>6);

		$this->isd = 2099;
        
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
        $this->addFrontSystem(8, new NexusAssaultCannon(4, 8, 5, 300, 360));
		$this->addFrontSystem(9, new NexusCIDS(2, 4, 2, 300, 60));
        $this->addFrontSystem(10, new NexusAssaultCannon(4, 8, 5, 0, 60));

        $this->addAftSystem(11, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(12, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 9, 0, 2, 2));
		$this->addAftSystem(15, new NexusLightAssaultCannon(3, 6, 3, 180, 300));
		$this->addAftSystem(16, new NexusLightAssaultCannon(3, 6, 3, 60, 180));
		$this->addAftSystem(17, new LightPlasma(2, 4, 2, 120, 300));
		$this->addAftSystem(18, new LightPlasma(2, 4, 2, 60, 240));

        $this->addLeftSystem(19, new NexusAssaultCannon(4, 8, 5, 300, 360));
		$this->addLeftSystem(20, new NexusCIDS(2, 4, 2, 180, 360));
		$this->addLeftSystem(21, new LightPlasma(2, 4, 2, 180, 360));
        $this->addLeftSystem(22, new Thruster(4, 15, 0, 5, 3));

        $this->addRightSystem(23, new NexusAssaultCannon(4, 8, 5, 0, 60));
		$this->addRightSystem(24, new NexusCIDS(2, 4, 2, 0, 180));
		$this->addRightSystem(25, new LightPlasma(2, 4, 2, 0, 180));
        $this->addRightSystem(26, new Thruster(4, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(4, 48));
        $this->addAftSystem(28, new Structure(4, 42));
        $this->addLeftSystem(29, new Structure(4, 48));
        $this->addRightSystem(30, new Structure(4, 48));
        $this->addPrimarySystem(32, new Structure(4, 54));
		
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
					8 => "Assault Cannon",
					10 => "Close-In Defense System",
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
