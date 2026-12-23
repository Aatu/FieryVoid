<?php declare(strict_types=1);
class mentabanAraskaStrikeCarrier extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600;
	$this->faction = "Small Races";
        $this->phpclass = "mentabanAraskaStrikeCarrier";
        $this->imagePath = "img/ships/mentabanAraska.png";
        $this->shipClass = "Mentaban Araska Strike Carrier";
        $this->shipSizeClass = 3;
        $this->limited = 33;	    
		$this->isd = 2250;
		$this->unofficial = true;
		
        $this->fighters = array("fighters" => 18);

        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
		
		$this->notes = "Only 2 exist.";


        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new JumpEngine(4, 20, 4, 24));
		$this->addPrimarySystem(5, new Hangar(4, 16, 6));
		$this->addPrimarySystem(6, new StdParticleBeam(2, 4, 1, 0, 360)); 


		$this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 300, 60));
		$this->addFrontSystem(10, new Hangar(4, 6, 6));
		$this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 300, 60));
		$this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 240, 60));
		$this->addFrontSystem(13, new StdParticleBeam(2, 4, 1, 300, 120));

		$this->addAftSystem(14, new Thruster(4, 12, 0, 4, 2));
		$this->addAftSystem(15, new Thruster(4, 12, 0, 4, 2));
		$this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 120, 240));
		$this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 120, 300));
		$this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 60, 240));
		$this->addAftSystem(19, new StdParticleBeam(2, 4, 1, 120, 240));

		$this->addLeftSystem(20, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(21, new Railgun(5, 9, 6, 300, 360));
		$this->addLeftSystem(22, new StdParticleBeam(2, 4, 1, 180, 360));

		$this->addRightSystem(23, new Thruster(3, 15, 0, 5, 4));
		$this->addRightSystem(24, new Railgun(5, 9, 6, 0, 60));
		$this->addRightSystem(25, new StdParticleBeam(2, 4, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 4, 42));
        $this->addAftSystem(27, new Structure( 4, 42));
        $this->addLeftSystem(28, new Structure( 4, 55));
        $this->addRightSystem(29, new Structure( 4, 55));
        $this->addPrimarySystem(31, new Structure( 5, 40));
		
	
		$this->hitChart = array(
                0=> array(
                        10 => "Structure",
                        11 => "Jump Engine",
                        12 => "Standard Particle Beam",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Standard Particle Beam",
                        8 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        6 => "Railgun",
                        8 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        6 => "Railgun",
                        8 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
