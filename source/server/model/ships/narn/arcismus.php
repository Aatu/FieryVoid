<?php declare(strict_types=1);
class Arcismus extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 375;
        $this->faction = "Civilians";
        $this->phpclass = "Arcismus";
        $this->imagePath = "img/ships/arcismus.png";
        $this->shipClass = "Narn Arcismus Supply Ship";
		$this->canvasSize = 170; //img has 200px per side
        $this->shipSizeClass = 3;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("cargo shuttles"=>4);         

	    $this->isd = 2242;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 5;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(5, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 11, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 10, 4));
        $this->addPrimarySystem(4, new Hangar(4, 4, 1));
		$this->addPrimarySystem(5, new JumpEngine(4, 15, 3, 32));
		$this->addPrimarySystem(6, new CargoBay(4, 20));
  
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(9, new BurstBeam(4, 6, 3, 270, 90));
        $this->addFrontSystem(10, new BurstBeam(4, 6, 3, 270, 90));
        
        $this->addRightSystem(11, new Thruster(4, 15, 0, 3, 4));
        $this->addRightSystem(12, new CargoBay(4, 30));
        $this->addRightSystem(13, new LightPulse(2, 4, 2, 0, 120));
        
        $this->addLeftSystem(14, new Thruster(4, 15, 0, 3, 3));
        $this->addLeftSystem(15, new CargoBay(4, 30));
        $this->addLeftSystem(16, new LightPulse(2, 4, 2, 240, 360));
        
        $this->addAftSystem(17, new Thruster(3, 12, 0, 5, 2));
        $this->addAftSystem(18, new LightPulse(4, 4, 2, 90, 270));
        $this->addAftSystem(19, new BurstBeam(2, 6, 3, 90, 270));
        $this->addAftSystem(20, new LightPulse(4, 4, 2, 90, 270));
        $this->addAftSystem(21, new Thruster(3, 12, 0, 5, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 34));
        $this->addAftSystem(23, new Structure( 5, 34));
        $this->addLeftSystem(24, new Structure( 4, 42));
        $this->addRightSystem(25, new Structure( 4, 42));
        $this->addPrimarySystem(27, new Structure( 5, 28));       
        
        $this->hitChart = array(
        		0=> array(
        				6 => "Structure",
						8 => "Cargo Bay",
						11 => "Jump Engine",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				8 => "Thruster",
        				11 => "Burst Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				9 => "Light Pulse Cannon",
						11 => "Burst Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				5 => "Thruster",
        				8 => "Light Pulse Cannon",
        				12 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
        				8 => "Light Pulse Cannon",
        				12 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
