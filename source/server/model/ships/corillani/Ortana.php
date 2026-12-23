<?php declare(strict_types=1);
class Ortana extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Corillani Theocracy";
        $this->phpclass = "Ortana";
        $this->imagePath = "img/ships/CorillaniIntona.png";
        $this->shipClass = "Ortana Battle Scout";
        $this->shipSizeClass = 3;
	    $this->isd = 2241;
		$this->notes = 'Orillani Space Forces (OSF)';
        $this->occurence = "rare";
		$this->variantOf = "Intona Strike Cruiser";
        $this->limited = 33;						    
 		$this->unofficial = 'S'; //design released after AoG demise
		
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        
        $this->addPrimarySystem(0, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(4, 16, 6, 8));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 12, 3));
        $this->addPrimarySystem(4, new JumpEngine(4, 15, 4, 36));
        $this->addPrimarySystem(5, new Hangar(2, 2, 1));
        
      
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new MediumPlasma(4, 5, 3, 300, 60));	
        $this->addFrontSystem(9, new MediumPlasma(4, 5, 3, 300, 60)); 
        $this->addFrontSystem(10, new TwinArray(2, 6, 2, 270, 90));                
        $this->addFrontSystem(11, new TwinArray(2, 6, 2, 270, 90));    

        $this->addAftSystem(12, new TwinArray(2, 6, 2, 90, 270));
        $this->addAftSystem(13, new Thruster(3, 5, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(3, 5, 0, 2, 2));    
		
		$this->addLeftSystem(17, new MediumPlasma(4, 5, 3, 240, 360));
        $this->addLeftSystem(18, new TwinArray(2, 6, 2, 180, 360));
        $this->addLeftSystem(19, new Thruster(4, 10, 0, 3, 3));
        $this->addLeftSystem(20, new Thruster(3, 5, 0, 2, 3));
		
 		$this->addRightSystem(21, new MediumPlasma(3, 5, 3, 0, 120));
        $this->addRightSystem(22, new TwinArray(2, 6, 2, 0, 180));
        $this->addRightSystem(23, new Thruster(4, 10, 0, 3, 4));
        $this->addRightSystem(24, new Thruster(3, 5, 0, 2, 4));
        
		
        $this->addFrontSystem(25, new Structure(4, 36));
        $this->addAftSystem(26, new Structure(4, 30));
        $this->addLeftSystem(27, new Structure(4, 44));
        $this->addRightSystem(28, new Structure(4, 44));
        $this->addPrimarySystem(30, new Structure(4, 36));
		
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				11 => "Jump Engine",
				13 => "ELINT Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "Medium Plasma Cannon",
				10 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				9 => "Thruster",
				10 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				9 => "Thruster",
				11 => "Medium Plasma Cannon",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				9 => "Thruster",
				11 => "Medium Plasma Cannon",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}



?>
