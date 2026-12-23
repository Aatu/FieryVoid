<?php declare(strict_types=1);
class Aurillia extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 575;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Aurillia";
        $this->imagePath = "img/ships/astur.png"; 
		$this->canvasSize = 200; 
        $this->shipSizeClass = 3;
        $this->shipClass = "Aurillia Cruiser";
        $this->variantOf = "Astur Assault Ship";   
		$this->occurence = "uncommon";
        //$this->limited = 33;
	    $this->isd = 1872;
		

        $this->fighters = array("heavy"=>6); 
		
        $this->forwardDefense = 17;
        $this->sideDefense = 16;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 3;
                 
        $this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 8, 3));
		$this->addPrimarySystem(4, new JumpEngine(5, 20, 3, 20));
		$this->addPrimarySystem(5, new Hangar(5, 9));
        
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(8, new TacLaser(3, 5, 4, 270, 90));
        $this->addFrontSystem(9, new TacLaser(3, 5, 4, 270, 90));
        
        $this->addAftSystem(10, new Thruster(3, 15, 0, 4, 2));
        $this->addAftSystem(11, new Thruster(3, 15, 0, 4, 2));    
        $this->addAftSystem(12, new TacLaser(2, 5, 4, 90, 270));
        
		$this->addLeftSystem(13, new Thruster(3, 12, 0, 4, 3));
		//$this->addLeftSystem(new Hangar(5, 12));
        $this->addLeftSystem(14, new ImperialLaser(3, 8, 5, 300, 60));
        $this->addLeftSystem(15, new ParticleProjector(3, 6, 1, 240, 60));
        $this->addLeftSystem(16, new ParticleProjector(2, 6, 1, 180, 360));
        
		$this->addRightSystem(17, new Thruster(3, 12, 0, 4, 4));
		//$this->addRightSystem(new Hangar(5, 12));
        $this->addRightSystem(18, new ImperialLaser(3, 8, 5, 300, 60));
        $this->addRightSystem(19, new ParticleProjector(3, 6, 1, 300, 120));
        $this->addRightSystem(20, new ParticleProjector(2, 6, 1, 0, 180));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 50));
        $this->addAftSystem(22, new Structure( 3, 36));
        $this->addLeftSystem(23, new Structure( 4, 42));
        $this->addRightSystem(24, new Structure( 4, 42));
        $this->addPrimarySystem(26, new Structure( 5, 40));
	    
	    
		//d20 hit chart
		$this->hitChart = array(			
			0=> array(
				7 => "Structure",
				10 => "Scanner",
				12 => "Engine",
				14 => "Jump Engine",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				9 => "Tactical Laser",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				9 => "Tactical Laser",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				5 => "Thruster",
				8 => "Particle Projector",
				10 => "Imperial Laser",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				5 => "Thruster",
				8 => "Particle Projector",
				10 => "Imperial Laser",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}
?>
