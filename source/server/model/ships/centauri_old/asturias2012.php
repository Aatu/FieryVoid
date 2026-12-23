<?php declare(strict_types=1);
class Asturias2012 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 530;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Asturias2012";
        $this->imagePath = "img/ships/astur.png"; 
		$this->canvasSize = 200; 
        $this->shipSizeClass = 3;
        $this->shipClass = "Asturias Carrier (2012)";
        $this->variantOf = "Astur Assault Ship";   
		$this->occurence = "uncommon";
        //$this->limited = 33;
	    $this->isd = 2012;
		

        $this->fighters = array("heavy"=>30); //12 per side hangar, 6 in PRIMARY hangar
		
        $this->forwardDefense = 17;
        $this->sideDefense = 16;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 3;
                 
        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 8, 3));
		$this->addPrimarySystem(4, new JumpEngine(5, 20, 3, 20));
		$this->addPrimarySystem(5, new Hangar(5, 9));
		$this->addPrimarySystem(6, new CargoBay(4, 8));
        
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new LightParticleBeamShip(3, 2, 1, 240, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(3, 2, 1, 270, 90));
        $this->addFrontSystem(11, new LightParticleBeamShip(3, 2, 1, 300, 120));
        
        $this->addAftSystem(12, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(4, 15, 0, 4, 2));    
        $this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 120, 300));
        $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 60, 240));
        
		$this->addLeftSystem(16, new Thruster(3, 12, 0, 4, 3));
		$this->addLeftSystem(17, new Hangar(5, 12));
        $this->addLeftSystem(18, new LightParticleBeamShip(3, 2, 1, 240, 60));
        $this->addLeftSystem(19, new LightParticleBeamShip(3, 2, 1, 180, 360));
        
		$this->addRightSystem(20, new Thruster(3, 12, 0, 4, 4));
		$this->addRightSystem(21, new Hangar(5, 12));
        $this->addRightSystem(22, new LightParticleBeamShip(3, 2, 1, 300, 120));
        $this->addRightSystem(23, new LightParticleBeamShip(3, 2, 1, 0, 180));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 4, 50));
        $this->addAftSystem(25, new Structure( 4, 36));
        $this->addLeftSystem(26, new Structure( 4, 42));
        $this->addRightSystem(27, new Structure( 4, 42));
        $this->addPrimarySystem(29, new Structure( 5, 40));
	    
	    
		//d20 hit chart
		$this->hitChart = array(
			
			0=> array(
				6 => "Structure",
				8 => "Cargo Bay",
				10 => "Scanner",
				13 => "Engine",
				15 => "Jump Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				10 => "Light Particle Beam",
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
				4 => "Thruster",
				8 => "Light Particle Beam",
				12 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				8 => "Light Particle Beam",
				12 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}
?>
