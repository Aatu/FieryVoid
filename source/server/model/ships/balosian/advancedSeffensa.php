<?php declare(strict_types=1);
class AdvancedSeffensa extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
        $this->pointCost = 775;
        $this->faction = "Balosian Underdwellers";
        $this->phpclass = "AdvancedSeffensa";
        $this->imagePath = "img/ships/seffensa.png";
        $this->shipClass = "Seffensa Advanced Cruiser";
        $this->variantOf = "Seffensa Attack Cruiser";
        $this->shipSizeClass = 3;
		$this->unofficial = true;
		$this->isd = 2269;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 10;
         
        $this->addPrimarySystem(0, new Reactor(7, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 12, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(6, 2, 1));

        $this->addFrontSystem(5, new AdvParticleBeam(4, 4, 1, 180, 60));
        $this->addFrontSystem(6, new AdvParticleBeam(4, 4, 1, 180, 60));
        $this->addFrontSystem(7, new AdvParticleBeam(4, 4, 1, 300, 180));
        $this->addFrontSystem(8, new AdvParticleBeam(4, 4, 1, 300, 180));
        $this->addFrontSystem(9, new AdvancedAssaultLaser(5, 6, 4, 300, 60));
        $this->addFrontSystem(10, new Thruster(5, 10, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(5, 10, 0, 3, 1));

        $this->addAftSystem(12, new Thruster(5, 14, 0, 6, 2));
        $this->addAftSystem(13, new Thruster(5, 14, 0, 6, 2));

        $this->addLeftSystem(14, new Thruster(5, 15, 0, 5, 3));
        $this->addLeftSystem(15, new AdvancedAssaultLaser(5, 6, 4, 240, 0));
        $this->addLeftSystem(16, new ImprovedIonCannon(5, 6, 4, 240, 0));

		$this->addRightSystem(17, new Thruster(5, 15, 0, 5, 4));
        $this->addRightSystem(18, new AdvancedAssaultLaser(5, 6, 4, 0, 120));
        $this->addRightSystem(19, new ImprovedIonCannon(5, 6, 4, 0, 120));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 6, 56));
        $this->addAftSystem(21, new Structure( 5, 68));
        $this->addLeftSystem(22, new Structure( 5, 66));
        $this->addRightSystem(23, new Structure( 5, 66));
        $this->addPrimarySystem(25, new Structure( 6, 54));
		
		$this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
                    5 => "Advanced Assault Laser",
					9 => "Advanced Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    7 => "Thruster",
					10 => "1:Advanced Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
                    5 => "Advanced Assault Laser",
					9 => "Improved Ion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    3 => "Thruster",
					6 => "Advanced Assault Laser",
					9 => "Improved Ion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
