<?php declare(strict_types=1);
class Scorava extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 450;
	$this->faction = "Descari Committees";
        $this->phpclass = "Scorava";
        $this->imagePath = "img/ships/DescariScorava.png";
        $this->shipClass = "Scorava Cruiser";
        $this->shipSizeClass = 3;
        $this->fighters = array("medium"=>24);  
	    $this->isd = 2217;
		
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 2;

        
        $this->addPrimarySystem(0, new Reactor(5, 19, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 15, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(5, 26, 12));
        
        $this->addFrontSystem(5, new LightPlasma(3, 4, 2, 270, 90));
        $this->addFrontSystem(6, new LightPlasma(3, 4, 2, 270, 90));       
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));        
        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 270, 90));
			
        $this->addAftSystem(11, new LightPlasma(3, 4, 2, 90, 270));
        $this->addAftSystem(12, new LightPlasma(3, 4, 2, 90, 270));
        $this->addAftSystem(13, new LightParticleBeamShip(2, 2, 1, 90, 270));
        $this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 90, 270)); 
        $this->addAftSystem(15, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(16, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(17, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(18, new Thruster(4, 9, 0, 3, 2));
		
		$this->addLeftSystem(19, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(20, new LightParticleBeamShip(2, 2, 1, 180, 0));	
		$this->addLeftSystem(21, new MediumPlasma(3, 5, 3, 300, 0));
		$this->addLeftSystem(22, new MediumPlasma(3, 5, 3, 300, 0));
        $this->addLeftSystem(23, new Thruster(4, 15, 0, 4, 3));
              			  
		$this->addRightSystem(24, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(25, new LightParticleBeamShip(2, 2, 1, 0, 180));	
		$this->addRightSystem(26, new MediumPlasma(3, 5, 3, 0, 60));
		$this->addRightSystem(27, new MediumPlasma(3, 5, 3, 0, 60));
		$this->addRightSystem(28, new Thruster(4, 15, 0, 4, 4));
        
		
		//structures
        $this->addFrontSystem(29, new Structure(4, 44));
        $this->addAftSystem(30, new Structure(4, 48));
        $this->addLeftSystem(31, new Structure(4, 62));
        $this->addRightSystem(32, new Structure(4, 62));
        $this->addPrimarySystem(34, new Structure(5, 45));
		
		
		$this->hitChart = array(
			0=> array(
				10 => "Structure",
				12 => "Scanner",
				14 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				8 => "Light Plasma Cannon",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				9 => "Thruster",
				11 => "Light Plasma Cannon",
				13 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				7 => "Medium Plasma Cannon",
				9 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				7 => "Medium Plasma Cannon",
				9 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);        
    }	
}



?>
