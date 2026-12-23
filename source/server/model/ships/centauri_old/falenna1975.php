<?php declare(strict_types=1);
class Falenna1975 extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 425;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Falenna1975";
        $this->imagePath = "img/ships/falenna.png";
        $this->shipClass = "Falenna Garrison Ship (1975)";
        $this->variantOf = "Falenna Garrison Ship";

        $this->fighters = array("heavy"=>6, "assault shuttles"=>6);
        $this->isd = 1975;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;        
         
        $this->addPrimarySystem(0, new Reactor(5, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 15, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
        $this->addPrimarySystem(4, new Thruster(4, 10, 0, 5, 3));
        $this->addPrimarySystem(5, new Thruster(4, 10, 0, 5, 4));
        
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Hangar(4, 14, 6));
        $this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(11, new ParticleProjector(2, 6, 1, 270, 90));
        $this->addFrontSystem(12, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(13, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(14, new LightParticleBeamShip(2, 2, 1, 300, 120));
        $this->addFrontSystem(15, new LightParticleBeamShip(2, 2, 1, 300, 120));

        $this->addAftSystem(16, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(19, new ParticleProjector(2, 6, 1, 120, 300));
        $this->addAftSystem(20, new ParticleProjector(2, 6, 1, 60, 240));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 48));
        $this->addAftSystem(22, new Structure( 4, 42));
        $this->addPrimarySystem(24, new Structure( 4, 46));
        
        
        
        $this->hitChart = array(
            0=> array(
                    11 => "Structure",
                    13 => "Thruster",
                    15 => "Scanner",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    7 => "Medium Plasma Cannon",
                    9 => "Hangar",
                    10 => "Particle Projector",
                    12 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    10 => "Particle Projector",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }

}

?>
