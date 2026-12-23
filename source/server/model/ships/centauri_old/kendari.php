<?php declare(strict_types=1);
class Kendari extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 500;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Kendari";
        $this->imagePath = "img/ships/kendari.png";
        $this->shipClass = "Kendari Fleet Scout";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>6);
        $this->limited = 33;
	    $this->isd = 1912;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;    
         
        $this->addPrimarySystem(0, new Reactor(6, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 25, 4, 9));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 8, 3));
	$this->addPrimarySystem(4, new Hangar(4, 8));      
		
        $this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1)); 
        $this->addFrontSystem(7, new ParticleProjector(2, 6, 1, 270, 90));
        $this->addFrontSystem(8, new ParticleProjector(2, 6, 1, 270, 90));
        $this->addFrontSystem(9, new SentinelPointDefense(1, 4, 1, 240, 60));
        $this->addFrontSystem(10, new SentinelPointDefense(1, 4, 1, 300, 120));

        $this->addAftSystem(11, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(13, new JumpEngine(5, 25, 3, 20));
        $this->addAftSystem(14, new SentinelPointDefense(1, 4, 1, 120, 240));
        
	$this->addLeftSystem(15, new Thruster(3, 15, 0, 5, 3));
        $this->addLeftSystem(16, new ParticleProjector(2, 6, 1, 180, 360));
        
	$this->addRightSystem(17, new Thruster(3, 15, 0, 5, 4));
        $this->addRightSystem(18, new ParticleProjector(2, 6, 1, 0 , 180));     
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 4, 40));
        $this->addAftSystem(20, new Structure( 3, 44));
        $this->addLeftSystem(21, new Structure( 4, 45));
        $this->addRightSystem(22, new Structure( 4, 45));
        $this->addPrimarySystem(24, new Structure( 5, 40));
	    
	    
	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Structure",
			13 => "ELINT Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			6 => "Thruster",
			8 => "Sentinel Point Defense",
			10 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			7 => "Sentinel Point Defense",
			12 => "Jump Engine",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			6 => "Thruster",
			9 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			6 => "Thruster",
			9 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),
	);
	    
    }
}
?>
