<?php declare(strict_types=1);
class Capit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
  		$this->pointCost = 210;
  		$this->faction = "Civilians";
        $this->phpclass = "Capit";
        $this->imagePath = "img/ships/centauriArmusCapit.png"; 
        $this->shipClass = "Capit Priority Freighter";
        $this->shipSizeClass = 3;
        $this->fighters = array("cargoshuttles"=>3);
		$this->canvasSize = 175;		
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup



		$this->isd = 1970;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1.5;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 5;
        $this->iniativebonus = -5;
         
        $this->addPrimarySystem(0, new Reactor(3, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 2, 3));
        $this->addPrimarySystem(3, new Hangar(3, 3, 1));
		$this->addPrimarySystem(4, new JumpEngine(4, 12, 3, 40));
		
        $this->addFrontSystem(5, new Thruster(3, 6, 0, 1, 1));
        $this->addFrontSystem(6, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(3, 6, 0, 1, 1));		
		$this->addFrontSystem(8, new CargoBay(2, 15));
		$this->addFrontSystem(9, new CargoBay(2, 15));
		$this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 120));
         
        $this->addAftSystem(11, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(14, new CargoBay(2, 15));
        $this->addAftSystem(15, new CargoBay(2, 15));
        $this->addAftSystem(16, new Engine(3, 10, 0, 6, 3));
         
        $this->addLeftSystem(17, new Thruster(3, 13, 0, 3, 3));
        $this->addLeftSystem(18, new CargoBay(2, 15));		
		$this->addLeftSystem(19, new LightParticleBeamShip(2, 2, 1, 180, 360));
		
		$this->addRightSystem(20, new Thruster(3, 13, 0, 3, 4));
         $this->addRightSystem(21, new CargoBay(2, 15));       
        $this->addRightSystem(22, new LightParticleBeamShip(2, 2, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 3, 32));
        $this->addAftSystem(24, new Structure( 3, 36));
        $this->addLeftSystem(25, new Structure( 3, 30));
        $this->addRightSystem(26, new Structure( 3, 30));
        $this->addPrimarySystem(28, new Structure( 3, 36));
        
        $this->hitChart = array(
        		0=> array(
        				10 => "Structure",
        				12 => "Scanner",
        				14 => "Jump Engine",
        				18 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				7 => "Light Particle Beam",
        				10 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Engine",
        				10 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				6 => "Thruster",
        				7 => "Light Particle Beam",
        				9 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				7 => "Light Particle Beam",
        				9 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
