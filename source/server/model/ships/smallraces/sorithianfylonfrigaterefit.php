<?php declare(strict_types=1);
class SorithianFylonFrigateRefit extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 325;
        $this->faction = "Small Races";
        $this->phpclass = "SorithianFylonFrigateRefit";
        $this->imagePath = "img/ships/SorinthianFylonFrigate.png";
        $this->shipClass = "Sorithian Fylon Frigate (Refit)";
			$this->variantOf = "Sorithian Fylon Frigate";
			$this->occurence = "common";
        $this->isd = 2225;
	$this->canvasSize = 100;
	
 		$this->unofficial = 'S'; //design released after AoG demise
	
	    $this->notes = 'Uses Basic missiles.';
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
 
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 3, 4));
        $this->addPrimarySystem(3, new Engine(3, 8, 0, 6, 2));
	$this->addPrimarySystem(4, new Thruster(2, 6, 0, 3, 3));
	$this->addPrimarySystem(5, new Thruster(2, 6, 0, 3, 4));

        $this->addFrontSystem(6, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(7, new LightLaser(2, 4, 3, 300, 60));
        $this->addFrontSystem(8, new LightLaser(2, 4, 3, 300, 60));
	$this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 240, 360));
	$this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 0, 120));
        $this->addFrontSystem(11, new SoMissileRack(3, 6, 0, 240, 360));
        $this->addFrontSystem(12, new SoMissileRack(3, 6, 0, 0, 120));

	$this->addAftSystem(13, new LightParticleBeamShip(2, 2, 1, 180, 300));
	$this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 60, 180));
        $this->addAftSystem(15, new Thruster(2, 6, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(2, 6, 0, 3, 2));

        $this->addPrimarySystem(18, new Structure(3, 36));
        
		$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        11 => "Scanner",
                        14 => "Engine",
                        17 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        3 => "Thruster",
                        7 => "Light Laser",
			10 => "Class-SO Missile Rack",
                        12 => "Light Particle Beam",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        7 => "Light Particle Beam",
                        14 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>
