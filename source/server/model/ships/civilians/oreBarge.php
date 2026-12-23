<?php declare(strict_types=1);
class OreBarge extends BaseShip{
    //I'm implimenting this one without a hit chart because we will need a subfunction to pass hits to primary for the cargo bay
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 250;
        $this->faction = "Civilians";
        $this->phpclass = "OreBarge";
        $this->imagePath = "img/ships/OreBarge.png"; //need to change
        $this->shipClass = "Ore Barge";
        $this->shipSizeClass = 3;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 3;
        $this->iniativebonus = -40;
         
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 2, 3));
        $this->addPrimarySystem(3, new Engine(3, 21, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(3, 6));
        $this->addPrimarySystem(5, new CargoBay(2, 360));
  
        $this->addFrontSystem(6, new Thruster(3, 17, 0, 3, 1));
        $this->addFrontSystem(7, new StdParticleBeam(2, 4, 1, 240, 360));
        $this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 0, 120));

        $this->addRightSystem(9, new Thruster(3, 13, 0, 4, 4));
        
        $this->addLeftSystem(10, new Thruster(3, 13, 0, 4, 3));
        
        $this->addAftSystem(11, new StdParticleBeam(2, 4, 1, 180, 300));
        $this->addAftSystem(12, new StdParticleBeam(2, 4, 1, 60, 180));
        $this->addAftSystem(13, new Thruster(3, 21, 0, 6, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(14, new Structure( 3, 36));
        $this->addAftSystem(15, new Structure( 3, 36));
        $this->addLeftSystem(16, new Structure( 3, 36));
        $this->addRightSystem(17, new Structure( 3, 36));
        $this->addPrimarySystem(19, new Structure( 5, 40));       
        
        $this->hitChart = array(
        		0=> array(
        				4 => "Structure",
        				12 => "Cargo Bay",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				6 => "Thruster",
        				8 => "Standard Particle Beam",
        				12 => "0:Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Standard Particle Beam",
        				12 => "0:Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				6 => "Thruster",
        				10 => "0:Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				10 => "0:Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
