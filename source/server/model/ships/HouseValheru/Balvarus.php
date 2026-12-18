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

        $this->addPrimarySystem(new Reactor(7, 15, 0, 0));
        $this->addPrimarySystem(new CnC(7, 20, 0, 0));
        $this->addPrimarySystem(new Scanner(7, 16, 5, 8));
        $this->addPrimarySystem(new Engine(7, 20, 0, 10, 3));
		$this->addPrimarySystem(new Hangar(6, 27, 12));
		$this->addPrimarySystem(new JumpEngine(7, 18, 3, 16));
        
		$this->addFrontSystem(new TwinArray(3, 6, 2, 180, 0));
		$this->addFrontSystem(new TwinArray(3, 6, 2, 0, 180));
        $this->addFrontSystem(new Thruster(6, 8, 0, 2, 1));
       
        $this->addAftSystem(new Thruster(5, 15, 0, 5, 2));
        $this->addAftSystem(new Thruster(5, 15, 0, 5, 2));
        $this->addAftSystem(new TwinArray(3, 6, 2, 90, 270));
		$this->addAftSystem(new TwinArray(3, 6, 2, 90, 270));
	
		$this->addLeftSystem(new TwinArray(3, 6, 2, 180, 0));
		$this->addLeftSystem(new GuardianArray(3, 4, 2, 180, 0));
		$this->addLeftSystem(new Hangar(3, 6, 6));
        $LCVRail = new DockingCollar(3, 8, 2);
			$LCVRail->displayName = "LCV Rail";        
			$this->addLeftSystem($LCVRail);
		$this->addLeftSystem(new Thruster(5, 15, 0, 5, 3));
		$this->addLeftSystem(new Thruster(5, 8, 0, 3, 1));
		$this->addLeftSystem(new CustomHeavyMatterCannon(5, 10, 6, 225, 315));
		
		$this->addRightSystem(new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(new GuardianArray(3, 4, 2, 0, 180));
		$this->addRightSystem(new Hangar(3, 6, 6));
        $LCVRail = new DockingCollar(3, 8, 2);
			$LCVRail->displayName = "LCV Rail";        
			$this->addRightSystem($LCVRail);
		$this->addRightSystem(new Thruster(5, 15, 0, 5, 4));
		$this->addRightSystem(new Thruster(5, 8, 0, 3, 1));
		$this->addRightSystem(new CustomHeavyMatterCannon(5, 10, 6, 45, 135));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 6, 40));
        $this->addAftSystem(new Structure( 5, 40));
        $this->addLeftSystem(new Structure( 5, 60));
        $this->addRightSystem(new Structure( 5, 60));
        $this->addPrimarySystem(new Structure( 7, 39));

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
