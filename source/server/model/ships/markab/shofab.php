<?php declare(strict_types=1);
class Shofab extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        $this->pointCost = 700;
        $this->faction = "Markab Theocracy";
        $this->phpclass = "Shofab";
        $this->isd = 2231;        
        $this->imagePath = "img/ships/MarkabCruiser.png"; 
        $this->shipClass = "Shofab Command Cruiser";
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
        $this->variantOf = 'Shafab Heavy Cruiser';
        $this->occurence = "uncommon";
        $this->iniativebonus = 5;

		$this->enhancementOptionsEnabled[] = 'MARK_FERV'; //To activate Religious Fervor attributes.   

        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 8, 8));
        $this->addPrimarySystem(3, new Engine(5, 12, 0, 8, 2));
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
        $this->addAftSystem(14, new JumpEngine(4, 16, 4, 24));
		
		$this->addLeftSystem(15, new ScatterGun(3, 0, 0, 240, 60));
        $this->addLeftSystem(16, new Thruster(4, 15, 0, 4, 3));
        $this->addLeftSystem(17, new HeavyPlasma(4, 8, 5, 240, 360));
        $this->addLeftSystem(18, new ScatterGun(2, 8, 3, 180, 60));
		
        $this->addRightSystem(19, new ScatterGun(3, 0, 0, 300, 120));
        $this->addRightSystem(20, new Thruster(4, 15, 0, 4, 4));
        $this->addRightSystem(21, new HeavyPlasma(4, 8, 5, 0, 120));
        $this->addRightSystem(22, new ScatterGun(2, 8, 3, 300, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 36));
        $this->addAftSystem(24, new Structure( 4, 36));
        $this->addLeftSystem(25, new Structure( 4, 49));
        $this->addRightSystem(26, new Structure( 4, 49));
        $this->addPrimarySystem(28, new Structure( 4, 36));
    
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
                    11 => "Jump Engine",                    
                    18 => "Structure",
                    20 => "Primary",
            ),			
            3=> array(
                    4 => "Thruster",
                    6 => "Heavy Plasma Cannon",
                    10 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
                    6 => "Heavy Plasma Cannon",
                    10 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
