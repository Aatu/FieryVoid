<?php declare(strict_types=1);
class Erlassan extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "Balosian Underdwellers";
        $this->phpclass = "Erlassan";
        $this->imagePath = "img/ships/kraasus.png";
        $this->shipClass = "Erlassan Scout";
        $this->variantOf = "Kraasus Destroyer";
        $this->occurence = "uncommon";
        $this->limited = 33;
		$this->isd = 2248;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

	$this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
	$this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
	$this->addPrimarySystem(2, new ElintScanner(4,15, 9, 8));
	$this->addPrimarySystem(3, new Engine(4, 14, 0, 10, 3));
	$this->addPrimarySystem(4, new Hangar(4, 2, 2));
	$this->addPrimarySystem(5, new Thruster(4, 15, 0, 4, 3));
	$this->addPrimarySystem(6, new Thruster(4, 15, 0, 4, 4));
	  
	$this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
	$this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));
	$this->addFrontSystem(9, new IonCannon(4, 6, 4, 300, 60));	
	$this->addFrontSystem(10, new IonCannon(4, 6, 4, 300, 60));	
	$this->addFrontSystem(11, new StdParticleBeam(3, 4, 1, 270, 90));

	$this->addAftSystem(12, new Thruster(4, 6, 0, 2, 2));
	$this->addAftSystem(13, new Thruster(4, 8, 0, 3, 2));
	$this->addAftSystem(14, new Thruster(4, 8, 0, 3, 2));
	$this->addAftSystem(15, new Thruster(4, 6, 0, 2, 2));
	$this->addAftSystem(16, new StdParticleBeam(3, 4, 1, 180, 0));
	$this->addAftSystem(17, new StdParticleBeam(3, 4, 1, 240, 0));	
	$this->addAftSystem(18, new StdParticleBeam(3, 4, 1, 90, 270));
	$this->addAftSystem(19, new StdParticleBeam(3, 4, 1, 0, 120));	
	$this->addAftSystem(20, new StdParticleBeam(3, 4, 1, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure(4, 48));
        $this->addAftSystem(22, new Structure(4, 50));
        $this->addPrimarySystem(24, new Structure(4, 48));

		$this->hitChart = array(
            0=> array(
                    7 => "Structure",
					11 => "Thruster",
					14 => "ELINT Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    9 => "Ion Cannon",
                    11 => "Standard Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    7 => "Thruster",
                    11 => "Standard Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>