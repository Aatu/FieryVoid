<?php declare(strict_types=1);
class DalithornAuxTender extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 200;
        $this->faction = "Nexus Support Units";
        $this->phpclass = "DalithornAuxTender";
        $this->imagePath = "img/ships/Nexus/dalithorn_tug.png";
        $this->shipClass = "Cavernoth Auxiliary Tender";
			$this->variantOf = "Dalithorn Drenthim Tug";
			$this->occurence = 'Q'; //Unique
		$this->unofficial = true;
        $this->canvasSize = 100;
	    $this->isd = 2110;

 		$this->fighters = array("superheavy"=>1);

		$this->notes = 'Ramming damage is higher due to the attached barge.';
       
        $this->forwardDefense = 10;
        $this->sideDefense = 12;
        
        $this->turncost = 2;
        $this->turndelaycost = 2;
        $this->accelcost = 6;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = -4*5;

		//Need this to boost the ramming factor to account for the barge
	    $hitBonus = 0; //there is no bonus to hit
	    $rammingAttack = new RammingAttack(0, 0, 360, 65, $hitBonus, true, 0); //actual damage - NOT calculated, but designed (130)
		$this->addPrimarySystem($rammingAttack);

        $this->addPrimarySystem(new Reactor(2, 6, 0, 0));
        $this->addPrimarySystem(new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(new Scanner(2, 6, 2, 4));
        $this->addPrimarySystem(new Engine(2, 16, 0, 8, 4));
        $this->addPrimarySystem(new Hangar(1, 1, 1));
		$this->addPrimarySystem(new NexusAutocannon(1, 4, 1, 0, 360));
		$this->addPrimarySystem(new Catapult(1, 6));
        $this->addPrimarySystem(new Thruster(1, 15, 0, 6, 3));
        $this->addPrimarySystem(new Thruster(1, 15, 0, 6, 4));        
        
        $this->addFrontSystem(new Thruster(2, 13, 0, 4, 1));
        $this->addFrontSystem(new Thruster(2, 13, 0, 4, 1));
		$this->addFrontSystem(new CargoBay(1, 25));
		$this->addFrontSystem(new Quarters(1, 16));
		$this->addFrontSystem(new DockingCollar(1, 10));
		$this->addFrontSystem(new DockingCollar(1, 10));
	    
        $this->addAftSystem(new Thruster(1, 10, 0, 2, 2));    
        $this->addAftSystem(new Thruster(2, 13, 0, 4, 2));    
        $this->addAftSystem(new Thruster(1, 10, 0, 2, 2));    
		$this->addAftSystem(new CargoBay(1, 25));
		$this->addAftSystem(new Quarters(1, 16));
		$this->addAftSystem(new DockingCollar(1, 10));
		$this->addAftSystem(new DockingCollar(1, 10));
       
        $this->addPrimarySystem(new Structure(2, 37));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Thruster",
			10 => "Autocannon",
			11 => "Catapult",
			13 => "Scanner",
			16 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			3 => "Thruster",
			5 => "Cargo Bay",
			7 => "Quarters",
			11 => "LCV Rail",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			3 => "Thruster",
			5 => "Cargo Bay",
			7 => "Quarters",
			11 => "LCV Rail",
			17 => "Structure",
			20 => "Primary",
		),

	);
        
        }
    }
?>
