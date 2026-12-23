<?php declare(strict_types=1);
class SloopRails extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 380;
		$this->faction = "Raiders";
        $this->phpclass = "SloopRails";
        $this->imagePath = "img/ships/Raidersloop.png";
        $this->shipClass = "Sloop";
        $this->canvasSize = 100;

		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";

		$this->isd = 2243;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 2;
    	$this->iniativebonus = 60;
    	$this->fighters = array("light"=>6);
         
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 4, 5));
        $this->addPrimarySystem(3, new CargoBay(3, 18));
        $this->addPrimarySystem(4, new Hangar(3, 2));
    	$this->addPrimarySystem(5, new Thruster(3, 10, 0, 3, 3));
    	$this->addPrimarySystem(6, new Thruster(3, 10, 0, 3, 4));
		$this->addPrimarySystem(7, new FighterRail(4, 3, 3, 0, 'light'));
		$this->addPrimarySystem(8, new FighterRail(4, 3, 3, 0, 'light'));
        

        $this->addFrontSystem(9, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(10, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(11, new MediumPulse(3, 6, 3, 300, 60));
        $this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addFrontSystem(13, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addFrontSystem(14, new MediumPulse(3, 6, 3, 300, 60));		

        $this->addAftSystem(15, new Engine(3, 11, 0, 6, 2));
        $this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addAftSystem(18, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(3, 8, 0, 3, 2));
	
        $this->addPrimarySystem(21, new Structure( 4, 46));
        
        $this->hitChart = array(
        		0=> array(
        				10 => "Thruster",
        				13 => "Cargo Bay",
        				16 => "Scanner",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				6 => "Thruster",
        				8 => "Medium Pulse Cannon",
        				10 => "Standard Particle Beam",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Standard Particle Beam",
        				9 => "Engine",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }

}



?>
