<?php declare(strict_types=1);
class BALCVCarrier extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 320;
        $this->faction = "Belt Alliance";
        $this->phpclass = "BALCVCarrier";
        $this->imagePath = "img/ships/BALCVCarrier2.png";
        $this->shipClass = "BA LCV Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("medium"=>12, "LCVs"=>4); //part of cargo bays dropped for LCV rails, and also no ElInt Sensors (and a bit weaker Sensors, too)
	    
		$this->variantOf = 'BA Survey Ship';
		$this->occurence = "common";
        $this->isd = 2234;
        $this->limited = 33;
		
		
		$this->notes = "This ship is intended to allow Belters to field LCVs in pickup battle."; //by the fluff such a power projection ship is not needed for them!
	    $this->unofficial = 'S'; //Semi-official - added as reasonably close to official ship, while expanding Belters options in regards to fielding LCVs
        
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
        $this->addPrimarySystem(2, new Scanner(5, 13, 4, 5));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 8, 4));
        $this->addPrimarySystem(4, new JumpEngine(4, 16, 5, 38));

        $this->addFrontSystem(5, new Hangar(4, 16));
        $this->addFrontSystem(6, new Thruster(4, 20, 0, 6, 1));
        $this->addFrontSystem(7, new StdParticleBeam(2, 4, 1, 180, 60));
        $this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 300, 180));
        $this->addFrontSystem(9, new CargoBay(4, 15));
        $this->addFrontSystem(10, new CargoBay(4, 15));
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addFrontSystem(11, $LCVRail);
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addFrontSystem(12, $LCVRail);

        $this->addAftSystem(13, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(15, new StdParticleBeam(2, 4, 1, 120, 360));
        $this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 0, 240));

        $this->addLeftSystem(17, new Thruster(3, 13, 0, 5, 3));
        $this->addLeftSystem(18, new CargoBay(3, 10));
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addLeftSystem(19, $LCVRail);

        $this->addRightSystem(20, new Thruster(3, 13, 0, 5, 4));
        $this->addRightSystem(21, new CargoBay(3, 10));
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addRightSystem(22, $LCVRail);

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 32));
        $this->addAftSystem(24, new Structure( 4, 32));
        $this->addLeftSystem(25, new Structure( 4, 40));
        $this->addRightSystem(26, new Structure( 4, 40));
        $this->addPrimarySystem(28, new Structure( 4, 32));

        $this->hitChart = array(
                0=> array(
                        7 => "Structure",
                        9 => "Jump Engine",
                        12 => "Scanner",
                        15 => "Engine",
                        18 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Cargo Bay",
                        9 => "LCV Rail",
                        11 => "Hangar",
                        13 => "Standard Particle Beam",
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
                        7 => "Cargo Bay",
                        9 => "LCV Rail",
                        17 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
                        7 => "Cargo Bay",
                        9 => "LCV Rail",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>
