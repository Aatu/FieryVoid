<?php declare(strict_types=1);
class Armus extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
  		$this->pointCost = 175;
  		$this->faction = "Civilians";
        $this->phpclass = "Armus";
        $this->imagePath = "img/ships/centauriArmusCapit.png";
        $this->shipClass = "Armus Long-Haul Freighter";
        $this->shipSizeClass = 3;
        $this->fighters = array("cargoshuttles"=>3);
		$this->canvasSize = 175;		
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup


		$this->isd = 1730;
        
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
		$this->addPrimarySystem(4, new CargoBay(2, 15));
		$this->addPrimarySystem(5, new CargoBay(2, 15));
		
        $this->addFrontSystem(6, new Thruster(3, 6, 0, 1, 1));
        $this->addFrontSystem(7, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(8, new Thruster(3, 6, 0, 1, 1));		
		$this->addFrontSystem(9, new CargoBay(2, 15));
		$this->addFrontSystem(10, new CargoBay(2, 15));
		$this->addFrontSystem(11, new ParticleProjector(2, 6, 1, 240, 120));
        
        $this->addAftSystem(12, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 10, 0, 2, 2));
		$this->addAftSystem(15, new CargoBay(2, 15));
		$this->addAftSystem(16, new CargoBay(2, 15));
        $this->addAftSystem(17, new Engine(3, 10, 0, 6, 3));
        
        $this->addLeftSystem(18, new Thruster(3, 13, 0, 3, 3));
		$this->addLeftSystem(19, new CargoBay(2, 15));
		$this->addLeftSystem(20, new ParticleProjector(2, 6, 1, 180, 360));
		
		$this->addRightSystem(21, new Thruster(3, 13, 0, 3, 4));
		$this->addRightSystem(22, new CargoBay(2, 15));
        $this->addRightSystem(23, new ParticleProjector(2, 6, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 3, 32));
        $this->addAftSystem(25, new Structure( 3, 36));
        $this->addLeftSystem(26, new Structure( 3, 30));
        $this->addRightSystem(27, new Structure( 3, 30));
        $this->addPrimarySystem(29, new Structure( 4, 30));
        
        $this->hitChart = array(
        		0=> array(
        				10 => "Structure",
        				12 => "Scanner",
        				14 => "Cargo Bay",
						16 => "Hangar",
        				18 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				7 => "Particle Projector",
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
        				7 => "Particle Projector",
        				9 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				7 => "Particle Projector",
        				9 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}