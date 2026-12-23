<?php declare(strict_types=1);
class ShepherdBeta extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 180;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "ShepherdBeta";
        $this->imagePath = "img/ships/shepherd.png";
        $this->shipClass = "Shepherd Fighter Transport (Beta)";
			$this->variantOf = "Shepherd Fighter Transport (Alpha)";
			$this->occurence = "common";
        $this->canvasSize = 80;
 		$this->unofficial = 'S'; //HRT design released after AoG demise

		$this->fighters = array("normal"=>6); 
        
        $this->isd = 2184;

        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 3, 5));
		$this->addPrimarySystem(3, new Hangar(3, 1));
		$this->addPrimarySystem(4, new Thruster(3, 8, 0, 2, 3));
		$this->addPrimarySystem(5, new Thruster(3, 8, 0, 2, 4));
		
        $this->addFrontSystem(6, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(3, 6, 0, 2, 1));
		$this->addFrontSystem(8, new Hangar(0, 6));
        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 270, 90));
		$this->addFrontSystem(10, new InterceptorPrototype(2, 4, 1, 270, 90));
		
        $this->addAftSystem(11, new Thruster(3, 6, 0, 2, 2));
        $this->addAftSystem(12, new Thruster(3, 6, 0, 2, 2));
        $this->addAftSystem(13, new Engine(3, 11, 0, 4, 2));
        $this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addAftSystem(16, new InterceptorPrototype(2, 4, 1, 90, 270));
	
        $this->addPrimarySystem(18, new Structure( 4, 40));

        $this->hitChart = array(
            0=> array(
                    11 => "Thruster",
                    14 => "Scanner",
					16 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
					8 => "Hangar",
					9 => "Interceptor Prototype",
                    10 => "Light Particle Beam",
					17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Light Particle Beam",
					9 => "Interceptor Prototype", 
                    11 => "Engine",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );		
    }

}



?>
