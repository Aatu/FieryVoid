<?php declare(strict_types=1);
class Caravel extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 310;
		$this->faction = "Raiders";
        $this->phpclass = "Caravel";
        $this->imagePath = "img/ships/RaiderCaravel.png";
        $this->shipClass = "Caravel";
        $this->canvasSize = 100;

		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		
		$this->fighters = array("cargo shuttles"=>2); 	

		$this->isd = 2221;
        $this->unofficial = true;
		
        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
    	$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 4, 5));
        $this->addPrimarySystem(3, new CargoBay(3, 18));
        $this->addPrimarySystem(4, new Hangar(3, 2, 1));
    	$this->addPrimarySystem(5, new Thruster(3, 10, 0, 3, 3));
    	$this->addPrimarySystem(6, new Thruster(3, 10, 0, 3, 4));
		
        $this->addFrontSystem(7, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(8, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(9, new HeavyPlasma(3, 8, 5, 300, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 1, 1, 240, 60));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 1, 1, 300, 120));

        $this->addAftSystem(12, new Engine(3, 11, 0, 6, 2));
        $this->addAftSystem(13, new LightPlasma(2, 4, 2, 180, 360));
        $this->addAftSystem(14, new LightPlasma(2, 4, 2, 0, 180));
        $this->addAftSystem(15, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(3, 8, 0, 3, 2));
	
        $this->addPrimarySystem(18, new Structure( 4, 40));
        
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
        				8 => "Heavy Plasma Cannon",
        				10 => "Light Particle Beam",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Light Plasma Cannon",
        				9 => "Engine",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }

}



?>
