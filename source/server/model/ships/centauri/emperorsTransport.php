<?php declare(strict_types=1);
class EmperorsTransport extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 550;
	$this->faction = "Centauri Republic";
        $this->phpclass = "EmperorsTransport";
        $this->imagePath = "img/ships/primus.png";
        $this->shipClass = "Emperor's Transport";
	    $this->variantOf = "Primus Battlecruiser";
        $this->occurence = "special";
        $this->fighters = array("normal"=>12, "yacht"=>1);
	    $this->isd = 2202;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
	    
	    
	    $this->notes = "Emperor's personal transport";
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(8, 22, 0, 8));
        $this->addPrimarySystem(1, new CnC(7, 20, 0, 0));
        $this->addPrimarySystem(2, new CnC(9, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(7, 20, 5, 10));
        $this->addPrimarySystem(4, new Engine(7, 18, 0, 10, 2));
	$this->addPrimarySystem(5, new Hangar(7, 14));
        
	$this->addFrontSystem(6, new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(7, new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(8, new TwinArray(3, 6, 2, 240, 120));
	$this->addFrontSystem(9, new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(10, new Thruster(6, 10, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(6, 10, 0, 3, 1));

	$this->addAftSystem(12, new JumpEngine(6, 25, 3, 16));
        $this->addAftSystem(13, new Thruster(5, 8, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(5, 8, 0, 2, 2));
        
	$this->addLeftSystem(17, new TwinArray(3, 6, 2, 180, 60));
	$this->addLeftSystem(18, new TwinArray(3, 6, 2, 180, 60));
	$this->addLeftSystem(19, new Thruster(5, 15, 0, 5, 3));

	$this->addRightSystem(20, new TwinArray(3, 6, 2, 300, 180));
	$this->addRightSystem(21, new TwinArray(3, 6, 2, 300, 180));
	$this->addRightSystem(22, new Thruster(5, 15, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 5, 42));
        $this->addAftSystem(24, new Structure( 5, 40));
        $this->addLeftSystem(25, new Structure( 5, 56));
        $this->addRightSystem(26, new Structure( 5, 56));
        $this->addPrimarySystem(28, new Structure( 7, 40));
	    
	    

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    9 => "Structure",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
                    7 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    7 => "Thruster",
                    12 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    3 => "Thruster",
                    8 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    8 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            )
        );
	    
	    
    }
}
?>
