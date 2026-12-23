<?php declare(strict_types=1);
class Gladiator extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
        $this->pointCost = 725;
        $this->faction = "House Valheru";
        $this->phpclass = "Gladiator";
	    $this->isd = 2240;
        $this->imagePath = "img/ships/Gladiator.png";
        $this->shipClass = "Gladiator Secundus Brawler";
//			$this->variantOf = "Centurion Attack Cruiser";
//			$this->occurence = "rare";
        $this->shipSizeClass = 3;
		$this->unofficial = true;

	    $this->notes = 'Common variant if part of a House Valheru only force.';
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        $this->iniativebonus = 10; //2 *5
         
        $this->addPrimarySystem(0, new Reactor(7, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 20, 4, 9));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(7, 2, 2));

        $this->addFrontSystem(5, new TwinArray(3, 6, 2, 180, 360));
        $this->addFrontSystem(6, new TwinArray(3, 6, 2, 180, 360));
        $this->addFrontSystem(7, new TwinArray(3, 6, 2, 0, 180));
        $this->addFrontSystem(8, new TwinArray(3, 6, 2, 0, 180));
        $this->addFrontSystem(9, new CustomHeavyMatterCannon(4, 10, 6, 300, 60));
        $this->addFrontSystem(10, new Thruster(6, 10, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(6, 10, 0, 3, 1));
		
        $this->addAftSystem(12, new JumpEngine(6, 25, 3, 16));
		$this->addAftSystem(13, new TwinArray(3, 6, 2, 90, 270));
        $this->addAftSystem(14, new Thruster(5, 14, 0, 6, 2));
        $this->addAftSystem(15, new Thruster(5, 14, 0, 6, 2));
		
        $this->addLeftSystem(16, new CustomHeavyMatterCannon(4, 10, 6, 240, 360));
        $this->addLeftSystem(17, new BallisticTorpedo(4, 5, 6, 240, 360));
        $this->addLeftSystem(18, new Thruster(5, 15, 0, 5, 3));

        $this->addRightSystem(19, new CustomHeavyMatterCannon(4, 10, 6, 0, 120));
        $this->addRightSystem(20, new BallisticTorpedo(4, 5, 6, 0, 120));
        $this->addRightSystem(21, new Thruster(5, 15, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 6, 44));
        $this->addAftSystem(23, new Structure( 5, 44));
        $this->addLeftSystem(24, new Structure( 5, 56));
        $this->addRightSystem(25, new Structure( 5, 56));
        $this->addPrimarySystem(27, new Structure( 7, 44));
  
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
                    5 => "Heavy Matter Cannon",
                    9 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    7 => "Thruster",
					9 => "Twin Array",
                    12 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    3 => "Thruster",
                    6 => "Heavy Matter Cannon",
                    9 => "Ballistic Torpedo",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    6 => "Heavy Matter Cannon",
                    9 => "Ballistic Torpedo",
                    18 => "Structure",
                    20 => "Primary",
            )
        );	    
	    
    }
}

?>
