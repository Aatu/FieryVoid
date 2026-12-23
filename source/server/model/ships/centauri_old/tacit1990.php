<?php declare(strict_types=1);
class Tacit1990 extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 325;
        $this->faction = "Centauri Republic (WotCR)";
    $this->phpclass = "Tacit1990";
    $this->imagePath = "img/ships/tacit.png";
    $this->canvasSize = 200;
    $this->shipClass = "Tacit Police Cruiser (1990)";
    $this->variantOf = "Tacit Police Cruiser";
	$this->isd = 1990;

    $this->forwardDefense = 11;
    $this->sideDefense = 13;

    $this->turncost = 0.5;
    $this->turndelaycost = 0.66;
    $this->accelcost = 2;
    $this->rollcost = 2;
    $this->pivotcost = 2;
    $this->iniativebonus = 30;
        
    $this->addPrimarySystem(0, new Reactor(5, 12, 0, -2));
    $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
    $this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
    $this->addPrimarySystem(3, new Engine(4, 20, 0, 12, 2));
    $this->addPrimarySystem(4, new Hangar(4, 3, 3));
    $this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
    $this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));

    $this->addFrontSystem(7, new Thruster(3, 8, 0, 2, 1));
    $this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
    $this->addFrontSystem(9, new TacLaser(3, 5, 4, 300, 60));
    $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 270, 90));
    $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 240, 120));
    $this->addFrontSystem(12, new LightParticleBeamShip(2, 2, 1, 270, 90));
    
    $this->addAftSystem(13, new Thruster(3, 8, 0, 4, 2));
    $this->addAftSystem(14, new Thruster(3, 8, 0, 4, 2));
    $this->addAftSystem(15, new Thruster(3, 8, 0, 4, 2));
    $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 360));
    $this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 60, 300));
    $this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 0, 180));
    
    $this->addFrontSystem(19, new Structure( 4, 40));
    $this->addPrimarySystem(21, new Structure( 5, 40));
    $this->addAftSystem(22, new Structure( 4, 38));
	
	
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
                    7 => "Tactical Laser",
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
