<?php declare(strict_types=1);
class Orrono extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 700;
		$this->faction = "Corillani Theocracy";
        $this->phpclass = "Orrono";
        $this->imagePath = "img/ships/CorillaniOrrono.png";
        $this->shipClass = "Orrono Watchcruiser";
        $this->shipSizeClass = 3;
	    $this->isd = 2230;
		$this->notes = 'Defenders of Corillan (DoC)';
        $this->limited = 33;						    
		
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;

        
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 20, 5, 10));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 12, 4));
        $this->addPrimarySystem(4, new JumpEngine(4, 15, 4, 36));       
      
        $this->addFrontSystem(5, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(7, new LightParticleCannon(3, 6, 5, 300, 60));	
        $this->addFrontSystem(8, new LightParticleCannon(3, 6, 5, 300, 60)); 
        $this->addFrontSystem(9, new TwinArray(2, 6, 2, 270, 90));                 

        $this->addAftSystem(10, new TwinArray(2, 6, 2, 90, 270));
        $this->addAftSystem(11, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(4, 10, 0, 4, 2));     
		
		$this->addLeftSystem(14, new MediumPlasma(3, 5, 3, 240, 360));
        $this->addLeftSystem(15, new TwinArray(2, 6, 2, 240, 60));
        $this->addLeftSystem(16, new Thruster(3, 8, 0, 3, 3));
        $this->addLeftSystem(17, new Thruster(3, 8, 0, 3, 3));
        $this->addLeftSystem(18, new Hangar(2, 2, 1));        
		
 		$this->addRightSystem(19, new MediumPlasma(3, 5, 3, 0, 120));
        $this->addRightSystem(20, new TwinArray(2, 6, 2, 300, 120));
        $this->addRightSystem(21, new Thruster(3, 8, 0, 3, 4));
        $this->addRightSystem(22, new Thruster(3, 8, 0, 3, 4));
        $this->addRightSystem(23, new Hangar(2, 2, 1));        
        
		
        $this->addFrontSystem(24, new Structure(4, 40));
        $this->addAftSystem(25, new Structure(4, 40));
        $this->addLeftSystem(26, new Structure(4, 48));
        $this->addRightSystem(27, new Structure(4, 48));
        $this->addPrimarySystem(29, new Structure(5, 40));
		
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				12 => "Jump Engine",
				15 => "ELINT Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "Light Particle Cannon",
				9 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				8 => "Thruster",
				10 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				7 => "Thruster",
				9 => "Medium Plasma Cannon",
				11 => "Twin Array",
				12 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				7 => "Thruster",
				9 => "Medium Plasma Cannon",
				11 => "Twin Array",
				12 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}



?>
