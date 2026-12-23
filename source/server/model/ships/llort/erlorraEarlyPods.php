<?php declare(strict_types=1);
class ErlorraEarlyPods extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 600;
        $this->faction = "Llort";
        $this->phpclass = "ErlorraEarlyPods";
        $this->imagePath = "img/ships/LlortErlorra.png";
        $this->shipClass = "Erlorra Early Cruiser (w/Cargo Pods)";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>12);
     
        $this->occurence = "common";
        $this->variantOf = 'Erlorra Raiding Cruiser';
        $this->isd = 2215;
   
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
         
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 13, 5, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 11, 3));
        $this->addPrimarySystem(4, new Hangar(5, 14,12));
        $this->addPrimarySystem(5, new JumpEngine(5, 15, 5, 20));
  
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 4, 1));
		$this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(8, new ParticleCannon(4, 8, 7, 240, 30));
        $this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 270, 90));
		$this->addFrontSystem(10, new HeavyPlasma(4, 8, 5, 0, 120));
        
        $this->addAftSystem(11, new StdParticleBeam(2, 4, 1, 120, 360));
		$this->addAftSystem(12, new HeavyPlasma(4, 8, 5, 120, 240));
		$this->addAftSystem(13, new LightParticleBeamShip(1, 2, 1, 90, 270));
        $this->addAftSystem(14, new Thruster(4, 9, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(4, 9, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(4, 9, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(4, 6, 0, 2, 2));

        $this->addLeftSystem(18, new Thruster(4, 15, 0, 5, 3));
        $this->addLeftSystem(19, new ParticleCannon(4, 8, 7, 180, 360));
        $this->addLeftSystem(20, new ScatterGun(3, 8, 3, 180, 360));
  
        $this->addRightSystem(21, new Thruster(4, 13, 0, 4, 4));
        $this->addRightSystem(22, new CargoBay(5, 20));
        $this->addRightSystem(23, new CargoBay(5, 20));
        $this->addRightSystem(24, new CargoBay(5, 20));
        $this->addRightSystem(25, new CargoBay(5, 20));
        $this->addRightSystem(26, new CargoBay(5, 20));
        $this->addRightSystem(27, new TwinArray(2, 6, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure( 5, 44));
        $this->addAftSystem(29, new Structure( 5, 48));
        $this->addLeftSystem(30, new Structure( 5, 56));
        $this->addRightSystem(31, new Structure( 5, 64));
        $this->addPrimarySystem(33, new Structure( 5, 50));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "Jump Engine",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				7 => "Particle Cannon",
        				8 => "Standard Particle Beam",
        				10 => "Heavy Plasma Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Heavy Plasma Cannon",
        				10 => "Standard Particle Beam",
        				11 => "Light Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				5 => "Thruster",
        				7 => "Particle Cannon",
					9 => "Scattergun",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				8 => "Twin Array",
        				11 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
