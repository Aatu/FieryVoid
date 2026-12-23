<?php declare(strict_types=1);
class Astur2005 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 455;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Astur2005";
        $this->imagePath = "img/ships/astur.png"; 
		$this->canvasSize = 200; 
        $this->shipSizeClass = 3;
        $this->shipClass = "Astur Assault Ship (2005)";
        $this->variantOf = "Astur Assault Ship";
        //$this->limited = 33;
	    $this->isd = 2005;

        $this->fighters = array("assault shuttles"=>24);
		
        $this->forwardDefense = 17;
        $this->sideDefense = 16;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 3;
                 
        $this->addPrimarySystem(0, new Reactor(5, 23, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 8, 4));
		$this->addPrimarySystem(4, new JumpEngine(5, 20, 3, 20));
		$this->addPrimarySystem(5, new Hangar(5, 5, 2));
		$this->addPrimarySystem(6, new CargoBay(4, 16));
        
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new HeavyPlasma(3, 8, 5, 300, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 300, 120));
        
        $this->addAftSystem(12, new Thruster(4, 15, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(4, 15, 0, 4, 2));    
        $this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 120, 300));
        $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 60, 240));
        
		$this->addLeftSystem(16, new Thruster(4, 12, 0, 4, 3));
		$this->addLeftSystem(17, new Hangar(5, 12));
        $this->addLeftSystem(18, new HeavyPlasma(3, 8, 5, 240, 360));
        $this->addLeftSystem(19, new LightParticleBeamShip(2, 2, 1, 180, 360));
        
		$this->addRightSystem(20, new Thruster(4, 12, 0, 4, 4));
		$this->addRightSystem(21, new Hangar(5, 12));
        $this->addRightSystem(22, new HeavyPlasma(3, 8, 5, 0, 120));
        $this->addRightSystem(23, new LightParticleBeamShip(2, 2, 1, 0, 180));
                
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
				7 => "Light Particle Beam",
				10 => "Heavy Plasma Cannon",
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
				6 => "Light Particle Beam",
				8 => "Heavy Plasma Cannon",
				12 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				6 => "Light Particle Beam",
				8 => "Heavy Plasma Cannon",
				12 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}
?>
