<?php declare(strict_types=1);
class gquell_noew extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 660;
		$this->faction = "Custom Ships";
        $this->phpclass = "gquell_noew";
        $this->imagePath = "img/ships/gquan.png";
        $this->shipClass = "Q'Quell (no EW)";
        $this->shipSizeClass = 3;
//			$this->variantOf = "G'Quan Heavy Cruiser";
//			$this->occurence = "common";
        $this->fighters = array("normal"=>12);
	    $this->isd = 2245;
		$this->unofficial = true;

	    $this->notes = 'Custom test MISSING scanner.';
		
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        
        $this->addPrimarySystem(0, new Reactor(6, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 20, 0, 0));
        $this->addPrimarySystem(2, new Engine(6, 20, 0, 12, 3));
        $this->addPrimarySystem(3, new JumpEngine(6, 30, 3, 20));
        $this->addPrimarySystem(4, new Hangar(6, 14));
        
        $this->addFrontSystem(5, new HeavyLaser(4, 8, 6, 300, 60));        
        $this->addFrontSystem(6, new Thruster(5, 10, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(5, 10, 0, 4, 1));        
        $this->addFrontSystem(8, new HeavyLaser(4, 8, 6, 300, 60));
        $this->addFrontSystem(9, new MediumPulse(4, 6, 3, 300, 60));
        $this->addFrontSystem(10, new MediumPulse(4, 6, 3, 300, 60));
		
        $this->addAftSystem(11, new TwinArray(3, 6, 2, 90, 270));	
        $this->addAftSystem(12, new LightPulse(2, 4, 2, 90, 270));
        $this->addAftSystem(13, new LightPulse(2, 4, 2, 90, 270));
        $this->addAftSystem(14, new TwinArray(3, 6, 2, 90, 270));
		
        $this->addAftSystem(15, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(4, 12, 0, 4, 2));
		
        $this->addLeftSystem(18, new LightPulse(2, 4, 2, 270, 90));
        $this->addLeftSystem(19, new TwinArray(3, 6, 2, 270, 90));
        $this->addLeftSystem(20, new Thruster(4, 15, 0, 5, 3));
		
        $this->addRightSystem(21, new LightPulse(2, 4, 2, 270, 90));
        $this->addRightSystem(22, new TwinArray(3, 6, 2, 270, 90));	
        $this->addRightSystem(23, new Thruster(4, 15, 0, 5, 4));
		
        $this->addFrontSystem(24, new Structure(5, 70));
        $this->addAftSystem(25, new Structure(4, 50));
        $this->addLeftSystem(26, new Structure(4, 70));
        $this->addRightSystem(27, new Structure(4, 70));
        $this->addPrimarySystem(29, new Structure(6, 50));
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				12 => "Jump Engine",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				3 => "Thruster",
				7 => "Heavy Laser",
				11 => "Medium Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				7 => "Thruster",
				9 => "Twin Array",
				11 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				7 => "Light Pulse Cannon",
				9 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				7 => "Light Pulse Cannon",
				9 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}



?>