<?php declare(strict_types=1);
class Primo extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 795;
		$this->faction = "House Valheru";
        $this->phpclass = "Primo";
        $this->imagePath = "img/ships/Primo3.png";
        $this->shipClass = "Primo Gunship";
        $this->shipSizeClass = 3;
        $this->isd = 2240;
//        $this->variantOf = "Primus Battlecruiser";
//		$this->occurence = "rare";
		$this->unofficial = true;

	    $this->notes = 'Common variant if part of a House Valheru only force.';
	    
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(7, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 20, 5, 9));
        $this->addPrimarySystem(3, new Engine(7, 18, 0, 12, 2));
		$this->addPrimarySystem(4, new Hangar(7, 2, 2));
        
		$this->addFrontSystem(5, new TwinArray(3, 6, 2, 270, 90));
        $this->addFrontSystem(6, new Thruster(6, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(6, 10, 0, 3, 1));
		
		$this->addAftSystem(8, new TwinArray(3, 6, 2, 90, 270));
		$this->addAftSystem(9, new JumpEngine(6, 25, 3, 16));
        $this->addAftSystem(10, new Thruster(5, 8, 0, 2, 2));
        $this->addAftSystem(11, new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(5, 8, 0, 2, 2));
        
		$this->addLeftSystem(14, new MatterCannon(4, 7, 4, 225, 315));
		$this->addLeftSystem(15, new MatterCannon(4, 7, 4, 225, 315));
		$this->addLeftSystem(16, new MatterCannon(4, 7, 4, 225, 315));
		$this->addLeftSystem(17, new MatterCannon(4, 7, 4, 225, 315));
		$this->addLeftSystem(18, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(19, new Thruster(5, 15, 0, 5, 3));
		
		$this->addRightSystem(20, new MatterCannon(4, 7, 4, 45, 135));
		$this->addRightSystem(21, new MatterCannon(4, 7, 4, 45, 135));
		$this->addRightSystem(22, new MatterCannon(4, 7, 4, 45, 135));
		$this->addRightSystem(23, new MatterCannon(4, 7, 4, 45, 135));
		$this->addRightSystem(24, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(25, new Thruster(5, 15, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 5, 42));
        $this->addAftSystem(27, new Structure( 5, 40));
        $this->addLeftSystem(28, new Structure( 5, 56));
        $this->addRightSystem(29, new Structure( 5, 56));
        $this->addPrimarySystem(31, new Structure( 7, 40));

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    10 => "Structure",
                    13 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
                    5 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    6 => "Thruster",
					7 => "Twin Array",
                    12 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    3 => "Thruster",
					9 => "Matter Cannon",
                    11 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
					9 => "Matter Cannon",
                    11 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            )
        );
	    
		
    }

}



?>
