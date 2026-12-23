<?php declare(strict_types=1);
class wlcChlonasHeArpa extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 285;
		$this->faction = "Civilians";
        $this->phpclass = "wlcChlonasHeArpa";
        $this->imagePath = "img/ships/ChlonasHeArpa.png";
        $this->shipClass = "Chlonas He'Arpa Transport";
        $this->canvasSize = 200;
		$this->fighters = array("cargo shuttles"=>4); 		
	    
		$this->isd = 2200;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 5;
        $this->pivotcost = 4;
		$this->iniativebonus = -10;
		
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 3, 3));
        $this->addPrimarySystem(3, new Engine(3, 11, 0, 6, 6));
		$this->addPrimarySystem(4, new Hangar(3, 4, 2));
		$this->addPrimarySystem(5, new CargoBay(2, 100));
		
        $this->addFrontSystem(6, new Thruster(2, 15, 0, 4, 1));
        $this->addFrontSystem(7, new CustomLightMatterCannon(2, 0, 0, 240, 0));
        $this->addFrontSystem(8, new CustomLightMatterCannon(2, 0, 0, 0, 120));
		
        $this->addAftSystem(9, new Thruster(2, 14, 0, 6, 2));
        $this->addAftSystem(10, new CustomLightMatterCannon(2, 0, 0, 180, 300));
        $this->addAftSystem(11, new CustomLightMatterCannon(2, 0, 0, 60, 180));
       
		$this->addLeftSystem(12, new LightParticleBeamShip(2, 2, 1, 120, 0));
		$this->addLeftSystem(13, new LightParticleBeamShip(2, 2, 1, 180, 60));
        $this->addLeftSystem(14, new CargoBay(3, 50));
        $this->addLeftSystem(15, new Thruster(2, 11, 0, 4, 3));
		
   		$this->addRightSystem(16, new LightParticleBeamShip(2, 2, 1, 300, 180));
		$this->addRightSystem(17, new LightParticleBeamShip(2, 2, 1, 0, 240));
        $this->addRightSystem(18, new CargoBay(3, 50));
        $this->addRightSystem(19, new Thruster(2, 11, 0, 4, 4));
		
		
        $this->addFrontSystem(20, new Structure(3, 28));
        $this->addAftSystem(21, new Structure(3, 28));
        $this->addLeftSystem(22, new Structure(3, 28));
        $this->addRightSystem(23, new Structure(3, 28));
        $this->addPrimarySystem(25, new Structure(4, 30));
        
		$this->hitChart = array(
			0=> array(
				5 => "Structure",
				11 => "Cargo Bay",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				7 => "Light Matter Cannon",
				17 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				8 => "Light Matter Cannon",
				17 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				6 => "Light Particle Beam",
				9 => "Cargo Bay",
				17 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				6 => "Light Particle Beam",
				9 => "Cargo Bay",
				17 => "Structure",
				20 => "Primary",
			),
		);
    }
}
?>
