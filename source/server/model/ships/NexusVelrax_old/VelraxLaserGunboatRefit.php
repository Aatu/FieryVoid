<?php declare(strict_types=1);
class VelraxLaserGunboatRefit extends LCV{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 175;
        $this->faction = "Nexus Velrax Republic (early)";
        $this->phpclass = "VelraxLaserGunboatRefit";
        $this->imagePath = "img/ships/Nexus/velraxGunboat.png";
			$this->canvasSize = 70; //img has 200px per side
        $this->shipClass = "Liviss Gunboat (2061)";
			$this->variantOf = "Nashran Gunboat";
			$this->occurence = "common";
		$this->unofficial = true;
			$this->isd = 2059;

        $this->hangarRequired = ''; //Nexus LCVs are more independent than their B5 counterparts
	    $this->notes = 'Atmospheric Capable.';
	    $this->notes .= '<br>May deploy independently.';
        
        $this->forwardDefense = 8;
        $this->sideDefense = 13;
        
		$this->agile = true;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14*5;
		$this->unitSize = 1/12;
 
		$this->addFrontSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
  
		$this->addPrimarySystem(4, new Reactor(2, 9, 0, 0));
		$this->addPrimarySystem(5, new CnC(99, 1, 0, 0)); //C&C should be unhittable anyway
    	$sensors = new Scanner(2, 7, 2, 4);
			$sensors->markLCV();
			$this->addPrimarySystem(6, $sensors);
//        $this->addPrimarySystem(new AntiquatedScanner(2, 7, 2, 4));
		$this->addPrimarySystem(7, new Engine(3, 15, 0, 6, 2));

		$this->addFrontSystem(8, new NexusTwinIonGun(2, 4, 4, 240, 60));
		$this->addFrontSystem(9, new NexusLaserSpear(2, 5, 3, 300, 60));
		$this->addFrontSystem(10, new NexusTwinIonGun(2, 4, 4, 300, 120));
	    
        $this->addPrimarySystem(12, new Structure(3, 32));
	    
        $this->hitChart = array(
        		0=> array( 
        				10 => "Structure",
        				13 => "1:Laser Spear",
        				15 => "1:Twin Ion Gun",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		1=> array( //redirect to PRIMARY
        				10 => "Structure",
        				13 => "1:Laser Spear",
        				15 => "1:Twin Ion Gun",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //redirect to PRIMARY
        				10 => "Structure",
        				13 => "1:Laser Spear",
        				15 => "1:Twin Ion Gun",
						17 => "0:Engine",
        				19 => "0:Reactor",
        				20 => "0:Scanner",
        		),        		
        ); //end of hit chart
    }
}
?>
