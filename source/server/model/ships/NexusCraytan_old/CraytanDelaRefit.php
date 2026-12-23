<?php declare(strict_types=1);
class CraytanDelaRefit extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 110;
        $this->faction = "Nexus Support Units";
        $this->phpclass = "CraytanDelaRefit";
        $this->imagePath = "img/ships/Nexus/craytan_dela.png";
		$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Craytan Dela Freighter (2106)";
			$this->variantOf = "Craytan Dela Freighter";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->isd = 2106;

        $this->fighters = array("assault shuttles"=>4);
		
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        $this->iniativebonus = -10;
         
        $this->addPrimarySystem(0, new Reactor(3, 6, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 8, 2, 3));
        $this->addPrimarySystem(3, new Engine(2, 6, 0, 6, 4));
		$this->addPrimarySystem(4, new Magazine(2, 4));
		$this->addPrimarySystem(5, new CargoBay(2, 12));
        $this->addFrontSystem(6, new Thruster(2, 10, 0, 4, 1));
      
        $this->addLeftSystem(7, new Thruster(2, 10, 0, 3, 2));
        $this->addLeftSystem(8, new Thruster(2, 10, 0, 3, 3));
        $this->addLeftSystem(9, new Hangar(2, 2, 2, 5));
		$this->addLeftSystem(10, new NexusACIDS(2, 6, 2, 180, 360));
		$this->addLeftSystem(11, new CargoBay(2, 40));
        $this->addLeftSystem(12, new ConnectionStrut(2));
                
        $this->addRightSystem(13, new Thruster(2, 10, 0, 3, 2));
        $this->addRightSystem(14, new Thruster(2, 10, 0, 3, 4));
        $this->addRightSystem(15, new Hangar(2, 2, 2, 1));
		$this->addRightSystem(16, new NexusACIDS(2, 6, 2, 0, 180));
		$this->addRightSystem(17, new CargoBay(2, 40));
        $this->addRightSystem(18, new ConnectionStrut(2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(20, new Structure(3, 40));
        $this->addLeftSystem(21, new Structure(2, 40));
        $this->addRightSystem(22, new Structure(2, 40));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "1:Thruster",
					11 => "Magazine",
					13 => "Cargo Bay",
                    15 => "Scanner",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            3=> array(
					2 => "Connection Strut",
                    5 => "Thruster",
					7 => "Advanced Close-In Defense System",
					8 => "Hangar",
					12 => "Cargo Bay",
					18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
					2 => "Connection Strut",
                    5 => "Thruster",
					7 => "Advanced Close-In Defense System",
					8 => "Hangar",
					12 => "Cargo Bay",
					18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
