<?php declare(strict_types=1);
class Prophet1780 extends BaseShip{
     /*Orieni Prophet Command Ship, variant ISD 1780 (WoCR)*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 725;
		$this->faction = "Orieni Imperium";
        $this->phpclass = "Prophet1780";
        $this->imagePath = "img/ships/prophet.png";
        $this->canvasSize = 280;
        $this->shipClass = "Prophet Command Ship (early)";
        //$this->variantOf = "Prophet Command Ship";
	        $this->variantOf = 'OBSOLETE'; //awaiting all games it's used in, then is to be removed from active ships list
	    $this->isd = 1780;
        $this->limited = 33;
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>12, "Hunter-Killers"=>18, "assault shuttles"=>6);
		
        $this->forwardDefense = 19;
        $this->sideDefense = 19;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 6;
        $this->rollcost = 4;
        $this->pivotcost = 3;
        $this->limited = 33;
        
        $this->addPrimarySystem(0, new Reactor(5, 34, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 30, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 30, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 30, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(5, 37, 30));
        $this->addPrimarySystem(5, new JumpEngine(5, 40, 6, 25));
        $this->addPrimarySystem(6, new HKControlNodeOrieni(5, 24, 3, 3));
        
        $this->addFrontSystem(7, new SoMissileRack(5, 6, 0, 270, 90));
        $this->addFrontSystem(8, new SoMissileRack(5, 6, 0, 270, 90));
        $this->addFrontSystem(9, new GaussCannon(2, 10, 4, 270, 90));
        $this->addFrontSystem(10, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(11, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(12, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(13, new CargoBay(2, 25));
        $this->addFrontSystem(14, new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(15, new Thruster(2, 15, 0, 2, 1));
        $this->addFrontSystem(16, new Thruster(2, 15, 0, 2, 1));
        
	$this->addAftSystem(17, new SoMissileRack(5, 6, 0, 90, 270));
        $this->addAftSystem(18, new GaussCannon(4, 10, 4, 90, 270));
        $this->addAftSystem(19, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(20, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(21, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(22, new CargoBay(2, 25));
        $this->addAftSystem(23, new Thruster(2, 15, 0, 2, 2));
        $this->addAftSystem(24, new Thruster(2, 15, 0, 2, 2));
        $this->addAftSystem(25, new Thruster(2, 15, 0, 2, 2));
        $this->addAftSystem(26, new Thruster(2, 15, 0, 2, 2));
		
        $this->addLeftSystem(27, new SoMissileRack(5, 6, 0, 240, 60));
        $this->addLeftSystem(28, new GaussCannon(2, 10, 4, 180, 360));
        $this->addLeftSystem(29, new LaserLance(2, 6, 4, 180, 360));
        $this->addLeftSystem(30, new LaserLance(2, 6, 4, 180, 360));
        $this->addLeftSystem(31, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(32, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(33, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(34, new CargoBay(2, 25));
        $this->addLeftSystem(35, new Thruster(4, 25, 0, 6, 3));

        $this->addRightSystem(36, new SoMissileRack(5, 6, 0, 300, 120));
        $this->addRightSystem(37, new GaussCannon(2, 10, 4, 0, 180));    
        $this->addRightSystem(38, new LaserLance(2, 6, 4, 0, 180));
        $this->addRightSystem(39, new LaserLance(2, 6, 4, 0, 180));
        $this->addRightSystem(40, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(41, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(42, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(43, new CargoBay(2, 25));    
	$this->addRightSystem(44, new Thruster(4, 25, 0, 6, 4));
		
	//structures
        $this->addFrontSystem(45, new Structure(4, 60));
        $this->addAftSystem(46, new Structure(4, 60));
        $this->addLeftSystem(47, new Structure(4, 68));
        $this->addRightSystem(48, new Structure(4, 68));
        $this->addPrimarySystem(50, new Structure(5, 60));
        


	//d20 hit chart
	$this->hitChart = array(
		
		//PRIMARY
		0=> array( 
			7 => "Structure",
			9 => "Jump Engine",
			11 => "Scanner",
			13 => "Engine",
			16 => "Hangar",
			18 => "HK Control Node",
			19 => "Reactor",
			20 => "C&C",
		),
		//Forward
		1=> array(
			3 => "Thruster",
			5 => "Class-SO Missile Rack",
			7 => "Gauss Cannon",
			9 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Aft
		2=> array(
			5 => "Thruster",
			6 => "Class-SO Missile Rack",
			8 => "Gauss Cannon",
			10 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Port
		3=> array(
			3 => "Thruster",
			5 => "Laser Lance",
			7 => "Gauss Cannon",
			8 => "Class-SO Missile Rack",
			10 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
		//Starboard
		4=> array(
			3 => "Thruster",
			5 => "Laser Lance",
			7 => "Gauss Cannon",
			8 => "Class-SO Missile Rack",
			10 => "Gatling Railgun",
			12 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),
	);



    }
}
