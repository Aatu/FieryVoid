<?php declare(strict_types=1);
class SorithianSylusCutter extends LCV{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 100;
        $this->faction = "Small Races";
        $this->phpclass = "SorithianSylusCutter";
        $this->imagePath = "img/ships/SorinthianSylusCutter.png";
        $this->shipClass = "Sorithian Sylus Cutter";
        $this->occurence = "common";
        $this->isd = 2207;
	$this->canvasSize = 100;
	$this->agile = true;
	
 		$this->unofficial = 'S'; //design released after AoG demise
        
        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        
        $this->turncost = 0.25;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 70;
 
	$this->addFrontSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
  
	$this->addPrimarySystem(4, new Reactor(2, 6, 0, 0));
	$this->addPrimarySystem(5, new CnC(99, 99, 0, 0)); //C&C should be unhittable anyway
	    	$sensors = new Scanner(2, 6, 3, 2);
		    $sensors->markLCV();
		    $this->addPrimarySystem(6, $sensors);
	$this->addPrimarySystem(7, new Engine(2, 6, 0, 4, 1));

	$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 300, 360));
	$this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 330, 30));
	$this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 330, 30));
	$this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 0, 60));  
	    
        $this->addPrimarySystem(13, new Structure(3, 24));
	    
        $this->hitChart = array(
        		0=> array( //should never happen
        				11 => "Structure",
        				14 => "1:Light Particle Beam",
        				16 => "0:Engine",
        				18 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				11 => "Structure",
        				14 => "1:Light Particle Beam",
        				16 => "0:Engine",
        				18 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //same as Fwd
        				11 => "Structure",
        				14 => "1:Light Particle Beam",
        				16 => "0:Engine",
        				18 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		
        ); //end of hit chart
    }
}
?>
