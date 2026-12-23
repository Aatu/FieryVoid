<?php declare(strict_types=1);
class tonak extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 550;
        $this->faction = "Hurr Republic";
        $this->phpclass = "tonak";
        $this->imagePath = "img/ships/hurrBoroca.png";
        $this->shipClass = "Tonak Battle Scout";
        $this->shipSizeClass = 3;

        $this->occurence = "rare";
        $this->variantOf = 'Boroca Gunship';
        $this->isd = 2229;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 4;
        $this->pivotcost = 4;
         
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(4, 16, 4, 5));
        $this->addPrimarySystem(3, new Hangar(2, 2, 1));
   
        $this->addFrontSystem(4, new Thruster(3, 8, 0, 3, 1));
	$this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
	$this->addFrontSystem(6, new StdParticleBeam(2, 4, 1, 300, 60));
	$this->addFrontSystem(7, new StdParticleBeam(2, 4, 1, 300, 60));
        
	$this->addAftSystem(8, new Thruster(3, 16, 0, 4, 2));
	$this->addAftSystem(9, new Engine(4, 14, 0, 4, 5));
       	$this->addAftSystem(10, new JumpEngine(4, 20, 4, 36));
	$this->addAftSystem(11, new Engine(4, 14, 0, 4, 5));
	$this->addAftSystem(12, new Thruster(3, 16, 0, 4, 2));
                
        $this->addLeftSystem(13, new Thruster(3, 12, 0, 4, 3));
        $this->addLeftSystem(14, new ElintScanner(3, 9, 2, 2));
	$this->addLeftSystem(15, new StdParticleBeam(2, 4, 1, 270, 90)); 
	$this->addLeftSystem(16, new StdParticleBeam(2, 4, 1, 270, 90)); 
	$this->addLeftSystem(17, new StdParticleBeam(2, 4, 1, 90, 270)); 
	$this->addLeftSystem(18, new StdParticleBeam(2, 4, 1, 90, 270));  
        $this->addRightSystem(19, new Thruster(3, 12, 0, 4, 4));
        $this->addRightSystem(20, new ElintScanner(3, 9, 2, 2));
	$this->addRightSystem(21, new StdParticleBeam(2, 4, 1, 270, 90)); 
	$this->addRightSystem(22, new StdParticleBeam(2, 4, 1, 270, 90)); 
	$this->addRightSystem(23, new StdParticleBeam(2, 4, 1, 90, 270)); 
	$this->addRightSystem(24, new StdParticleBeam(2, 4, 1, 90, 270)); 
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 5, 42));
        $this->addAftSystem(26, new Structure( 5, 50));
        $this->addLeftSystem(27, new Structure( 4, 55));
        $this->addRightSystem(28, new Structure( 4, 55));
        $this->addPrimarySystem(30, new Structure( 5, 55));
        
        $this->hitChart = array(
        		0=> array(
        				12 => "Structure",
        				15 => "ELINT Scanner",
        				16 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				6 => "Thruster",
                        		11 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
                        		8 => "Jump Engine",
                        		13 => "Engine",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				6 => "Thruster",
                        		10 => "Standard Particle Beam",
        				12 => "ELINT Scanner",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
                        		10 => "Standard Particle Beam",
        				12 => "ELINT Scanner",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
