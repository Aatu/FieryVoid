<?php declare(strict_types=1);
class TethysBeta extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 300;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "TethysBeta";
        $this->imagePath = "img/ships/tethys.png";
        $this->shipClass = "Tethys Police Cutter (Beta)";
			$this->variantOf = "Tethys Police Cutter (Alpha)";
			$this->occurence = "common";
        $this->canvasSize = 100;
	    
	    $this->isd = 2158;
 		$this->unofficial = 'S'; //HRT design released after AoG demise
       
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 2, 4));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 6, 2));
		$this->addPrimarySystem(4, new Hangar(4, 2, 2));
		$this->addPrimarySystem(5, new Thruster(3, 7, 0, 3, 3));
		$this->addPrimarySystem(6, new Thruster(3, 7, 0, 3, 4));
		
        $this->addFrontSystem(7, new Thruster(3, 7, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 7, 0, 3, 1));
        $this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 240, 360));
        $this->addFrontSystem(10, new LightParticleBeamShip(1, 2, 1, 270, 90));
        $this->addFrontSystem(11, new LightParticleBeamShip(1, 2, 1, 270, 90));
        $this->addFrontSystem(12, new LightParticleBeamShip(1, 2, 1, 270, 90));
        $this->addFrontSystem(13, new MediumPlasma(3, 5, 3, 0, 120));
		
        $this->addAftSystem(14, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(16, new LightParticleBeamShip(1, 2, 1, 180, 360));
        $this->addAftSystem(17, new LightParticleBeamShip(1, 2, 1, 90, 270));
        $this->addAftSystem(18, new LightParticleBeamShip(1, 2, 1, 0, 180));
	
        $this->addPrimarySystem(20, new Structure( 4, 38));
        
		$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        11 => "Scanner",
                        14 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        8 => "Medium Plasma Cannon",
                        12 => "Light Particle Beam",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        10 => "Light Particle Beam",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}



?>
