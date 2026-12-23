<?php declare(strict_types=1);
class SshelathKoslukaRefit extends LCV{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 135;
        $this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathKoslukaRefit";
        $this->imagePath = "img/ships/EscalationWars/SshelathKosluka.png";
			$this->canvasSize = 55; //img has 200px per side
        $this->shipClass = "Kosluka Corvette (1928 refit)";
			$this->variantOf = "Kosluka Corvette";
			$this->occurence = "common";		
		$this->unofficial = true;
			$this->isd = 1928;

	    $this->notes = 'A-hel-is Faction';
	    $this->notes .= '<br>Light missiles only';
	    $this->notes .= '<br>Antiquated Sensors (cannot be boosted)';

        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
		$this->agile = true;
		
        $this->turncost = 0.25;
        $this->turndelaycost = 0.25;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14*5;
 
		$this->addAftSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
  
		$this->addPrimarySystem(4, new Reactor(3, 8, 0, 0));
		$this->addPrimarySystem(5, new CnC(99, 1, 0, 0)); //C&C should be unhittable anyway
        $this->addPrimarySystem(6, new AntiquatedScanner(3, 8, 3, 3));
//    	$sensors = new Scanner(3, 10, 2, 4);
//			$sensors->markLCV();
//			$this->addPrimarySystem($sensors);
		$this->addPrimarySystem(7, new Engine(3, 7, 0, 4, 2));

		$this->addFrontSystem(8, new EWDefenseLaser(1, 2, 1, 0, 360));
		$this->addFrontSystem(9, new CustomLightSoMissileRack(2, 6, 0, 270, 90));
		$this->addFrontSystem(10, new EWDefenseLaser(1, 2, 1, 0, 360));
	    
        $this->addPrimarySystem(12, new Structure(2, 30));
	    
        $this->hitChart = array(
        		0=> array( 
        				10 => "Structure",
        				12 => "1:Light SO-Missile Rack",
        				15 => "1:Defense Laser",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		1=> array( //redirect to PRIMARY
        				10 => "Structure",
        				12 => "1:Light SO-Missile Rack",
        				15 => "1:Defense Laser",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //redirect to PRIMARY
        				10 => "Structure",
        				12 => "1:Light SO-Missile Rack",
        				15 => "1:Defense Laser",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),        		
        ); //end of hit chart
    }
}
?>
