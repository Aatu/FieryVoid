<?php declare(strict_types=1);
class Taras extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 355;
        $this->faction = "Centauri Republic (WotCR)";
    $this->phpclass = "Taras";
    $this->imagePath = "img/ships/tacit.png";
    $this->shipClass = "Taras Strike Destroyer";
    $this->canvasSize = 200;
	    $this->variantOf = "Tacit Police Cruiser";
        $this->occurence = "uncommon";
		$this->isd = 2002;

    $this->forwardDefense = 11;
    $this->sideDefense = 13;

    $this->turncost = 0.5;
    $this->turndelaycost = 0.66;
    $this->accelcost = 2;
    $this->rollcost = 2;
    $this->pivotcost = 2;
    $this->iniativebonus = 30;
        
    $this->addPrimarySystem(0, new Reactor(5, 14, 0, 0));
    $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
    $this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
    $this->addPrimarySystem(3, new Engine(4, 20, 0, 12, 3));
    $this->addPrimarySystem(4, new Hangar(4, 3, 3));
    $this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
    $this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));

    $this->addFrontSystem(7, new Thruster(3, 8, 0, 2, 1));
    $this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
    $this->addFrontSystem(9, new MediumPLasma(3, 5, 3, 300, 60));
    $this->addFrontSystem(10, new MediumPLasma(3, 5, 3, 300, 60));
    $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 240, 120));

    $this->addAftSystem(12, new Thruster(3, 8, 0, 4, 2));
    $this->addAftSystem(13, new Thruster(3, 8, 0, 4, 2));
    $this->addAftSystem(14, new Thruster(3, 8, 0, 4, 2));
    $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 180, 360));
    $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 60, 300));
    $this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 0, 180));

    $this->addFrontSystem(18, new Structure( 4, 40));
    $this->addPrimarySystem(20, new Structure( 5, 40));
    $this->addAftSystem(21, new Structure( 4, 38));
	
	
        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
                    12 => "Thruster",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    9 => "Medium Plasma Cannon",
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
        );
	
	
	
    }

}



?>
