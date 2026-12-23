<?php declare(strict_types=1);
class Octuran extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1200;
		$this->faction = "House Valheru";
        $this->phpclass = "Octuran";
        $this->imagePath = "img/ships/Octuran.png";
        $this->shipClass = "Octuran Command Dreadnought";
//			$this->variantOf = "Octurion Battleship";
//			$this->occurence = "rare";
        $this->shipSizeClass = 3;
        $this->limited = 33;
        $this->fighters = array("normal"=>12);

		$this->unofficial = true;

	    $this->notes = 'Common variant if part of a House Valheru only force.';
	    $this->notes .= '<br>Provides +5 initiative to all House Valheru forces.';

	    $this->isd = 2240;

        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
         
        $this->addPrimarySystem(0, new Reactor(7, 35, 0, 0));
//        $this->addPrimarySystem(new CnC(8, 25, 0, 0));
		$this->addPrimarySystem(1, new FlagBridge(8, 25, 0, 1, 'Valheru Command Bonus', 60,  true, true, true, false, array("House Valheru")));
        $this->addPrimarySystem(2, new Scanner(7, 22, 6, 10));
        $this->addPrimarySystem(3, new Engine(7, 26, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(7, 13, 12));
        
        $this->addFrontSystem(5, new SniperCannon(5, 12, 10, 330, 30));	
		$this->addFrontSystem(6, new TwinArray(3, 6, 2, 270, 90));
		$this->addFrontSystem(7, new TwinArray(3, 6, 2, 270, 90));
		$this->addFrontSystem(8, new BallisticTorpedo(4, 5, 6, 270, 90));
		$this->addFrontSystem(9, new Thruster(6, 10, 0, 3, 1));
		$this->addFrontSystem(10, new Thruster(6, 15, 0, 4, 1));
        $this->addFrontSystem(11, new Thruster(6, 10, 0, 3, 1));
    
		$this->addAftSystem(12, new TwinArray(3, 6, 2, 90, 270));
		$this->addAftSystem(13, new TwinArray(3, 6, 2, 90, 270));
		$this->addAftSystem(14, new TwinArray(3, 6, 2, 90, 270));
		$this->addAftSystem(15, new BallisticTorpedo(4, 5, 6, 90, 270));
		$this->addAftSystem(16, new JumpEngine(6, 30, 4, 16)); 
		$this->addAftSystem(17, new Thruster(5, 8, 0, 2, 2));
        $this->addAftSystem(18, new Thruster(5, 16, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(5, 16, 0, 3, 2));   
        $this->addAftSystem(20, new Thruster(5, 8, 0, 2, 2));
		
		$this->addLeftSystem(21, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(22, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(23, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(24, new Thruster(5, 15, 0, 5, 3));
		$this->addLeftSystem(25, new CustomHeavyMatterCannon(4, 10, 6, 225, 315));
		$this->addLeftSystem(26, new CustomHeavyMatterCannon(4, 10, 6, 225, 315));
		$this->addLeftSystem(27, new CustomHeavyMatterCannon(4, 10, 6, 225, 315));

		$this->addRightSystem(28, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(29, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(30, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(31, new Thruster(5, 15, 0, 5, 4));
		$this->addRightSystem(32, new CustomHeavyMatterCannon(4, 10, 6, 45, 135));
		$this->addRightSystem(33, new CustomHeavyMatterCannon(4, 10, 6, 45, 135));
		$this->addRightSystem(34, new CustomHeavyMatterCannon(4, 10, 6, 45, 135));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(35, new Structure( 6, 98));
        $this->addAftSystem(36, new Structure( 5, 88));
        $this->addLeftSystem(37, new Structure( 5, 92));
        $this->addRightSystem(38, new Structure( 5, 92));
        $this->addPrimarySystem(40, new Structure( 8, 70));

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    10 => "Structure",
                    13 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
                    9 => "Sniper Cannon",
					11 => "Ballistic Torpedo",
                    13 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    4 => "Thruster",
                    6 => "Ballistic Torpedo",
                    8 => "Twin Array",
                    10 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    3 => "Thruster",
                    8 => "Heavy Matter Cannon",
                    10 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    8 => "Heavy Matter Cannon",
                    10 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            )
        );
	    
    }
}

?>
