<?php declare(strict_types=1);
class DrakhHeavyRaider extends LCV{
	/*Drakh Heavy Raider LCV*/
	/*no EW restrictions*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 340;
        $this->faction = "Drakh";
	$this->factionAge = 2; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
	$this->phpclass = "DrakhHeavyRaider";
	$this->shipClass = "Heavy Raider";
	$this->imagePath = "img/ships/DrakhHeavyRaider.png";
	    $this->canvasSize = 100;

	$this->unofficial = true;
        $this->gravitic = true;
	$this->advancedArmor = true;   
	$this->agile = true;
	$this->forwardDefense = 10;
	$this->sideDefense = 11;
	$this->isd = 2215;
	$this->turncost = 0.33;
	$this->turndelaycost = 0.25;
	$this->accelcost = 2;
	$this->rollcost = 1;
	$this->pivotcost = 2;
	$this->iniativebonus = 14 *5;
		
		$this->hangarRequired = "Raiders"; //Heavy Raiders can use regular Raider catapults
		$this->unitSize = 0.5; //they require twice as much space, though!
	    
	$this->addAftSystem(0, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance   
	$this->addAftSystem(1, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(2, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addAftSystem(3, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
	    
	$this->addPrimarySystem(4, new Reactor(4, 10, 0, 7));
	$this->addPrimarySystem(5, new CnC(99, 99, 0, 0)); //C&C should be unhittable anyway
		$sensors = new Scanner(4, 12, 4, 6);
		$sensors->markImproved();
		$this->addPrimarySystem(6, $sensors);
	//$this->addPrimarySystem(new Scanner(4, 12, 4, 6));
	$this->addPrimarySystem(7, new Engine(4, 12, 0, 7, 2));
	
	$this->addFrontSystem(8, new customPhaseDisruptor(3, 0, 0, 270, 90));
	
	$this->addPrimarySystem(9, new AbsorbtionShield(2,6,4,1,0,360));
	$this->addPrimarySystem(11, new Structure( 4, 30));
	    
        $this->hitChart = array(
        		0=> array( //should never happen (but it will!)
        				10 => "Structure",
        				12 => "1:Phase Disruptor",
        				14 => "Absorption Shield",
        				16 => "Engine",
        				18 => "Reactor",
        				20 => "Scanner",
        		),
        		1=> array( //PRIMARY hit table, effectively
        				10 => "Structure",
        				12 => "1:Phase Disruptor",
        				14 => "0:Absorption Shield",
        				16 => "0:Engine",
        				18 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		2=> array( //PRIMARY hit table, effectively
        				10 => "Structure",
        				12 => "1:Phase Disruptor",
        				14 => "0:Absorption Shield",
        				16 => "0:Engine",
        				18 => "0:Reactor",
        				20 => "0:Scanner",
        		),
        		
        ); //end of hit chart
    }
	
	
        public function getInitiativebonus(?TacGamedata $gamedata): int|float{
	    $iniBonus = parent::getInitiativebonus($gamedata);
            //may be boosted by  Raider Controller...
	    $iniBonus += DrakhRaiderController::getIniBonus($this, $gamedata);
            return $iniBonus;
        }
	
}
?>
