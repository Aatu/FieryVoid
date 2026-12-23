<?php declare(strict_types=1);
class RaiderGunboat extends LCV{
	/*Raider Gunboat LCV, from Raiders*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 200;
        $this->faction = "Raiders";
	$this->phpclass = "RaiderGunboat";
	$this->shipClass = "Gunboat";
	$this->imagePath = "img/ships/RaiderGunboat.png";
	$this->canvasSize = 100;
	$this->agile = true;
	$this->forwardDefense = 10;
	$this->sideDefense = 11;
	$this->isd = 2218;
	//$this->unofficial = true;

	$this->notes = "Generic raider unit.";
	$this->notes .= "<br> ";

	$this->turncost = 0.25;
	$this->turndelaycost = 0.25;
	$this->accelcost = 1;
	$this->rollcost = 1;
	$this->pivotcost = 1;
	$this->iniativebonus = 14 *5;
  
	$this->addFrontSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
  
	$this->addPrimarySystem(4, new Reactor(4, 9, 0, 0));
	$this->addPrimarySystem(5, new CnC(99, 99, 0, 0)); //C&C should be unhittable anyway
	    	$sensors = new Scanner(4, 12, 2, 3);
		$sensors->markLCV();
		$this->addPrimarySystem(6, $sensors);
	$this->addPrimarySystem(7, new Engine(4, 11, 0, 6, 1));

	$this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 180, 0));
	$this->addFrontSystem(9, new ParticleCannon(3, 8, 7, 300, 60));
	$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 0, 180));

	$this->addPrimarySystem(12, new Structure( 5, 30));
  
        $this->hitChart = array(
        		0=> array( //should never happen (...but actually sometimes does!)
        				11 => "Structure",
        				13 => "1:Particle Cannon",
        				16 => "1:Standard Particle Beam",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				11 => "Structure",
        				13 => "1:Particle Cannon",
        				16 => "1:Standard Particle Beam",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //same as Fwd
        				11 => "Structure",
        				13 => "1:Particle Cannon",
        				16 => "1:Standard Particle Beam",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		
        ); //end of hit chart
    }
}
?>
