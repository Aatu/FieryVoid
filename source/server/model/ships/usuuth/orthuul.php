<?php declare(strict_types=1);
class Orthuul  extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 600;
        $this->faction = "Usuuth Coalition";
        $this->phpclass = "Orthuul";
        $this->imagePath = "img/ships/UsuuthOrthuus.png";
		$this->canvasSize = 200;
        $this->shipClass = "Orthuul Fleet Scout";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>24);
        $this->occurence = "unique";
        $this->variantOf = "Orthuus Battle Leader";
        $this->iniativebonus = 5;
        $this->isd = 1995;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        
        $this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 20, 9, 8));
        $this->addPrimarySystem(3, new Engine(5, 24, 0, 12, 4));
        $this->addPrimarySystem(4, new Hangar(7, 28, 6));
        
        $this->addFrontSystem(5, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new ParticleProjector(2, 6, 1, 300, 60));
        $this->addFrontSystem(8, new ParticleProjector(2, 6, 1, 300, 60));
        $this->addFrontSystem(9, new ParticleProjector(2, 6, 1, 300, 60));
        $this->addFrontSystem(10, new HvyParticleProjector(4, 8, 3, 300, 60));
        $this->addFrontSystem(11, new HvyParticleProjector(4, 8, 3, 300, 60));
        
        $this->addAftSystem(12, new JumpEngine(4, 12, 3, 30));
        $this->addAftSystem(13, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(17, new ParticleProjector(2, 6, 1, 120, 240));
        $this->addAftSystem(18, new ParticleProjector(2, 6, 1, 120, 240));
        $this->addAftSystem(19, new ParticleProjector(2, 6, 1, 120, 240));
        
        $this->addLeftSystem(20, new Thruster(4, 12, 0, 4, 3));
        $this->addLeftSystem(21, new HvyParticleProjector(4, 8, 3, 180, 0));
        $this->addLeftSystem(22, new LightParticleProjector(2, 3, 1, 180, 0));
        $this->addLeftSystem(23, new LightParticleProjector(2, 3, 1, 180, 0));
        $this->addLeftSystem(24, new LightParticleProjector(2, 3, 1, 180, 0));
        
        $this->addRightSystem(25, new Thruster(4, 12, 0, 4, 4));
        $this->addRightSystem(26, new HvyParticleProjector(4, 8, 3, 0, 180));
        $this->addRightSystem(27, new LightParticleProjector(2, 3, 1, 0, 180));
        $this->addRightSystem(28, new LightParticleProjector(2, 3, 1, 0, 180));
        $this->addRightSystem(29, new LightParticleProjector(2, 3, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure( 4, 30));
        $this->addAftSystem(31, new Structure( 4, 30));
        $this->addLeftSystem(32, new Structure( 4, 30));
        $this->addRightSystem(33, new Structure( 4, 30));
        $this->addPrimarySystem(35, new Structure( 6, 30));
        
        $this->hitChart = array(
            0=> array(
                9 => "Structure",
                12 => "Hangar",
                14 => "ELINT Scanner",
                16 => "Engine",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
                4 => "Thruster",
                7 => "Heavy Particle Projector",
                9 => "Particle Projector",
                18 => "Structure",
                20 => "Primary",
            ),
            2=> array(
                6 => "Thruster",
                9 => "Particle Projector",
                11 => "Jump Engine",
                18 => "Structure",
                20 => "Primary",
            ),
            3=> array(
                5 => "Thruster",
                7 => "Heavy Particle Projector",
                9 => "Light Particle Projector",
                18 => "Structure",
                20 => "Primary",
            ),
            4=> array(
                5 => "Thruster",
                7 => "Heavy Particle Projector",
                9 => "Light Particle Projector",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}
?>
