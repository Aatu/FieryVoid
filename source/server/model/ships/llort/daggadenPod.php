<?php declare(strict_types=1);
class DaggadenPod extends LCV{
	/*Llort Daggaden LCV*/
	/*approximated as MCV, no EW restrictions*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 275;
        $this->faction = "Llort";
	$this->phpclass = "DaggadenPod";
	$this->shipClass = "Daggaden Penetrator Pod";
	$this->imagePath = "img/ships/LlortDaggadenPod.png";
	$this->canvasSize = 100;

        $this->occurence = "common";
        $this->variantOf = 'Daggaden Penetrator';

	$this->forwardDefense = 9;
	$this->sideDefense = 12;
	$this->isd = 2216;
	$this->turncost = 0.25;
	$this->turndelaycost = 0.25;
	$this->accelcost = 2;
	$this->rollcost = 1;
	$this->pivotcost = 1;
	$this->iniativebonus = 14 *5;
	
	$this->addAftSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
	
	$this->addPrimarySystem(4, new Reactor(3, 10, 0, 0));
	$this->addPrimarySystem(5, new CnC(99, 99, 0, 0)); //C&C should be unhittable anyway
	$this->addPrimarySystem(6, new Scanner(3, 10, 3, 3));
	$this->addPrimarySystem(7, new Engine(4, 9, 0, 4, 1));
	$this->addPrimarySystem(8, new CargoBay(2, 20));
	
	$this->addFrontSystem(9, new TwinArray(2, 6, 2, 180, 270));
	$this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 90));
	$this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 0, 180));
	
	$this->addPrimarySystem(13, new Structure( 4, 36));
	
        $this->hitChart = array(
        		0=> array( //should never happen
        				9 => "Structure",
        				11 => "0:Cargo Bay",
        				13 => "1:Medium Plasma Cannon",
        				15 => "1:Twin Array",
        				16 => "1:Light Particle Beam",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				9 => "Structure",
        				11 => "0:Cargo Bay",
        				13 => "1:Medium Plasma Cannon",
        				15 => "1:Twin Array",
        				16 => "1:Light Particle Beam",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //same as Fwd
        				9 => "Structure",
        				11 => "0:Cargo Bay",
        				13 => "1:Medium Plasma Cannon",
        				15 => "1:Twin Array",
        				16 => "1:Light Particle Beam",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		
        ); //end of hit chart
    }
}
?>
