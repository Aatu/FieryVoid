<?php declare(strict_types=1);

class Balvarus extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
	$this->pointCost = 650;
	$this->faction = "House Valheru";
        $this->phpclass = "Balvarus";
        $this->imagePath = "img/ships/Balvarus3.png";
        $this->shipClass = "Balvarus Fleet Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("medium"=>24, "heavy"=>12, "LCVs"=>4);
		$this->unofficial = true;
	    $this->isd = 2239;

	    $this->notes = 'Common variant if part of a House Valheru only force.';

        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;

        $this->addPrimarySystem(0, new Reactor(7, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 16, 5, 8));
        $this->addPrimarySystem(3, new Engine(7, 20, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(6, 27, 12));
		$this->addPrimarySystem(5, new JumpEngine(7, 18, 3, 16));
        
		$this->addFrontSystem(6, new TwinArray(3, 6, 2, 180, 0));
		$this->addFrontSystem(7, new TwinArray(3, 6, 2, 0, 180));
        $this->addFrontSystem(8, new Thruster(6, 8, 0, 2, 1));
       
        $this->addAftSystem(9, new Thruster(5, 15, 0, 5, 2));
        $this->addAftSystem(10, new Thruster(5, 15, 0, 5, 2));
        $this->addAftSystem(11, new TwinArray(3, 6, 2, 90, 270));
		$this->addAftSystem(12, new TwinArray(3, 6, 2, 90, 270));
	
		$this->addLeftSystem(13, new TwinArray(3, 6, 2, 180, 0));
		$this->addLeftSystem(14, new GuardianArray(3, 4, 2, 180, 0));
		$this->addLeftSystem(15, new Hangar(3, 6, 6));
        $LCVRail = new DockingCollar(3, 8, 2);
			$LCVRail->displayName = "LCV Rail";        
			$this->addLeftSystem(16, $LCVRail);
		$this->addLeftSystem(17, new Thruster(5, 15, 0, 5, 3));
		$this->addLeftSystem(18, new Thruster(5, 8, 0, 3, 1));
		$this->addLeftSystem(19, new CustomHeavyMatterCannon(5, 10, 6, 225, 315));
		
		$this->addRightSystem(20, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(21, new GuardianArray(3, 4, 2, 0, 180));
		$this->addRightSystem(22, new Hangar(3, 6, 6));
        $LCVRail = new DockingCollar(3, 8, 2);
			$LCVRail->displayName = "LCV Rail";        
			$this->addRightSystem(23, $LCVRail);
		$this->addRightSystem(24, new Thruster(5, 15, 0, 5, 4));
		$this->addRightSystem(25, new Thruster(5, 8, 0, 3, 1));
		$this->addRightSystem(26, new CustomHeavyMatterCannon(5, 10, 6, 45, 135));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 6, 40));
        $this->addAftSystem(28, new Structure( 5, 40));
        $this->addLeftSystem(29, new Structure( 5, 60));
        $this->addRightSystem(30, new Structure( 5, 60));
        $this->addPrimarySystem(32, new Structure( 7, 39));

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    7 => "Structure",
                    9 => "Scanner",
                    12 => "Engine",
                    14 => "Jump Engine",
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
					5 => "Hangar",
                    6 => "Guardian Array",
                    8 => "Twin Array",
                    10 => "LCV Rail",
					12 => "Heavy Matter Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    4 => "Thruster", //do not differentiate which thruster!
					5 => "Hangar",
                    6 => "Guardian Array",
                    8 => "Twin Array",
                    10 => "LCV Rail",
					12 => "Heavy Matter Cannon",
                    18 => "Structure",
                    20 => "Primary",
            )
        ); 
	    
    }
}
?>
