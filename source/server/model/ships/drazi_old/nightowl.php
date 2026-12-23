<?php declare(strict_types=1);

class Nightowl extends BaseShipNoAft{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 525;
        $this->faction = "Drazi Freehold (WotCR)";
        $this->phpclass = "Nightowl";
        $this->imagePath = "img/ships/nightowl.png";
        $this->shipClass = "Nightowl Hyperspace Probe";
        $this->fighters = array("normal" => 6);
        $this->isd = 1994;
        $this->limited = 10;
        $this->canvasSize = 180;

        $this->forwardDefense = 18;
        $this->sideDefense = 18;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 4));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 20, 6, 8));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 8, 3));
        $this->addAftSystem(4, new JumpEngine(5, 15, 4, 38));
        $this->addAftSystem(5, new Hangar(3, 8, 6, 3));
        $this->addAftSystem(6, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(7, new Thruster(4, 12, 0, 4, 2));

        $this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 240, 120));
        $this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 240, 120));
        $this->addFrontSystem(10, new Thruster(3, 9, 0, 4, 1));
        $this->addFrontSystem(11, new Thruster(3, 9, 0, 4, 1));

        $this->addLeftSystem(12, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addLeftSystem(13, new RepeaterGun(3, 6, 4, 240, 60));
        $this->addLeftSystem(14, new CargoBay(3, 20));
        $this->addLeftSystem(15, new Thruster(4, 16, 0, 4, 3));

        $this->addRightSystem(16, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addRightSystem(17, new RepeaterGun(3, 6, 4, 300, 120));
        $this->addRightSystem(18, new CargoBay(3, 20));
        $this->addRightSystem(19, new Thruster(4, 16, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 4, 55));
        $this->addLeftSystem(21, new Structure( 4, 52));
        $this->addRightSystem(22, new Structure( 4, 52));
        $this->addPrimarySystem(24, new Structure( 5, 55));
        
        

        //d20 hit chart
        $this->hitChart = array(		
            0=> array(
                8 => "Structure",
                10 => "2:Thruster",
                11 => "2:Jump Engine",
                13 => "Elint Scanner",
                15 => "Engine",
                17 => "2:Hangar",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
                6 => "Thruster",
                8 => "Standard Particle Beam",
                18 => "Structure",
                20 => "Primary",
            ),
            3=> array(
                5 => "Thruster",
                7 => "Standard Particle Beam",
                8 => "Repeater Gun",
                10 => "Cargo Bay",
                18 => "Structure",
                20 => "Primary",
            ),
            4=> array(
                5 => "Thruster",
                7 => "Standard Particle Beam",
                8 => "Repeater Gun",
                10 => "Cargo Bay",
                18 => "Structure",
                20 => "Primary",
            ),
        );
        
    }
}
?>
