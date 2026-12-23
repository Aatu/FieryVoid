<?php declare(strict_types=1);
class Faithful1793 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 575;
		$this->faction = "Orieni Imperium";
        $this->phpclass = "Faithful1793";
        $this->imagePath = "img/ships/faithful.png";
        $this->canvasSize = 200;
        $this->shipClass = "Faithful Search Explorer (early)";
        $this->variantOf = "Faithful Search Explorer";
	    $this->isd = 1793;
        $this->shipSizeClass = 3;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
	    //explorer, not combat ElInt
	    
        $this->fighters = array("light"=>12);
		
        $this->forwardDefense = 18;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->limited = 10;
        $this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 30, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 25, 5, 6));
        $this->addPrimarySystem(3, new Engine(5, 25, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(4, 15, 12));
        $this->addPrimarySystem(5, new JumpEngine(5, 35, 6, 25));
        $this->addPrimarySystem(6, new CargoBay(4, 25));
               
        $this->addFrontSystem(7, new LaserLance(2, 6, 4, 240, 120));
        $this->addFrontSystem(8, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(9, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(10, new Thruster(2, 12, 0, 2, 1));
        $this->addFrontSystem(11, new Thruster(2, 12, 0, 2, 1));
        $this->addFrontSystem(12, new Thruster(2, 12, 0, 2, 1)); 
	    
        $this->addAftSystem(13, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(14, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(15, new Thruster(2, 15, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(2, 15, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(2, 15, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(2, 15, 0, 3, 2));
        
        $this->addLeftSystem(19, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(20, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(21, new LaserLance(2, 6, 4, 180, 360));
        $this->addLeftSystem(22, new CargoBay(2, 25));
        $this->addLeftSystem(23, new Thruster(4, 23, 0, 6, 3));
	    
        $this->addRightSystem(24, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(25, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(26, new LaserLance(2, 6, 4, 0, 180));
        $this->addRightSystem(27, new CargoBay(2, 25));
        $this->addRightSystem(28, new Thruster(4, 23, 0, 6, 4));
	    
	    
		//structures
        $this->addFrontSystem(29, new Structure(4, 48));
        $this->addAftSystem(30, new Structure(4, 48));
        $this->addLeftSystem(31, new Structure(4, 45));
        $this->addRightSystem(32, new Structure(4, 45));
        $this->addPrimarySystem(34, new Structure(5, 60));
	    
	//d20 hit chart
	$this->hitChart = array(
		
		//PRIMARY
		0=> array( 
			8 => "Structure",
			10 => "Jump Engine",
			12 => "ELINT Scanner",
			14 => "Engine",
			16 => "Hangar",
			18 => "Cargo Bay",
			19 => "Reactor",
			20 => "C&C",
		),
		//Forward
		1=> array(
			6 => "Thruster",
			8 => "Laser Lance",
			10 => "Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
		//Aft
		2=> array(
			8 => "Thruster",
			10 => "Gatling Railgun",
			18 => "Structure",
			20 => "Primary",
		),
		//Port
		3=> array(
			5 => "Thruster",
			7 => "Laser Lance",
			9 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Starboard
		4=> array(
			5 => "Thruster",
			7 => "Laser Lance",
			9 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
	);	    
	    
	    
    }
}
?>
