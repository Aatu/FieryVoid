<?php declare(strict_types=1);
class CustomMiningVessel extends MediumShip{
    /*LCV, approximated as MCV*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 80;
		$this->faction = "Civilians";
        $this->phpclass = "CustomMiningVessel";
        $this->imagePath = "img/ships/Raidersloop.png";
        $this->shipClass = "Mining Vessel";
        $this->canvasSize = 100;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
        
        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.25;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 4;
    	$this->iniativebonus = 5 *5; //much reduced from regular LCV due to civilian crew and control systems
      
		$this->unofficial = true;
		$this->isd = 2000;
         
       
      $this->addFrontSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
      $this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
      $this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
      $this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance

      $this->addPrimarySystem(4, new Reactor(3, 6, 0, 0));
      $this->addPrimarySystem(5, new CnC(99, 99, 0, 0)); //C&C should be unhittable anyway
      $this->addPrimarySystem(6, new Scanner(3, 6, 1, 1));
      $this->addPrimarySystem(7, new Engine(2, 11, 0, 4, 4));
	$this->addPrimarySystem(8, new CargoBay(0, 5));
	$this->addPrimarySystem(9, new CargoBay(0, 5));
      $this->addPrimarySystem(10, new CustomMiningCutter(1, 0, 0, 240, 120));
      $this->addPrimarySystem(11, new CustomIndustrialGrappler(2, 0, 0, 330, 30));
      $this->addPrimarySystem(12, new CustomIndustrialGrappler(2, 0, 0, 330, 30));
	    
      $this->addPrimarySystem(14, new Structure( 2, 25));
        
        $this->hitChart = array(
        		0=> array( //should never happen
        				10 => "Structure",
        				11 => "Mining Cutter",
        				13 => "Industrial Grappler",
        				16 => "Cargo Bay",
        				18 => "Engine",
        				19 => "Reactor",
        				20 => "Scanner",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				10 => "Structure",
        				11 => "0:Mining Cutter",
        				13 => "0:Industrial Grappler",
        				16 => "0:Cargo Bay",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //same as Fwd
        				10 => "Structure",
        				11 => "0:Mining Cutter",
        				13 => "0:Industrial Grappler",
        				16 => "0:Cargo Bay",
        				18 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		
        ); //end of hit chart
    }
}
?>
