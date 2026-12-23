<?php declare(strict_types=1);
class Steadfast1780 extends MediumShip{
    /*Orieni Steadfast Escort Corvette, variant ISD 1780 (WoCR)*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 395;
		$this->faction = "Orieni Imperium";
        $this->phpclass = "Steadfast1780";
        $this->imagePath = "img/ships/steadfast.png";
        $this->shipClass = "Steadfast Escort Corvette (Early)";	    
        $this->variantOf = "Steadfast Escort Corvette";
	    $this->isd = 1780;
        $this->agile = true;
        $this->canvasSize = 100;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
		$this->iniativebonus = 60;
        
         
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 15, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 15, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(1, 1, 1));
		$this->addPrimarySystem(5, new Thruster(2, 10, 0, 5, 3));
		$this->addPrimarySystem(6, new Thruster(2, 10, 0, 5, 4));        
		

        $this->addFrontSystem(7, new GaussCannon(1, 10, 4, 300, 60));
        $this->addFrontSystem(8, new GaussCannon(1, 10, 4, 300, 60));
        $this->addFrontSystem(9, new OrieniGatlingRG(1, 4, 1, 180, 60));
        $this->addFrontSystem(10, new OrieniGatlingRG(1, 4, 1, 300, 180));
        $this->addFrontSystem(11, new Thruster(1, 6, 0, 2, 1));
        $this->addFrontSystem(12, new Thruster(1, 6, 0, 2, 1));
        $this->addFrontSystem(13, new Thruster(1, 6, 0, 2, 1));

        $this->addAftSystem(14, new LightLaser(0, 4, 3, 180, 360));
        $this->addAftSystem(15, new LightLaser(1, 4, 3, 0, 180));    
        $this->addAftSystem(16, new OrieniGatlingRG(1, 4, 1, 120, 360));
        $this->addAftSystem(17, new OrieniGatlingRG(1, 4, 1, 0, 240));
        $this->addAftSystem(18, new Thruster(1, 6, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(1, 8, 0, 4, 2));
        $this->addAftSystem(20, new Thruster(1, 6, 0, 3, 2));    
        
       
        $this->addPrimarySystem(22, new Structure(4, 46));
		


	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			5 => "Thruster",
			8 => "Gauss Cannon",
			11 => "Gatling Railgun",
			17 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			8 => "Light Laser",
			10 => "Gatling Railgun",
			17 => "Structure",
			20 => "Primary",
		),
	);

		
        }
    }
?>
