<?php declare(strict_types=1);
class BAScoutCarrier extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 430;
        $this->faction = "Belt Alliance";
        $this->phpclass = "BAScoutCarrier";
        $this->imagePath = "img/ships/BASurveyShip2.png";
        $this->shipClass = "BA Scout Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("medium"=>12);
	    
		$this->variantOf = 'BA Survey Ship';
        $this->isd = 2234;
        $this->limited = 33;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
 	$this->iniativebonus = -20;

        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 16, 8, 6));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 8, 4));
        $this->addPrimarySystem(4, new JumpEngine(4, 16, 5, 38));

        $this->addFrontSystem(5, new Hangar(4, 14));
        $this->addFrontSystem(6, new Thruster(4, 20, 0, 6, 1));
        $this->addFrontSystem(7, new StdParticleBeam(2, 4, 1, 180, 60));
        $this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 300, 180));
        $this->addFrontSystem(9, new CargoBay(4, 40));
        $this->addFrontSystem(10, new CargoBay(4, 40));

        $this->addAftSystem(11, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(13, new StdParticleBeam(2, 4, 1, 120, 360));
        $this->addAftSystem(14, new StdParticleBeam(2, 4, 1, 0, 240));

        $this->addLeftSystem(15, new Thruster(3, 13, 0, 5, 3));
        $this->addLeftSystem(16, new CargoBay(3, 24));

        $this->addRightSystem(17, new Thruster(3, 13, 0, 5, 4));
        $this->addRightSystem(18, new CargoBay(3, 24));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 4, 32));
        $this->addAftSystem(20, new Structure( 4, 32));
        $this->addLeftSystem(21, new Structure( 4, 40));
        $this->addRightSystem(22, new Structure( 4, 40));
        $this->addPrimarySystem(24, new Structure( 4, 32));

        $this->hitChart = array(
                0=> array(
                        7 => "Structure",
                        9 => "Jump Engine",
                        12 => "ELINT Scanner",
                        15 => "Engine",
                        18 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        8 => "Cargo Bay",
                        10 => "Hangar",
                        12 => "Standard Particle Beam",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Standard Particle Beam",
                        17 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        5 => "Thruster",
                        8 => "Cargo Bay",
                        17 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
                        8 => "Cargo Bay",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>
