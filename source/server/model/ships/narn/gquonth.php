<?php declare(strict_types=1);
class Gquonth extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 800;
		$this->faction = "Narn Regime";
        $this->phpclass = "Gquonth";
        $this->imagePath = "img/ships/gquan.png";
        $this->shipClass = "G'Quonth Attack Cruiser";
        $this->shipSizeClass = 3;
        $this->occurence = "uncommon";
	$this->variantOf = "G'Quan Heavy Cruiser";
	$this->isd = 2252;	
	    
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;

        
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 24, 5, 8));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 12, 3));
        $this->addPrimarySystem(4, new JumpEngine(6, 30, 3, 20));
        $this->addPrimarySystem(5, new Hangar(6, 2, 2));
        
        $this->addFrontSystem(6, new HeavyLaser(4, 8, 6, 300, 60));        
        $this->addFrontSystem(7, new Thruster(5, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(5, 10, 0, 4, 1));        
        $this->addFrontSystem(9, new HeavyLaser(4, 8, 6, 300, 60));        
        $this->addFrontSystem(10, new IonTorpedo(4, 5, 4, 300, 60));
        $this->addFrontSystem(11, new IonTorpedo(4, 5, 4, 300, 60));
		
        $this->addAftSystem(12, new TwinArray(3, 6, 2, 90, 270));	
        $this->addAftSystem(13, new LightPulse(2, 4, 2, 90, 270));
        $this->addAftSystem(14, new LightPulse(2, 4, 2, 90, 270));
        $this->addAftSystem(15, new TwinArray(3, 6, 2, 90, 270));

        $this->addAftSystem(16, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(4, 12, 0, 4, 2));
		
        $this->addLeftSystem(19, new HeavyLaser(4, 8, 6, 240, 0));
        $this->addLeftSystem(20, new LightPulse(2, 4, 2, 270, 90));
        $this->addLeftSystem(21, new TwinArray(3, 6, 2, 270, 90));
        $this->addLeftSystem(22, new Thruster(4, 15, 0, 5, 3));		
		
        $this->addRightSystem(23, new HeavyLaser(4, 8, 6, 0, 120));
        $this->addRightSystem(24, new LightPulse(2, 4, 2, 270, 90));
        $this->addRightSystem(25, new TwinArray(3, 6, 2, 270, 90));	
        $this->addRightSystem(26, new Thruster(4, 15, 0, 5, 4));        
		
        $this->addFrontSystem(27, new Structure(5, 70));
        $this->addAftSystem(28, new Structure(4, 50));
        $this->addLeftSystem(29, new Structure(4, 70));
        $this->addRightSystem(30, new Structure(4, 70));
        $this->addPrimarySystem(32, new Structure(6, 50));
		
		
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
				7 => "Heavy Laser",
				11 => "Ion Torpedo",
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
				6 => "Heavy Laser",
				8 => "Light Pulse Cannon",
				10 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				6 => "Heavy Laser",
				8 => "Light Pulse Cannon",
				10 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
		);		
    }
	
}

?>
