<?php declare(strict_types=1);
class Balsavor extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 430;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Balsavor";
        $this->imagePath = "img/ships/balciron.png";
        $this->shipClass = "Balsavor Gunship";
        $this->occurence = "rare";
        $this->variantOf = "Balciron Destroyer";
        $this->isd = 1985; //2005 refit adds just a point of armor on a few thrusters - not worth a separate design IMO
        
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 35;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 15, 3, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new Thruster(4, 10, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 10, 0, 5, 4));
        
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new TacLaser(3, 5, 3, 300, 60));
        $this->addFrontSystem(10, new TacLaser(3, 5, 3, 300, 60));
        $this->addFrontSystem(11, new TacLaser(3, 5, 3, 300, 60));
        $this->addFrontSystem(12, new TacLaser(3, 5, 3, 300, 60));

        $this->addAftSystem(13, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(3, 8, 0, 3, 2));        
        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 360));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 4, 52));
        $this->addAftSystem(19, new Structure( 4, 60));
        $this->addPrimarySystem(21, new Structure( 4, 40));
        
        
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
                    10 => "Tactical Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    7 => "Thruster",
                    9 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
        
        
    }

}



?>
