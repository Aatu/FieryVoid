<?php declare(strict_types=1);

class AcceleratorPrimus extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 725;
        $this->faction = "Centauri Republic";
        $this->phpclass = "AcceleratorPrimus";
        $this->imagePath = "img/ships/primus.png";
        $this->shipClass = "Primus Accelerator Battlecruiser";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal" => 12);

        $this->isd = 2090;
        $this->occurence = "uncommon";
        $this->variantOf = "Primus Battlecruiser";
		$this->critRollMod = 1; //vulnerable to criticals - after 2205, but let's skip this detail!
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        $this->addPrimarySystem(new Reactor(8, 22, 0, 0));
        $this->addPrimarySystem(new CnC(7, 20, 0, 0));
        $this->addPrimarySystem(new Scanner(7, 18, 5, 8));
        $this->addPrimarySystem(new Engine(7, 18, 0, 10, 2));
        $this->addPrimarySystem(new Hangar(7, 14));

        $this->addFrontSystem(new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(new Thruster(6, 10, 0, 3, 1));
        $this->addFrontSystem(new Thruster(6, 10, 0, 3, 1));

        $this->addAftSystem(new JumpEngine(6, 25, 3, 16));
        $this->addAftSystem(new Thruster(5, 8, 0, 2, 2));
        $this->addAftSystem(new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(new Thruster(5, 8, 0, 2, 2));

        $this->addLeftSystem(new PlasmaAccelerator(5, 10, 5, 240, 0));
        $this->addLeftSystem(new PlasmaAccelerator(5, 10, 5, 240, 0));
        $this->addLeftSystem(new TwinArray(3, 6, 2, 180, 60));
        $this->addLeftSystem(new TwinArray(3, 6, 2, 180, 60));
        $this->addLeftSystem(new Thruster(5, 15, 0, 5, 3));

        $this->addRightSystem(new PlasmaAccelerator(5, 10, 5, 0, 120));
        $this->addRightSystem(new PlasmaAccelerator(5, 10, 5, 0, 120));
        $this->addRightSystem(new TwinArray(3, 6, 2, 300, 180));
        $this->addRightSystem(new TwinArray(3, 6, 2, 300, 180));
        $this->addRightSystem(new Thruster(5, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 5, 42));
        $this->addAftSystem(new Structure( 5, 40));
        $this->addLeftSystem(new Structure( 5, 56));
        $this->addRightSystem(new Structure( 5, 56));
        $this->addPrimarySystem(new Structure( 7, 40));


	    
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
                    7 => "Plasma Accelerator",
                    11 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    7 => "Plasma Accelerator",
                    11 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            )
        );
        
        
    }

}

?>
