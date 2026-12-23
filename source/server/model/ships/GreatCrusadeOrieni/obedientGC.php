<?php declare(strict_types=1);
class obedientGC extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 340;
        $this->faction = "Great Crusade Orieni Imperium";
        $this->phpclass = "obedientGC";
        $this->imagePath = "img/ships/GCobedient.png";
        $this->shipClass = "Obedient Patrol Frigate (2228)";
        $this->agile = true;
        $this->canvasSize = 100;

		$this->unofficial = true;
	    
		$this->isd = 2228;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 11, 2, 6));
        $this->addPrimarySystem(3, new Engine(3, 16, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(1, 1, 1));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 6, 3));
        $this->addPrimarySystem(6, new Thruster(2, 10, 0, 6, 4));        
        
        $this->addFrontSystem(7, new GaussRifle(3, 8, 4, 300, 60));  
        $this->addFrontSystem(8, new LightLaser(1, 4, 3, 270, 90));
        $this->addFrontSystem(9, new ImpRapidGatling(2, 4, 2, 240, 120));
        $this->addFrontSystem(10, new Thruster(2, 7, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(2, 7, 0, 3, 1));
 
        $this->addAftSystem(12, new ImpRapidGatling(2, 4, 2, 120, 360));
        $this->addAftSystem(13, new ImpRapidGatling(2, 4, 2, 0, 240));
        $this->addAftSystem(14, new Thruster(2, 6, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(2, 6, 0, 4, 2));   
       
        $this->addPrimarySystem(18, new Structure(4, 36));
        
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
			7 => "Gauss Rifle",
			8 => "Light Laser",
			9 => "Improved Gatling Railgun",
			17 => "Structure",
			20 => "Primary",
		),
		2=> array(
			7 => "Thruster",
			9 => "Improved Gatling Railgun",
			17 => "Structure",
			20 => "Primary",
		),
	);
        
        }
    }
?>

        