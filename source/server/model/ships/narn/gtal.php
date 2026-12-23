<?php declare(strict_types=1);
class Gtal extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 900;
	$this->faction = "Narn Regime";
        $this->phpclass = "Gtal";
        $this->imagePath = "img/ships/gquan.png";
        $this->shipClass = "G'Tal Command Cruiser";
        $this->occurence = "rare";
	$this->variantOf = "G'Quan Heavy Cruiser";
        $this->fighters = array("normal"=>12);
	    $this->isd = 2263;

        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 5;
	    $this->notes = "Provides +5 Initiative to friendly Narn units";

		//$this->messageOP = array(2 => 'Taking more than 6 Energy Mines moves a fleet into Superior Tier.');  		      
		$this->outOfTier = array('EMINE'=>2);	
        
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 2));
        //$this->addPrimarySystem(new CnC(7, 24, 0, 0));
		$this->addPrimarySystem(1, new FlagBridge(7, 24, 0, 1, 'Narn Command Bonus', 60,  true, true, true, false));		
        $this->addPrimarySystem(2, new Scanner(6, 27, 5, 10));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 12, 3));
        $this->addPrimarySystem(4, new JumpEngine(6, 30, 3, 20));
        $this->addPrimarySystem(5, new Hangar(6, 16));
        
        $this->addFrontSystem(6, new HeavyLaser(4, 8, 6, 300, 60));
		$this->addFrontSystem(7, new HeavyLaser(4, 8, 6, 300, 60));
        $this->addFrontSystem(8, new HeavyLaser(4, 8, 6, 300, 60));
        $this->addFrontSystem(9, new Thruster(5, 10, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(5, 10, 0, 4, 1));
        $this->addFrontSystem(11, new EnergyMine(4, 5, 4, 300, 60));
        $this->addFrontSystem(12, new EnergyMine(4, 5, 4, 300, 60));

        $this->addAftSystem(13, new TwinArray(3, 6, 2, 90, 270));	
        $this->addAftSystem(14, new LightPulse(2, 4, 2, 90, 270));
        $this->addAftSystem(15, new LightPulse(2, 4, 2, 90, 270));
        $this->addAftSystem(16, new TwinArray(3, 6, 2, 90, 270));
		$this->addAftSystem(17, new HeavyLaser(4, 8, 6, 120, 240));
        $this->addAftSystem(18, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(19, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(20, new Thruster(4, 12, 0, 4, 2));

        $this->addLeftSystem(21, new LightPulse(2, 4, 2, 270, 90));
        $this->addLeftSystem(22, new TwinArray(3, 6, 2, 270, 90));
        $this->addLeftSystem(23, new Thruster(4, 15, 0, 5, 3));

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
				8 => "Heavy Laser",
				12 => "Energy Mine",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				5 => "Thruster",
				7 => "Heavy Laser",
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
