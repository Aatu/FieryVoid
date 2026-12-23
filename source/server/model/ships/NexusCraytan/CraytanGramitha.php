<?php declare(strict_types=1);
class CraytanGramitha extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 330;
        $this->faction = "Nexus Craytan Union";
        $this->phpclass = "CraytanGramitha";
        $this->imagePath = "img/ships/Nexus/craytan_corvette.png";
        $this->shipClass = "Gramitha Escort Frigate";
			$this->variantOf = "Sahvor Frigate";
			$this->occurence = "uncommon";
		$this->unofficial = true;
        $this->canvasSize = 75;
        $this->agile = true;
	    $this->isd = 2120;

        $this->fighters = array("assault shuttles"=>2);
	    $this->notes = 'Atmospheric capable';
        
        $this->forwardDefense = 11;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 10, 3));
        $this->addPrimarySystem(4, new Thruster(3, 10, 0, 5, 3));
        $this->addPrimarySystem(5, new Thruster(3, 10, 0, 5, 4));        
        $this->addPrimarySystem(6, new Magazine(4, 9));
        
		$this->addFrontSystem(7, new NexusACIDS(3, 6, 2, 270, 60));
		$this->addFrontSystem(8, new NexusACIDS(3, 6, 2, 240, 120));
		$this->addFrontSystem(9, new NexusACIDS(3, 6, 2, 300, 90));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 3, 1));
	    
		$this->addAftSystem(12, new NexusLightEnhPlasma(2, 5, 2, 180, 360));
		$this->addAftSystem(13, new NexusACIDS(3, 6, 2, 60, 300));
		$this->addAftSystem(14, new NexusLightEnhPlasma(2, 5, 2, 0, 180));
        $this->addAftSystem(15, new Thruster(3, 10, 0, 5, 2));    
        $this->addAftSystem(16, new Thruster(3, 10, 0, 5, 2));    
		$this->addAftSystem(17, new Hangar(2, 2, 2));
        
        $this->addPrimarySystem(19, new Structure(4, 40));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Magazine",
			14 => "Scanner",
			17 => "Engine",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			6 => "Thruster",
			9 => "Advanced Close-In Defense System",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Light Enhanced Plasma",
			10 => "Advanced Close-In Defense System",
			12 => "Hangar",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
