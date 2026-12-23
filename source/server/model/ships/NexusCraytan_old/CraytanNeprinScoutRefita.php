<?php declare(strict_types=1);
class CraytanNeprinScoutRefita extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 290;
        $this->faction = "Nexus Craytan Union (early)";
        $this->phpclass = "CraytanNeprinScoutRefita";
        $this->imagePath = "img/ships/Nexus/craytan_dela.png";
		$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Neprin Auxiliary Scout (2090)";
			$this->variantOf = "Soren Auxiliary Cruiser";
			$this->occurence = "rare";
		$this->unofficial = true;
        $this->isd = 2090;

        $this->fighters = array("assault shuttles"=>4);
		
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 6, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(3, 8, 4, 4));
        $this->addPrimarySystem(3, new Engine(3, 7, 0, 6, 4));
		$this->addPrimarySystem(4, new Magazine(3, 9));
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 4, 1));
      
        $this->addLeftSystem(6, new Thruster(2, 10, 0, 3, 2));
        $this->addLeftSystem(7, new Thruster(2, 10, 0, 3, 3));
        $this->addLeftSystem(8, new ElintScanner(2, 8, 2, 2));
		$this->addLeftSystem(9, new CargoBay(2, 12));
        $this->addLeftSystem(10, new Hangar(2, 2, 2, 5));
		$this->addLeftSystem(11, new NexusCIDS(2, 4, 2, 120, 360));
		$this->addLeftSystem(12, new NexusCIDS(2, 4, 2, 180, 60));
        $this->addLeftSystem(13, new ConnectionStrut(3));
                
        $this->addRightSystem(14, new Thruster(2, 10, 0, 3, 2));
        $this->addRightSystem(15, new Thruster(2, 10, 0, 3, 4));
        $this->addRightSystem(16, new ElintScanner(2, 8, 2, 2));
		$this->addRightSystem(17, new CargoBay(2, 12));
        $this->addRightSystem(18, new Hangar(2, 2, 2, 1));
		$this->addRightSystem(19, new NexusCIDS(2, 4, 2, 0, 240));
		$this->addRightSystem(20, new NexusCIDS(2, 4, 2, 300, 180));
        $this->addRightSystem(21, new ConnectionStrut(3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(23, new Structure(3, 40));
        $this->addLeftSystem(24, new Structure(3, 40));
        $this->addRightSystem(25, new Structure(3, 40));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "1:Thruster",
					11 => "Magazine",
                    14 => "ELINT Scanner",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            3=> array(
					2 => "Connection Strut",
                    6 => "Thruster",
					9 => "ELINT Scanner",
					11 => "Close-In Defense System",
					12 => "Hangar",
					18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
					2 => "Connection Strut",
                    6 => "Thruster",
					9 => "ELINT Scanner",
					11 => "Close-In Defense System",
					12 => "Hangar",
					18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
