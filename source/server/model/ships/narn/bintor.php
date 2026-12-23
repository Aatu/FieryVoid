<?php declare(strict_types=1);
class Bintor extends BaseShip{
    
    function __construct(int $id, int $userid, string $name, int $movement){
        parent::__construct($id, $userid, $name, $movement);
        
		$this->pointCost = 1375;
		$this->faction = "Narn Regime";
        $this->phpclass = "Bintor";
        $this->imagePath = "img/ships/bintak.png";
        $this->shipClass = "Bin'Tor Dreadnought";
			$this->variantOf = "Bin'Tak Dreadnought";
			$this->occurence = "common";
        $this->shipSizeClass = 3;
        $this->canvasSize = 280;
        $this->limited = 10;
        $this->fighters = array("normal"=>18);
	    $this->isd = 2245;
 		$this->unofficial = true; //custom design, intended to provie Narn with EMine-free mainline options

	    $this->notes = 'Custom variant w/o E-Mines.';
		
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 4;
        
        $this->addPrimarySystem(0, new Reactor(7, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 28, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 32, 6, 10));
        $this->addPrimarySystem(3, new Engine(6, 28, 0, 12, 3));
		$this->addPrimarySystem(4, new JumpEngine(6, 30, 5, 20));
		$this->addPrimarySystem(5, new Hangar(6, 22));
        
        $this->addFrontSystem(6, new LightPulse(3, 4, 2, 300, 60));
        $this->addFrontSystem(7, new MagGun(5, 9, 8, 300, 60));
        $this->addFrontSystem(8, new HeavyLaser(5, 8, 6, 300, 60));
        $this->addFrontSystem(9, new Thruster(5, 15, 0, 5, 1));
        $this->addFrontSystem(10, new Thruster(5, 15, 0, 5, 1));
        $this->addFrontSystem(11, new HeavyLaser(5, 8, 6, 300, 60));
		$this->addFrontSystem(12, new MediumLaser(5, 6, 5, 300, 60));
		$this->addFrontSystem(13, new MediumLaser(5, 6, 5, 300, 60));
		//aft

		$this->addAftSystem(14, new HeavyLaser(5, 8, 6, 180, 300));
		$this->addAftSystem(15, new HeavyLaser(5, 8, 6, 60, 180));
		$this->addAftSystem(16, new LightPulse(3, 4, 2, 90, 270));
		$this->addAftSystem(17, new LightPulse(3, 4, 2, 90, 270));
		$this->addAftSystem(18, new TwinArray(3, 6, 2, 90, 270));
        $this->addAftSystem(19, new Thruster(5, 12, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(5, 12, 0, 3, 2));
        $this->addAftSystem(21, new Thruster(5, 12, 0, 3, 2));
		$this->addAftSystem(22, new Thruster(5, 12, 0, 3, 2));
        
		//left
		$this->addLeftSystem(23, new HeavyLaser(5, 8, 6, 240, 0));
		$this->addLeftSystem(24, new LightPulse(3, 4, 2, 240, 60));
		$this->addLeftSystem(25, new TwinArray(3, 6, 2, 240, 0));
		$this->addLeftSystem(26, new TwinArray(3, 6, 2, 240, 0));
		$this->addLeftSystem(27, new IonTorpedo(5, 5, 4, 240, 0));
		$this->addLeftSystem(28, new Thruster(5, 20, 0, 6, 3));

		//right
		$this->addRightSystem(29, new HeavyLaser(5, 8, 6, 0, 120));
		$this->addRightSystem(30, new LightPulse(3, 4, 2, 300, 120));
		$this->addRightSystem(31, new TwinArray(3, 6, 2, 0, 120));
		$this->addRightSystem(32, new TwinArray(3, 6, 2, 0, 120));
		$this->addRightSystem(33, new IonTorpedo(5, 5, 4, 0, 120));
		$this->addRightSystem(34, new Thruster(5, 20, 0, 6, 4));
		
		//structures
        $this->addFrontSystem(35, new Structure(6, 108));
        $this->addAftSystem(36, new Structure(5, 87));
        $this->addLeftSystem(37, new Structure(5, 96));
        $this->addRightSystem(38, new Structure(5, 96));
        $this->addPrimarySystem(40, new Structure(6, 72));
     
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
				3 => "Thruster",
				5 => "Heavy Laser",
				6 => "Mag Gun",
				8 => "Medium Laser",
				9 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				8 => "Heavy Laser",
				9 => "Twin Array",
				11 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				3 => "Thruster",
				5 => "Heavy Laser",
				6 => "Light Pulse Cannon",
				8 => "Twin Array",
				9 => "Ion Torpedo",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				3 => "Thruster",
				5 => "Heavy Laser",
				6 => "Light Pulse Cannon",
				8 => "Twin Array",
				9 => "Ion Torpedo",
				18 => "Structure",
				20 => "Primary",
			),
		);
	 
    }
}



?>
