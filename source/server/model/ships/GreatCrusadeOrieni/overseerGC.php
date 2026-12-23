<?php declare(strict_types=1);
class overseerGC extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 700;
		$this->faction = "Great Crusade Orieni Imperium";
        $this->phpclass = "overseerGC";
        $this->imagePath = "img/ships/GCvigilant.png";
        $this->shipClass = "Overseer HK Conveyor";
			$this->variantOf = "Vigilant Support Ship";
			$this->occurence = "uncommon";
	    $this->isd = 250;
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>6, "medium"=>24);
        $this->canvasSize = 190;

		$this->unofficial = true;
		
        $this->forwardDefense = 17;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 25, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 25, 0, 9, 4));
        $this->addPrimarySystem(4, new Hangar(4, 8, 6));
        $this->addPrimarySystem(5, new JumpEngine(5, 30, 6, 25));
        $this->addPrimarySystem(6, new HKControlNodeOrieni(5, 12, 4, 4));
        $this->addPrimarySystem(7, new WarLance(4, 9, 6, 0, 360));
        
        $this->addFrontSystem(8, new Thruster(3, 12, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 12, 0, 3, 1));
        $this->addFrontSystem(10, new HeavyGaussRifle(4, 12, 5, 240, 60));
        $this->addFrontSystem(11, new HeavyGaussRifle(4, 12, 5, 300, 120));
        $this->addFrontSystem(12, new ImpRapidGatling(2, 4, 2, 240, 120));
        $this->addFrontSystem(13, new ImpRapidGatling(2, 4, 2, 240, 120));
        $this->addFrontSystem(14, new ImpRapidGatling(2, 4, 2, 240, 120));

        $this->addAftSystem(15, new ImpRapidGatling(2, 4, 2, 60, 300));
        $this->addAftSystem(16, new ImpRapidGatling(2, 4, 2, 60, 300));
        $this->addAftSystem(17, new Thruster(3, 15, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 15, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(3, 15, 0, 3, 2));
		
        $this->addLeftSystem(20, new Thruster(4, 20, 0, 6, 3));
        $this->addLeftSystem(21, new Hangar(2, 6, 6));
        $this->addLeftSystem(22, new Hangar(2, 6, 6));
        $this->addLeftSystem(23, new ImpRapidGatling(2, 4, 2, 180, 360));
        $this->addLeftSystem(24, new ImpRapidGatling(2, 4, 2, 180, 360));

        $this->addRightSystem(25, new Thruster(4, 20, 0, 6, 4));
        $this->addRightSystem(26, new Hangar(2, 6, 6));
        $this->addRightSystem(27, new Hangar(2, 6, 6));
        $this->addRightSystem(28, new ImpRapidGatling(2, 4, 2, 0, 180));
        $this->addRightSystem(29, new ImpRapidGatling(2, 4, 2, 0, 180));

		//structures
        $this->addFrontSystem(30, new Structure(4, 48));
        $this->addAftSystem(31, new Structure(4, 44));
        $this->addLeftSystem(32, new Structure(4, 45));
        $this->addRightSystem(33, new Structure(4, 45));
        $this->addPrimarySystem(35, new Structure(5, 56));

	//d20 hit chart
	$this->hitChart = array(
		
		//PRIMARY
		0=> array( 
			7 => "Structure",
			8 => "War Lance",
			10 => "Jump Engine",
			12 => "Scanner",
			14 => "Engine",
			15 => "HK Control Node",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		//Forward
		1=> array(
			4 => "Thruster",
			8 => "Heavy Gauss Rifle",
			11 => "Improved Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),

		//Aft
		2=> array(
			6 => "Thruster",
			9 => "Improved Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),

		//Port
		3=> array(
			4 => "Thruster",
			6 => "Improved Gatling Railgun",
			11 => "Hangar",
			18 => "Structure",
			20 => "Primary",
		),

		//Starboard
		4=> array(
			4 => "Thruster",
			6 => "Improved Gatling Railgun",
			11 => "Hangar",
			18 => "Structure",
			20 => "Primary",
		),

	);

        
    }
}
?>
