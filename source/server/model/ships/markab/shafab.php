<?php declare(strict_types=1);
class Shafab extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        $this->pointCost = 625;
        $this->faction = "Markab Theocracy";
        $this->phpclass = "Shafab";
        $this->isd = 2012;        
        $this->imagePath = "img/ships/MarkabCruiser.png"; 
        $this->shipClass = "Shafab Heavy Cruiser";
        $this->shipSizeClass = 3;
        $this->canvasSize = 200;
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->fighters = array("normal"=>12);

		$this->enhancementOptionsEnabled[] = 'MARK_FERV'; //To activate Religious Fervor attributes.
        
        $this->addPrimarySystem(0, new Reactor(4, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 18, 8, 8));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 6, 2));
        $this->addPrimarySystem(4, new Hangar(4, 16));
		
        $this->addFrontSystem(5, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new ParticleCannon(4, 8, 7, 300, 60));
        $this->addFrontSystem(8, new ParticleCannon(4, 8, 7, 300, 60));
        $this->addFrontSystem(9, new PlasmaWaveTorpedo(4, 7, 4, 300, 60));
        
        $this->addAftSystem(10, new Thruster(4, 13, 0, 4, 2));
        $this->addAftSystem(11, new Thruster(4, 13, 0, 4, 2));
        $this->addAftSystem(12, new ScatterGun(2, 8, 3, 120, 360));
        $this->addAftSystem(13, new ScatterGun(2, 8, 3, 0, 240));
		
        $this->addLeftSystem(14, new Thruster(4, 13, 0, 3, 3));
        $this->addLeftSystem(15, new StunBeam(3, 6, 5, 300, 360));
        $this->addLeftSystem(16, new HeavyPlasma(4, 8, 5, 240, 360));
        $this->addLeftSystem(17, new ScatterGun(2, 8, 3, 180, 60));
		
        $this->addRightSystem(18, new Thruster(4, 13, 0, 3, 4));
        $this->addRightSystem(19, new StunBeam(3, 6, 5, 0, 60));
        $this->addRightSystem(20, new HeavyPlasma(4, 8, 5, 0, 120));
        $this->addRightSystem(21, new ScatterGun(2, 8, 3, 300, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 36));
        $this->addAftSystem(23, new Structure( 4, 36));
        $this->addLeftSystem(24, new Structure( 4, 49));
        $this->addRightSystem(25, new Structure( 4, 49));
        $this->addPrimarySystem(27, new Structure( 4, 36));
    
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    12 => "Scanner",
                    14 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
            		5 => "Plasma Wave",
            		8 => "Particle Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
            		9 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
                    6 => "Stun Beam",
                    8 => "Heavy Plasma Cannon",
                    10 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
                    6 => "Stun Beam",
                    8 => "Heavy Plasma Cannon",
                    10 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
