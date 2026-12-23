<?php declare(strict_types=1);

class Balvarix extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
	$this->pointCost = 650;
	$this->faction = "Centauri Republic";
        $this->phpclass = "Balvarix";
        $this->shipClass = "Balvarix Strike Carrier";
        $this->variantOf = "Balvarin Carrier";
        $this->imagePath = "img/ships/balvarix.png";
        $this->shipSizeClass = 3;
        $this->fighters = array("medium"=>36);
		$this->customFighter = array("Rutarian"=>12);
        $this->occurence = "rare";
	    $this->notes = 'Rutarian capable (12 fighters).';
	    $this->isd = 2262;

        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(7, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 16, 5, 8));
        $this->addPrimarySystem(3, new Engine(6, 23, 0, 10, 3));
	$this->addPrimarySystem(4, new Hangar(7, 14));
	$this->addPrimarySystem(5, new JumpEngine(7, 18, 3, 16));

	$this->addFrontSystem(6, new TwinArray(3, 6, 2, 180, 60));
	$this->addFrontSystem(7, new TwinArray(3, 6, 2, 300, 180));
        $this->addFrontSystem(8, new Thruster(6, 8, 0, 2, 1));
       
        $this->addAftSystem(9, new TwinArray(3, 6, 2, 90, 270));
        $this->addAftSystem(10, new Thruster(5, 15, 0, 5, 2));
        $this->addAftSystem(11, new Thruster(5, 15, 0, 5, 2));
	
	$this->addLeftSystem(12, new TwinArray(3, 6, 2, 180, 0));
	$this->addLeftSystem(13, new Mattercannon(4, 7, 4, 180, 0));
        $this->addLeftSystem(14, new Hangar(5, 12));
	$this->addLeftSystem(15, new Thruster(5, 15, 0, 5, 3));
	$this->addLeftSystem(16, new Thruster(5, 8, 0, 3, 1));
		
	$this->addRightSystem(17, new TwinArray(3, 6, 2, 0, 180));
	$this->addRightSystem(18, new Mattercannon(4, 7, 4, 0, 180));
        $this->addRightSystem(19, new Hangar(5, 12));
	$this->addRightSystem(20, new Thruster(5, 15, 0, 5, 4));
	$this->addRightSystem(21, new Thruster(5, 8, 0, 3, 1));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 6, 40));
        $this->addAftSystem(23, new Structure( 5, 40));
        $this->addLeftSystem(24, new Structure( 5, 60));
        $this->addRightSystem(25, new Structure( 5, 60));
        $this->addPrimarySystem(27, new Structure( 7, 39));
	    

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    8 => "Structure",
                    10 => "Scanner",
                    13 => "Engine",
                    15 => "Jump Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    2 => "Thruster",
                    8 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    7 => "Thruster",
                    9 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    4 => "Thruster", //do not differentiate which thruster!
                    6 => "Matter Cannon",
                    8 => "Twin Array",
                    11 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    4 => "Thruster", //do not differentiate which thruster!
                    6 => "Matter Cannon",
                    8 => "Twin Array",
                    11 => "Hangar",
                    18 => "Structure",
                    20 => "Primary",
            )
        ); 
	    
	    
    }
}
?>
