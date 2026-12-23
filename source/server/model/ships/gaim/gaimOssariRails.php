<?php declare(strict_types=1);
class gaimOssariRails extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 590;
	$this->faction = "Gaim Intelligence";
        $this->phpclass = "gaimOssariRails";
        $this->imagePath = "img/ships/GaimOssari.png";
        $this->shipClass = "Ossari Cruiser";
        $this->shipSizeClass = 3;
		$this->fighters = array("normal"=>6);
			$this->limited = 33;
		
	    
		$this->isd = 2253;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
		
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new JumpEngine(5, 20, 4, 24));
		$this->addPrimarySystem(5, new Hangar(4, 4, 2));
		$this->addPrimarySystem(6, new StdParticleBeam(3, 4, 1, 0, 360));

		$this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 300, 60));
		$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 300, 60));
		$this->addFrontSystem(11, new PacketTorpedo(4, 6, 5, 300, 60));
		$this->addFrontSystem(12, new Bulkhead(0, 4));
		$this->addFrontSystem(13, new Bulkhead(0, 4));		
		$this->addFrontSystem(14, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addFrontSystem(15, new FighterRail(4, 3, 3, 0, 'normal'));


		$this->addAftSystem(16, new Thruster(4, 12, 0, 4, 2));
		$this->addAftSystem(17, new Thruster(4, 12, 0, 4, 2));
		$this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 120, 240));
		$this->addAftSystem(19, new TwinArray(2, 6, 2, 120, 240));
		$this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 120, 240));
		$this->addAftSystem(21, new Bulkhead(0, 4));
		$this->addAftSystem(22, new Bulkhead(0, 4));

		$this->addLeftSystem(23, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(24, new AssaultLaser(4, 6, 4, 300, 360));
		$this->addLeftSystem(25, new StdParticleBeam(2, 4, 1, 180, 360));
		$this->addLeftSystem(26, new Bulkhead(0, 4));

		$this->addRightSystem(27, new Thruster(3, 15, 0, 5, 4));
		$this->addRightSystem(28, new AssaultLaser(4, 6, 4, 0, 60));
		$this->addRightSystem(29, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(30, new Bulkhead(0, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure( 4, 54));
        $this->addAftSystem(32, new Structure( 4, 42));
        $this->addLeftSystem(33, new Structure( 4, 55));
        $this->addRightSystem(34, new Structure( 4, 55));
        $this->addPrimarySystem(36, new Structure( 5, 48));
		
	
		$this->hitChart = array(
                0=> array(
                        10 => "Structure",
                        11 => "Jump Engine",
                        12 => "Standard Particle Beam",
                        14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Standard Particle Beam",
                        9 => "Packet Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Standard Particle Beam",
                        11 => "Twin Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        6 => "Assault Laser",
                        8 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        6 => "Assault Laser",
                        8 => "Standard Particle Beam",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
