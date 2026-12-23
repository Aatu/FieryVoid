<?php declare(strict_types=1);
class Gsten extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 575;
		$this->faction = "Narn Regime";
        $this->phpclass = "Gsten";
        $this->imagePath = "img/ships/gkarith.png";
        $this->shipClass = "G'Sten War Cruiser";
			$this->variantOf = "G'Karith Patrol Cruiser";
			$this->occurence = "rare";	        
        $this->shipSizeClass = 3;
	    $this->isd = 2260;
        $this->fighters = array("normal"=>6);    
		
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 1*5;

        
        $this->addPrimarySystem(0, new Reactor(6, 18, 0, 2));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 12, 3));
		$this->addPrimarySystem(4, new JumpEngine(5, 24, 3, 20));
		$this->addPrimarySystem(5, new Hangar(5, 8));
		
		
        $this->addFrontSystem(6, new HeavyPulse(5, 6, 4, 300, 60));        
        $this->addFrontSystem(7, new LightPulse(2, 4, 2, 270, 90));
        $this->addFrontSystem(8, new LightPulse(2, 4, 2, 270, 90));
        $this->addFrontSystem(9, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(4, 10, 0, 4, 1));
        
        $this->addAftSystem(11, new LightPulse(2, 4, 2, 90, 270));
        $this->addAftSystem(12, new LightPulse(2, 4, 2, 90, 270));
		$this->addAftSystem(13, new LightPulse(2, 4, 2, 90, 270));
        $this->addAftSystem(14, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(4, 16, 0, 6, 2));
        $this->addAftSystem(16, new Thruster(4, 8, 0, 3, 2));		
		
		$this->addLeftSystem(17, new mediumPulse(3, 6, 3, 240, 0));
        $this->addLeftSystem(18, new mediumPulse(3, 6, 3, 240, 0));
        $this->addLeftSystem(19, new Thruster(4, 15, 0, 4, 3));
		
		$this->addRightSystem(20, new mediumPulse(3, 6, 3, 0, 120));
        $this->addRightSystem(21, new mediumPulse(3, 6, 3, 0, 120));
		$this->addRightSystem(22, new Thruster(4, 15, 0, 4, 4));
		
		//structures
        $this->addFrontSystem(23, new Structure(5, 54));
        $this->addAftSystem(24, new Structure(4, 48));
        $this->addLeftSystem(25, new Structure(4, 56));
        $this->addRightSystem(26, new Structure(4, 56));
        $this->addPrimarySystem(28, new Structure(6, 50));
		
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				11 => "Jump Engine",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "Heavy Pulse Cannon",
				10 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				7 => "Thruster",
				10 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				5 => "Thruster",
				9 => "Medium Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				5 => "Thruster",
				9 => "Medium Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);        
    }

}



?>
