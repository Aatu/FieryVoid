<?php declare(strict_types=1);
class MissileBarge extends BaseShip{
    //I'm implimenting this one without a hit chart because we will need a subfunction to pass hits to primary for the cargo bay
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 550;
        $this->faction = "Civilians";
        $this->phpclass = "missilebarge";
        $this->imagePath = "img/ships/OreBarge.png"; //need to change
        $this->shipClass = "Missile Barge";
        $this->shipSizeClass = 3;
        $this->limited = 33;
        $this->isd = 2191;
		$this->fighters = array("cargo shuttles"=>6);         
        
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
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(3, 6, 1));
        $this->addPrimarySystem(5, new CargoBay(2, 240));
        $this->addPrimarySystem(6, new ReloadRack(3, 9));
        $this->addPrimarySystem(7, new ReloadRack(3, 9));
        
        $this->addFrontSystem(8, new Thruster(3, 17, 0, 3, 1));
        $this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 240, 360));
        $this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 0, 120));
		$this->addFrontSystem(11, new SoMissileRack(2, 6, 0, 240, 360));
		$this->addFrontSystem(12, new SoMissileRack(2, 6, 0, 0, 120));
		
        $this->addRightSystem(13, new Thruster(3, 13, 0, 4, 4));
        $this->addRightSystem(14, new SoMissileRack(2, 6, 0, 0, 180));
        $this->addRightSystem(15, new SoMissileRack(2, 6, 0, 0, 180));
        
        $this->addLeftSystem(16, new Thruster(3, 13, 0, 4, 3));
		$this->addLeftSystem(17, new SoMissileRack(2, 6, 0, 180, 360));
		$this->addLeftSystem(18, new SoMissileRack(2, 6, 0, 180, 360));
		
        $this->addAftSystem(19, new StdParticleBeam(2, 4, 1, 180, 300));
        $this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 60, 180));
        $this->addAftSystem(21, new Thruster(3, 21, 0, 6, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 3, 36));
        $this->addAftSystem(23, new Structure( 3, 36));
        $this->addLeftSystem(24, new Structure( 3, 36));
        $this->addRightSystem(25, new Structure( 3, 36));
        $this->addPrimarySystem(27, new Structure( 5, 40));   
        
        $this->hitChart = array(
        		0=> array(
        				4 => "Structure",
        				6 => "Reload Rack",
        				12 => "Cargo Bay",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				7 => "Standard Particle Beam",
        				9 => "Class-SO Missile Rack",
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
        				5 => "Thruster",
        				7 => "Class-SO Missile Rack",
        				10 => "0:Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
        				7 => "Class-SO Missile Rack",
        				10 => "0:Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}