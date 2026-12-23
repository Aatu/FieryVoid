<?php declare(strict_types=1);
class Scorran extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 725;
	$this->faction = "Descari Committees";
        $this->phpclass = "Scorran";
        $this->imagePath = "img/ships/DescariScorran.png";
        $this->shipClass = "Scorran New Heavy Cruiser";
        $this->shipSizeClass = 3;
	    $this->isd = 2250;
        $this->limited = 10;
		$this->fighters = array("normal"=>12);
	    
		
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        
        
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 20, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(5, 14));
		$this->addPrimarySystem(5, new JumpEngine(5, 24, 3, 28));
        
        $this->addFrontSystem(6, new HeavyPlasmaBolter(4, 0, 0, 300, 60));
        $this->addFrontSystem(7, new HeavyPlasmaBolter(4, 0, 0, 300, 60));
        $this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));        
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 300, 60));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 300, 60));
			
        $this->addAftSystem(12, new LightPlasmaBolter(3, 0, 0, 120, 240));
        $this->addAftSystem(13, new LightPlasmaBolter(3, 0, 0, 120, 240)); 
        $this->addAftSystem(14, new Thruster(4, 20, 0, 10, 2));

		
		$this->addLeftSystem(15, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 0));				
		$this->addLeftSystem(18, new MediumLaser(4, 6, 5, 240, 360));
		$this->addLeftSystem(19, new MediumLaser(4, 6, 5, 180, 300));
        $this->addLeftSystem(20, new Thruster(3, 15, 0, 4, 3));
              			  
		$this->addRightSystem(21, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(22, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(23, new LightParticleBeamShip(2, 2, 1, 0, 180));			
		$this->addRightSystem(24, new MediumLaser(4, 6, 5, 0, 120));
		$this->addRightSystem(25, new MediumLaser(4, 6, 5, 60, 180));
		$this->addRightSystem(26, new Thruster(3, 15, 0, 4, 4));
        
		
		//structures
        $this->addFrontSystem(27, new Structure(5, 42));
        $this->addAftSystem(28, new Structure(4, 40));
        $this->addLeftSystem(29, new Structure(5, 48));
        $this->addRightSystem(30, new Structure(5, 48));
        $this->addPrimarySystem(32, new Structure(5, 60));
		
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				10 => "Jump Engine",
				12 => "Scanner",
				14 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				6 => "Light Particle Beam",
				10 => "Heavy Plasma Bolter",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				9 => "Light Plasma Bolter",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				7 => "Medium Laser",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				7 => "Medium Laser",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);        
    }	
}



?>
