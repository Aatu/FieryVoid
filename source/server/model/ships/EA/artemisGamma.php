<?php declare(strict_types=1);
class ArtemisGamma extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 650;
        $this->faction = "Earth Alliance";
        $this->phpclass = "ArtemisGamma";
        $this->imagePath = "img/ships/artemis.png";
        $this->shipClass = "Artemis Gunship (Gamma)";
        $this->isd = 2216;
        
        $this->variantOf = "Artemis Heavy Frigate (Beta)";
        $this->occurence = "uncommon";
 		$this->unofficial = 'S'; //design released after AoG demise
        
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
         
        $this->addPrimarySystem(0, new Reactor(6, 20, 0, -2));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 14, 3, 5));
        $this->addPrimarySystem(3, new Engine(6, 13, 0, 8, 2));
        $this->addPrimarySystem(4, new Hangar(6, 2, 1));
        $this->addPrimarySystem(5, new Thruster(5, 13, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(5, 13, 0, 4, 4));        
        $this->addPrimarySystem(7, new ParticleCannon(5, 8, 7, 240, 0));
        $this->addPrimarySystem(8, new ParticleCannon(5, 8, 7, 0, 120));
        $this->addFrontSystem(9, new Thruster(5, 8, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(5, 8, 0, 3, 1));       
        $this->addFrontSystem(11, new ParticleCannon(5, 8, 7, 240, 0));
        $this->addFrontSystem(12, new ParticleCannon(5, 8, 7, 0, 120));
        $this->addFrontSystem(13, new InterceptorMkI(2, 4, 1, 270, 90));        
        
        $this->addAftSystem(14, new Thruster(5, 12, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(5, 12, 0, 4, 2));
        $this->addAftSystem(16, new ParticleCannon(5, 8, 7, 180, 300));
        $this->addAftSystem(17, new ParticleCannon(5, 8, 7, 60, 180));
        $this->addAftSystem(18, new InterceptorMkI(2, 4, 1, 90, 270));
        
        $this->addAftSystem(19, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addAftSystem(21, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addAftSystem(22, new StdParticleBeam(2, 4, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 6, 40));
        $this->addAftSystem(24, new Structure( 6, 40));
        $this->addPrimarySystem(26, new Structure( 6, 45));
        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
                    9 => "Particle Cannon",
                    11 => "Thruster",
                    13 => "Scanner",
                    15 => "Engine",
                    16 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
                    6 => "Particle Cannon",
                    8 => "Interceptor I",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    5 => "Thruster",
                    8 => "Standard Particle Beam",
                    10 => "Particle Cannon",
                    12 => "Interceptor I",
                    18 => "Structure",
                    20 => "Primary",
            ),
      );
    }
}


?>
