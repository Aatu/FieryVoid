<?php declare(strict_types=1);
class Dragonship extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
  		$this->pointCost = 650;
  		$this->faction = "Raiders";
        $this->phpclass = "Dragonship";
        $this->imagePath = "img/ships/dragonship.png";
        $this->shipClass = "Dragonship";
        $this->shipSizeClass = 3;
        $this->fighters = array("heavy"=>12);
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";

		$this->isd = 2245;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
   
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(5, 14, 6));
        $this->addPrimarySystem(5, new CargoBay(5, 12));
        $this->addPrimarySystem(6, new JumpEngine(5, 15, 4, 24));
  
        $this->addFrontSystem(7, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 15, 0, 4, 1));        
        $this->addFrontSystem(9, new MediumPulse(4, 6, 3, 300, 60));
        $this->addFrontSystem(10, new PlasmaAccelerator(4, 10, 5, 300, 60));
        $this->addFrontSystem(11, new HeavyPlasma(4, 8, 5, 300, 60));
        $this->addFrontSystem(12, new MediumPulse(4, 6, 3, 300, 60));

        $this->addAftSystem(13, new Thruster(3, 8, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(4, 16, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(4, 16, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(3, 8, 0, 2, 2));
        $this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 120, 300));
        $this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 60, 240));
        
  		$this->addLeftSystem(19, new Thruster(4, 15, 0, 5, 3));
		$this->addLeftSystem(20, new ParticleCannon(3, 8, 7, 180, 360));
		$this->addLeftSystem(21, new TwinArray(2, 6, 2, 180, 360));
		
  		$this->addRightSystem(22, new Thruster(4, 15, 0, 5, 4));
  		$this->addRightSystem(23, new ParticleCannon(3, 8, 7, 0, 180));
  		$this->addRightSystem(24, new TwinArray(2, 6, 2, 0, 180));
  		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 5, 52));
        $this->addAftSystem(26, new Structure( 4, 52));
        $this->addLeftSystem(27, new Structure( 5, 52));
        $this->addRightSystem(28, new Structure( 5, 52));
        $this->addPrimarySystem(30, new Structure( 5, 55));
        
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
        				8 => "Plasma Accelerator",
        				10 => "Heavy Plasma Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				8 => "Thruster",
        				10 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				5 => "Particle Cannon",
        				7 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				5 => "Particle Cannon",
        				7 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
