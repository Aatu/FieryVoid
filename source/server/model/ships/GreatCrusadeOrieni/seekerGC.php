<?php declare(strict_types=1);
class seekerGC extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 440;
	$this->faction = "Great Crusade Orieni Imperium";
        $this->phpclass = "seekerGC";
        $this->imagePath = "img/ships/GCseeker.png";
       	$this->canvasSize = 110;
        $this->shipClass = "Seeker Recon Corvette (2212)";
			$this->variantOf = "Vengeance Attack Frigate";
        	$this->occurence = "rare";
	    $this->isd = 2212;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
	    //design for exploration groups
	    
        $this->agile = true;        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;

		$this->unofficial = true;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
		$this->iniativebonus = 60;

        $this->addPrimarySystem(0, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(3, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(3, 18, 0, 12, 2));
		$this->addPrimarySystem(4, new Hangar(1, 1, 1));
		$this->addPrimarySystem(5, new Thruster(2, 10, 0, 5, 3));
		$this->addPrimarySystem(6, new Thruster(2, 10, 0, 5, 4));        

        $this->addFrontSystem(7, new Thruster(1, 6, 0, 2, 1));
        $this->addFrontSystem(8, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(9, new Thruster(1, 6, 0, 2, 1));
        $this->addFrontSystem(10, new GaussRifle(3, 8, 4, 300, 60));
        $this->addFrontSystem(11, new GaussRifle(3, 8, 4, 300, 60));

        $this->addAftSystem(12, new Thruster(1, 8, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(2, 8, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(1, 8, 0, 4, 2));
        $this->addAftSystem(15, new ImpRapidGatling(2, 4, 2, 120, 360));
        $this->addAftSystem(16, new ImpRapidGatling(2, 4, 2, 0, 240));    
       
        $this->addPrimarySystem(18, new Structure(4, 46));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array( //PRIMARY
			8 => "Thruster",
			11 => "Elint Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array( //Front
			6 => "Thruster",
			9 => "Gauss Rifle",
			17 => "Structure",
			20 => "Primary",
		),
		2=> array( //Aft
			7 => "Thruster",
			9 => "Improved Gatling Railgun",
			17 => "Structure",
			20 => "Primary",
		),
	);
			
		
        }
    }
?>
