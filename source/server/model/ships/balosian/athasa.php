<?php declare(strict_types=1);
class Athasa extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 600;
        $this->faction = "Balosian Underdwellers";
        $this->phpclass = "Athasa";
        $this->imagePath = "img/ships/esthasa.png";
        $this->shipClass = "Athasa Scout";
        $this->variantOf = "Esthasa Destroyer";
        $this->occurence = "rare";
        $this->fighters = array("medium"=>6);//this is intentional - it's Centauri-built ship, and at the time of acquiring it Balosians did not use heavy fighters, so they didn't rearrange
		$this->isd = 2218;
                
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
         
        $this->addPrimarySystem(0, new Reactor(6, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 18, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(5, 7));
        $this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
        
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(9, new StdParticleBeam(3, 4, 1, 180, 60));
        $this->addFrontSystem(10, new StdParticleBeam(3, 4, 1, 270, 90));
        $this->addFrontSystem(11, new StdParticleBeam(3, 4, 1, 300, 180));
        $this->addFrontSystem(12, new IonCannon(4, 6, 4, 240, 0));
        $this->addFrontSystem(13, new IonCannon(4, 6, 4, 0, 120));
        
        $this->addAftSystem(14, new JumpEngine(4, 16, 4, 36));
        $this->addAftSystem(15, new Thruster(4, 14, 0, 5, 2));
        $this->addAftSystem(16, new Thruster(4, 14, 0, 5, 2));
        $this->addAftSystem(17, new StdParticleBeam(3, 4, 1, 120, 0));
        $this->addAftSystem(18, new StdParticleBeam(3, 4, 1, 0, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 4, 60));
        $this->addAftSystem(20, new Structure( 4, 60));
        $this->addPrimarySystem(22, new Structure( 6, 46 ));
		
		$this->hitChart = array(
            0=> array(
                    6 => "Structure",
					9 => "Thruster",
					12 => "ELINT Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    6 => "Ion Cannon",
                    9 => "Standard Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    4 => "Thruster",
					6 => "Jump Engine",
					8 => "Standard Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
