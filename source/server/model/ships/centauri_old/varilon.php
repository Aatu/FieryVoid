<?php declare(strict_types=1);
class Varilon extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 345;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Varilon";
        $this->imagePath = "img/ships/balciron.png";
        $this->shipClass = "Varilon Close Escort";
        $this->occurence = "rare";
        $this->variantOf = "Balciron Destroyer";
        $this->isd = 1985; //2005 refit just adds a point of armor on a few thrustres, not worth additional design IMO
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 35;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 3));
        $this->addPrimarySystem(1, new CnC(5, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 15, 3, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new Thruster(4, 10, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 10, 0, 5, 4));
        
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new TacLaser(3, 5, 3, 300, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addFrontSystem(12, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addFrontSystem(13, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addFrontSystem(14, new LightParticleBeamShip(2, 2, 1, 300, 120));

        $this->addAftSystem(15, new Thruster(3, 14, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(3, 14, 0, 3, 2));
        $this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addAftSystem(19, new LightParticleBeamShip(2, 2, 1, 120, 300));
        $this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 60, 240));
        $this->addAftSystem(21, new LightParticleBeamShip(2, 2, 1, 0, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 52));
        $this->addAftSystem(23, new Structure( 4, 60));
        $this->addPrimarySystem(25, new Structure( 4, 40));
        
        
        
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    12 => "Thruster",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
                    7 => "Tactical Laser",
                    10 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    10 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
        
    }

}



?>
