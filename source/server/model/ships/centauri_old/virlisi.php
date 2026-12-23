<?php declare(strict_types=1);
class Virlisi extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
  		$this->pointCost = 280;
  		$this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Virlisi";
        $this->imagePath = "img/ships/centauriVirlisi.png"; 
        $this->shipClass = "Virlisi Logistics Ship";
        $this->shipSizeClass = 3;
		$this->canvasSize = 210;		
        
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup

		$this->isd = 1969;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 5;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 3, 5));
        $this->addPrimarySystem(3, new Hangar(4, 3, 1));
        $this->addPrimarySystem(4, new Engine(4, 16, 0, 8, 3));
		
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(7, new Hangar(3, 8, 2));
		$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 240, 60));
 		$this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 300, 120));
        
        $this->addAftSystem(10, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(11, new Thruster(4, 15, 0, 4, 2));
		$this->addAftSystem(12, new LightParticleBeamShip(2, 2, 1, 60, 240));
 		$this->addAftSystem(13, new LightParticleBeamShip(2, 2, 1, 120, 300));

         
        $this->addLeftSystem(14, new Thruster(3, 15, 0, 4, 3));
        $this->addLeftSystem(15, new CargoBay(2, 66));
        $this->addLeftSystem(16, new CargoBay(2, 66));		
		$this->addLeftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 360));
		
		$this->addRightSystem(18, new Thruster(3, 15, 0, 4, 4));
         $this->addRightSystem(19, new CargoBay(2, 66));  
         $this->addRightSystem(20, new CargoBay(2, 66));      
        $this->addRightSystem(21, new LightParticleBeamShip(2, 2, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 44));
        $this->addAftSystem(23, new Structure( 4, 36));
        $this->addLeftSystem(24, new Structure( 3, 40));
        $this->addRightSystem(25, new Structure( 3, 40));
        $this->addPrimarySystem(27, new Structure( 4, 40));
        
        $this->hitChart = array(
        		0=> array(
        				10 => "Structure",
        				12 => "Scanner",
        				14 => "Engine",
					16 => "Hangar",
        				18 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				7 => "Light Particle Beam",
        				10 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				9 => "Light Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				5 => "Light Particle Beam",
        				12 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				5 => "Light Particle Beam",
        				12 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
