<?php declare(strict_types=1);
class CraytanDakran extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
         
	$this->pointCost = 625;
	$this->faction = "Nexus Craytan Union";
        $this->phpclass = "CraytanDakran";
        $this->imagePath = "img/ships/Nexus/craytan_dakran.png";
        $this->shipClass = "Dakran Heavy Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; 
		$this->unofficial = true;

        $this->fighters = array("assault shuttles"=>6);

		$this->isd = 2127;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 0.75;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 19, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 20, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 6, 6));
		$this->addPrimarySystem(5, new Magazine(4, 16));
		
        $this->addFrontSystem(6, new Thruster(4, 9, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(4, 9, 0, 4, 1));
		$this->addFrontSystem(8, new NexusHeavyEnhPlasma(3, 9, 5, 240, 360));
		$this->addFrontSystem(9, new NexusLightEnhPlasma(2, 5, 2, 240, 60));
		$this->addFrontSystem(10, new NexusACIDS(3, 6, 2, 270, 90));
		$this->addFrontSystem(11, new NexusLightEnhPlasma(2, 5, 2, 300, 120));
		$this->addFrontSystem(12, new NexusHeavyEnhPlasma(3, 9, 5, 0, 120));

        $this->addAftSystem(13, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(17, new NexusMedEnhPlasma(3, 6, 4, 180, 300));
		$this->addAftSystem(18, new NexusACIDS(3, 6, 2, 90, 270));
		$this->addAftSystem(19, new NexusMedEnhPlasma(3, 6, 4, 60, 180));

        $this->addLeftSystem(20, new NexusAssaultCannon(4, 8, 5, 300, 360));
		$this->addLeftSystem(21, new NexusMedEnhPlasma(3, 6, 4, 180, 360));
		$this->addLeftSystem(22, new NexusACIDS(3, 6, 2, 180, 360));
        $this->addLeftSystem(23, new Thruster(4, 15, 0, 5, 3));

        $this->addRightSystem(24, new NexusAssaultCannon(4, 8, 5, 0, 60));
		$this->addRightSystem(25, new NexusMedEnhPlasma(3, 6, 4, 0, 180));
		$this->addRightSystem(26, new NexusACIDS(3, 6, 2, 0, 180));
        $this->addRightSystem(27, new Thruster(4, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure(4, 48));
        $this->addAftSystem(29, new Structure(4, 40));
        $this->addLeftSystem(30, new Structure(4, 48));
        $this->addRightSystem(31, new Structure(4, 48));
        $this->addPrimarySystem(33, new Structure(5, 48));
		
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
					7 => "Light Enhanced Plasma",
					9 => "Advanced Close-In Defense System",
					11 => "Heavy Enhanced Plasma",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Advanced Close-In Defense System",
					10 => "Medium Enhanced Plasma",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Advanced Close-In Defense System",
					9 => "Medium Enhanced Plasma",
					11 => "Assault Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Advanced Close-In Defense System",
					9 => "Medium Enhanced Plasma",
					11 => "Assault Cannon",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
