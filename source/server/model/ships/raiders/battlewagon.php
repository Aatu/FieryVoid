<?php declare(strict_types=1);
class Battlewagon extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 540;
        $this->faction = "Raiders";
        $this->phpclass = "Battlewagon";
        $this->imagePath = "img/ships/RaiderBattlewagon.png";
        $this->shipClass = "Battlewagon";
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>24);
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";

		$this->isd = 2242;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 26, 12, 0, 'fighters', array(), false, array('DeltaV'))); //Delta-V-only bay        
        $this->addPrimarySystem(5, new CargoBay(4, 18));
        $this->addPrimarySystem(6, new JumpEngine(5, 15, 4, 24));
  
        $this->addFrontSystem(7, new Thruster(4, 32, 0, 6, 1));
        $this->addFrontSystem(8, new MediumPulse(3, 6, 3, 300, 60));
        $this->addFrontSystem(9, new MediumLaser(3, 6, 5, 300, 60));
        $this->addFrontSystem(10, new MediumPulse(3, 6, 3, 300, 60));
        $this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 240, 360));
        $this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 240, 360));
        $this->addFrontSystem(13, new StdParticleBeam(2, 4, 1, 0, 120));
        $this->addFrontSystem(14, new StdParticleBeam(2, 4, 1, 0, 120));

        $this->addAftSystem(15, new TwinArray(2, 6, 2, 120, 300));
        $this->addAftSystem(16, new TwinArray(2, 6, 2, 60, 240));
        $this->addAftSystem(17, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(18, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(19, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(20, new Thruster(4, 8, 0, 2, 2));
        
        $this->addLeftSystem(21, new Thruster(3, 15, 0, 5, 3));
        $this->addLeftSystem(22, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addLeftSystem(23, new StdParticleBeam(2, 4, 1, 180, 360));
  
        $this->addRightSystem(24, new Thruster(3, 15, 0, 5, 4));
        $this->addRightSystem(25, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addRightSystem(26, new StdParticleBeam(2, 4, 1, 0, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 5, 56));
        $this->addAftSystem(28, new Structure( 4, 48));
        $this->addLeftSystem(29, new Structure( 4, 52));
        $this->addRightSystem(30, new Structure( 4, 52));
        $this->addPrimarySystem(32, new Structure( 5, 50));
        
        $this->hitChart = array(
        		0=> array(
        				7 => "Structure",
        				8 => "Cargo Bay",
        				10 => "Jump Engine",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "Medium Pulse Cannon",
        				7 => "Medium Laser",
        				10 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				7 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				7 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
