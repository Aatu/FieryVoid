<?php declare(strict_types=1);
class Vaconi extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Corillani Theocracy";
        $this->phpclass = "Vaconi";
        $this->imagePath = "img/ships/CorillaniVaconi.png";
        $this->shipClass = "Vaconi Strike Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>24);
	    $this->isd = 2229;
		$this->notes = 'Defenders of Corillan (DoC)';	    
		
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;

        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 8));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 12, 3));
        
        $this->addFrontSystem(4, new PlasmaAccelerator(3, 10, 5, 300, 60));
        $this->addFrontSystem(5, new PlasmaAccelerator(3, 10, 5, 300, 60));                 
        $this->addFrontSystem(6, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));        
		
        $this->addAftSystem(8, new PlasmaAccelerator(3, 10, 5, 120, 240));	
        $this->addAftSystem(9, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(10, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(11, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(4, 8, 0, 3, 2));       
		
        
 		$this->addLeftSystem(13, new HeavyPlasma(3, 8, 5, 240, 0));
        $this->addLeftSystem(14, new TwinArray(2, 6, 2, 240, 60));
        $this->addLeftSystem(15, new TwinArray(2, 6, 2, 120, 300));
        $this->addLeftSystem(16, new Thruster(3, 8, 0, 3, 3));
        $this->addLeftSystem(17, new Thruster(3, 8, 0, 3, 3));
        $this->addLeftSystem(18, new Hangar(3, 14));
		
 		$this->addRightSystem(19, new HeavyPlasma(3, 8, 5, 0, 120));
        $this->addRightSystem(20, new TwinArray(2, 6, 2, 300, 120));
        $this->addRightSystem(21, new TwinArray(2, 6, 2, 60, 240));
        $this->addRightSystem(22, new Thruster(3, 8, 0, 3, 4));
        $this->addRightSystem(23, new Thruster(3, 8, 0, 3, 4));
        $this->addRightSystem(24, new Hangar(3, 14));        
		
		
        $this->addFrontSystem(25, new Structure(4, 40));
        $this->addAftSystem(26, new Structure(4, 40));
        $this->addLeftSystem(27, new Structure(4, 48));
        $this->addRightSystem(28, new Structure(4, 48));
        $this->addPrimarySystem(30, new Structure(5, 48));
		
		
		$this->hitChart = array(
			0=> array(
				12 => "Structure",
				15 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				9 => "Plasma Accelerator",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				8 => "Thruster",
				10 => "Plasma Accelerator",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				5 => "Thruster",
				7 => "Heavy Plasma Cannon",
				11 => "Twin Array",
				13 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				5 => "Thruster",
				7 => "Heavy Plasma Cannon",
				11 => "Twin Array",
				13 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}



?>
