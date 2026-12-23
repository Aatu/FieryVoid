<?php declare(strict_types=1);
class Arcismur extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 275;
        $this->faction = "Civilians";
        $this->phpclass = "Arcismur";
        $this->imagePath = "img/ships/arcismus.png";
        $this->shipClass = "Narn Arcismur Heavy Transport";
			$this->variantOf = "Narn Arcismus Supply Ship";
			$this->occurence = "common";
		$this->canvasSize = 170; //img has 200px per side
        $this->shipSizeClass = 3;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("cargo shuttles"=>4);         

	    $this->isd = 2212;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 5;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(5, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 11, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 10, 4));
        $this->addPrimarySystem(4, new Hangar(4, 4, 1));
		$this->addPrimarySystem(5, new CargoBay(4, 40));
  
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new LightParticleBeamShip(4, 2, 1, 270, 90));
        $this->addFrontSystem(9, new LightParticleBeamShip(4, 2, 1, 270, 90));
        
        $this->addRightSystem(10, new Thruster(4, 15, 0, 3, 4));
        $this->addRightSystem(11, new CargoBay(4, 30));
        $this->addRightSystem(12, new LightParticleBeamShip(4, 2, 1, 0, 120));
        
        $this->addLeftSystem(13, new Thruster(4, 15, 0, 3, 3));
        $this->addLeftSystem(14, new CargoBay(4, 30));
        $this->addLeftSystem(15, new LightParticleBeamShip(4, 2, 1, 240, 360));
        
        $this->addAftSystem(16, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(17, new LightParticleBeamShip(4, 2, 1, 90, 270));
        $this->addAftSystem(18, new LightParticleBeamShip(4, 2, 1, 90, 270));
        $this->addAftSystem(19, new LightParticleBeamShip(4, 2, 1, 90, 270));
        $this->addAftSystem(20, new Thruster(3, 12, 0, 4, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 34));
        $this->addAftSystem(22, new Structure( 5, 34));
        $this->addLeftSystem(23, new Structure( 4, 42));
        $this->addRightSystem(24, new Structure( 4, 42));
        $this->addPrimarySystem(26, new Structure( 5, 28));       
        
        $this->hitChart = array(
        		0=> array(
        				6 => "Structure",
						11 => "Cargo Bay",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				8 => "Thruster",
        				11 => "Light Particle Beam",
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
        				5 => "Thruster",
        				8 => "Light Particle Beam",
        				12 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
        				8 => "Light Particle Beam",
        				12 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
