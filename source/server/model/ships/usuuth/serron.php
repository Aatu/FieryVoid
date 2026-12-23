<?php declare(strict_types=1);
class Serron extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 375;
        $this->faction = "Usuuth Coalition";
        $this->phpclass = "Serron";
        $this->imagePath = "img/ships/UsuuthSerron.png";
		$this->canvasSize = 200;
        $this->shipClass = "Serron Attack Ship";
        $this->isd = 1952;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 1.5;
        $this->pivotcost = 2;
        $this->iniativebonus = 35;
        
        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 15, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 12, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(5, 1, 1));
        $this->addPrimarySystem(5, new Thruster(4, 9, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(4, 9, 0, 3, 4));
        
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(9, new HvyParticleProjector(3, 8, 3, 300, 60));
        $this->addFrontSystem(10, new LightParticleProjector(2, 3, 1, 240, 60));
        $this->addFrontSystem(11, new ParticleProjector(2, 6, 1, 270, 90));
        $this->addFrontSystem(12, new LightParticleProjector(2, 3, 1, 300, 120));
        $this->addFrontSystem(13, new HvyParticleProjector(3, 8, 3, 300, 60));
        
        $this->addAftSystem(14, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(16, new ParticleProjector(2, 6, 1, 240, 60));
        $this->addAftSystem(17, new ParticleProjector(2, 6, 1, 300, 120));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 4, 44));
        $this->addAftSystem(19, new Structure( 4, 44));
        $this->addPrimarySystem(21, new Structure( 6, 45));
        $this->hitChart = array(
            0=> array(
                8 => "Structure",
                10 => "Thruster",
                12 => "Scanner",
                15 => "Engine",
                16 => "Hangar",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
                4 => "Thruster",
                5 => "Particle Projector",
                7 => "Heavy Particle Projector",
                9 => "Light Particle Projector",
                18 => "Structure",
                20 => "Primary",
            ),
            2=> array(
                6 => "Thruster",
                8 => "Particle Projector",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}


?>
