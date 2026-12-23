<?php declare(strict_types=1);
class AlacanTacomiPatrolCutter extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	    $this->pointCost = 300;
	    $this->faction = "Alacan Republic";
        $this->phpclass = "AlacanTacomiPatrolCutter";
        $this->imagePath = "img/ships/AlacanTacomi.png";
		$this->canvasSize = 100; //img has 125px per side
        $this->shipClass = "Tacomi Patrol Cutter";

	    $this->isd = 2208;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(5, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(5, 9, 0, 6, 2));
		$this->addPrimarySystem(4, new Hangar(5, 1, 1));
        $this->addPrimarySystem(5, new Thruster(4, 8, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(4, 8, 0, 3, 4));
   
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(8, new LaserCutter(3, 6, 4, 300, 60));
        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 300, 120));
        $this->addFrontSystem(12, new LightParticleBeamShip(2, 2, 1, 0, 180));

        $this->addAftSystem(13, new LightParticleBeamShip(2, 2, 1, 120, 300));
        $this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 60, 240));
        $this->addAftSystem(15, new Thruster(4, 10, 0, 6, 2));


        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(17, new Structure(5, 50));
		
		$this->hitChart = array(
			0=> array(
					8 => "Thruster",
					10 => "Hangar",
					13 => "Scanner",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Laser Cutter",
					9 => "Light Particle Beam",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					4 => "Thruster",
					6 => "Light Particle Beam",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
