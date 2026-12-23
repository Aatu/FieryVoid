<?php declare(strict_types=1);
class JYDThentus extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 425;
		$this->faction = "Raiders";
        $this->phpclass = "JYDThentus";
        $this->imagePath = "img/ships/RaiderJYDThentus.png";
        $this->shipClass = "JYD Thentus Frigate";
        $this->agile = true;
        $this->canvasSize = 100;        
	    
		$this->occurence = "unique";

		$this->notes = 'Used only by the Junkyard Dogs';
		$this->notes .= '<br>Only one exists';

	    $this->isd = 2260;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        
        $this->iniativebonus = 65;
        
        $this->addPrimarySystem(0, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 10, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 3, 7));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2));
        $this->addPrimarySystem(5, new Thruster(4, 13, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 13, 0, 5, 4));        
        $this->addPrimarySystem(7, new StdParticleBeam(4, 4, 1, 180, 0));
        $this->addPrimarySystem(8, new StdParticleBeam(4, 4, 1, 0, 180));
		
        $this->addFrontSystem(9, new MediumLaser(3, 6, 5, 270, 90));
        $this->addFrontSystem(10, new MediumLaser(3, 6, 5, 270, 90));
        $this->addFrontSystem(11, new TwinArray(3, 6, 2, 240, 60));
        $this->addFrontSystem(12, new TwinArray(3, 6, 2, 300, 120));        
        $this->addFrontSystem(13, new Thruster(4, 13, 0, 6, 1));
		          
        $this->addAftSystem(14, new TwinArray(3, 6, 2, 120, 300));
        $this->addAftSystem(15, new TwinArray(3, 6, 2, 60, 240));		
        $this->addAftSystem(16, new Thruster(4, 20, 0, 12, 2));        
		
		//structures
        $this->addPrimarySystem(18, new Structure(4, 60));
		
		
		
		$this->hitChart = array(
			0=> array(
				7 => "Thruster",
				9 => "Standard Particle Beam",
				12 => "Scanner",
				15 => "Engine",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				8 => "Medium Laser",
				11 => "Twin Array",
				17 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				9 => "Twin Array",
				17 => "Structure",
				20 => "Primary",
			),
		);
    }
}



?>
