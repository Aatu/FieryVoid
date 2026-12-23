<?php declare(strict_types=1);
class Enlightenment1712 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Orieni Imperium";
        $this->phpclass = "Enlightenment1712";
        $this->imagePath = "img/ships/enlightenment.png";
        $this->shipClass = "Enlightenment Invader (early)";
        //$this->variantOf = "Enlightenment Invader";
	        $this->variantOf = 'OBSOLETE'; //awaiting all games it's used in, then is to be removed from active ships list
        $this->shipSizeClass = 3;
	    $this->isd = 1712;
        $this->fighters = array("light"=>12, "assault shuttles"=>24);
        $this->canvasSize = 200;
		
        $this->forwardDefense = 19;
        $this->sideDefense = 18;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1;
        $this->accelcost = 5;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        
        $this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 25, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 25, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(4, 15));
        $this->addPrimarySystem(5, new ReloadRack(6, 9));
        $this->addPrimarySystem(6, new CargoBay(4, 24));
              
        $this->addFrontSystem(7, new LaserLance(2, 6, 4, 240, 60));
        $this->addFrontSystem(8, new LaserLance(2, 6, 4, 300, 120));
        $this->addFrontSystem(9, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(10, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(11, new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(12, new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(13, new Thruster(2, 15, 0, 2, 1));  
	    
        $this->addAftSystem(14, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(15, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(16, new Thruster(2, 12, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(2, 12, 0, 2, 2));
        $this->addAftSystem(18, new Thruster(2, 12, 0, 2, 2));
        $this->addAftSystem(19, new Thruster(2, 12, 0, 2, 2));
		
        $this->addLeftSystem(20, new SoMissileRack(3, 6, 0, 240, 360));
        $this->addLeftSystem(21, new SoMissileRack(3, 6, 0, 180, 300));
        $this->addLeftSystem(22, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(23, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(24, new Hangar(3, 14));        
        $this->addLeftSystem(25, new CargoBay(2, 30));    
        $this->addLeftSystem(26, new Thruster(4, 20, 0, 6, 3));
	    
        $this->addRightSystem(27, new SoMissileRack(3, 6, 0, 0, 120));
        $this->addRightSystem(28, new SoMissileRack(3, 6, 0, 60, 180));
        $this->addRightSystem(29, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(30, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(31, new Hangar(3, 14));        
        $this->addRightSystem(32, new CargoBay(2, 30));    
        $this->addRightSystem(33, new Thruster(4, 20, 0, 6, 4));
	    
		//structures
        $this->addFrontSystem(34, new Structure(4, 51));
        $this->addAftSystem(35, new Structure(4, 54));
        $this->addLeftSystem(36, new Structure(4, 60));
        $this->addRightSystem(37, new Structure(4, 60));
        $this->addPrimarySystem(39, new Structure(5, 48));
        
	    
	//d20 hit chart
	$this->hitChart = array(
		
		//PRIMARY
		0=> array( 
			9 => "Structure",
			11 => "Scanner",
			13 => "Engine",
			15 => "Hangar",
			17 => "Cargo Bay",
			18 => "Reload Rack",			
			19 => "Reactor",
			20 => "C&C",
		),
		//Forward
		1=> array(
			6 => "Thruster",
			8 => "Laser Lance",
			11 => "Gatling Railgun",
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
			4 => "Thruster",
			6 => "Class-SO Missile Rack",
			8 => "Gatling Railgun",
			10 => "Hangar",			
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Starboard
		4=> array(
			4 => "Thruster",
			6 => "Class-SO Missile Rack",
			8 => "Gatling Railgun",
			10 => "Hangar",			
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
	);
	    
	    
    }
}
?>
