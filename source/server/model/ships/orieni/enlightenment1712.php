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
        
        $this->addPrimarySystem(new Reactor(5, 30, 0, 0));
        $this->addPrimarySystem(new CnC(5, 25, 0, 0));
        $this->addPrimarySystem(new Scanner(5, 25, 4, 6));
        $this->addPrimarySystem(new Engine(5, 25, 0, 8, 4));
        $this->addPrimarySystem(new Hangar(4, 15));
        $this->addPrimarySystem(new ReloadRack(6, 9));
        $this->addPrimarySystem(new CargoBay(4, 24));
              
        $this->addFrontSystem(new LaserLance(2, 6, 4, 240, 60));
        $this->addFrontSystem(new LaserLance(2, 6, 4, 300, 120));
        $this->addFrontSystem(new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(new Thruster(2, 15, 0, 2, 1));  
	    
        $this->addAftSystem(new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(new Thruster(2, 12, 0, 2, 2));
        $this->addAftSystem(new Thruster(2, 12, 0, 2, 2));
        $this->addAftSystem(new Thruster(2, 12, 0, 2, 2));
        $this->addAftSystem(new Thruster(2, 12, 0, 2, 2));
		
        $this->addLeftSystem(new SoMissileRack(3, 6, 0, 240, 360));
        $this->addLeftSystem(new SoMissileRack(3, 6, 0, 180, 300));
        $this->addLeftSystem(new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(new Hangar(3, 14));        
        $this->addLeftSystem(new CargoBay(2, 30));    
        $this->addLeftSystem(new Thruster(4, 20, 0, 6, 3));
	    
        $this->addRightSystem(new SoMissileRack(3, 6, 0, 0, 120));
        $this->addRightSystem(new SoMissileRack(3, 6, 0, 60, 180));
        $this->addRightSystem(new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(new Hangar(3, 14));        
        $this->addRightSystem(new CargoBay(2, 30));    
        $this->addRightSystem(new Thruster(4, 20, 0, 6, 4));
	    
		//structures
        $this->addFrontSystem(new Structure(4, 51));
        $this->addAftSystem(new Structure(4, 54));
        $this->addLeftSystem(new Structure(4, 60));
        $this->addRightSystem(new Structure(4, 60));
        $this->addPrimarySystem(new Structure(5, 48));
        
	    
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
