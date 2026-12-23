<?php declare(strict_types=1);
class PrimusMaximus extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1000;
		$this->faction = "Centauri Republic";
        $this->phpclass = "PrimusMaximus";
        $this->imagePath = "img/ships/primusMaximus.png";
        $this->shipClass = "Primus Maximus Command Cruiser";
        $this->shipSizeClass = 3;
        $this->occurence = "rare";
        $this->fighters = array("normal"=>12);
	    
        $this->isd = 2260;
        $this->variantOf = "Primus Battlecruiser";
	    
	    $this->notes = "Provides +5 Initiative to friendly Centauri units";
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
		
		$this->iniativebonus = 5;
         
		//$cnc = new CnC(7, 20, 0, 0);        
		$cnc = new FlagBridge(7, 20, 0, 1, 'Centauri Command Bonus', 60,  true, true, true, false);		        
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(8, 8, 0, 0); //all-around by default
        $this->addPrimarySystem(1, $cnc);
		
        $this->addPrimarySystem(2, new Reactor(8, 22, 0, 0));
        $this->addPrimarySystem(3, new Scanner(7, 20, 5, 10));
        $this->addPrimarySystem(4, new Engine(7, 18, 0, 10, 2));
		$this->addPrimarySystem(5, new Hangar(7, 14));
        
        $this->addFrontSystem(6, new BattleLaser(5, 6, 6, 300, 60));
		$this->addFrontSystem(7, new BattleLaser(5, 6, 6, 300, 60));
		$this->addFrontSystem(8, new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(9, new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(10, new Thruster(6, 10, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(6, 10, 0, 3, 1));

		$this->addAftSystem(12, new JumpEngine(6, 25, 3, 16));
        $this->addAftSystem(13, new Thruster(5, 8, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(5, 8, 0, 2, 2));
        
		$this->addLeftSystem(17, new BattleLaser(5, 6, 6, 240, 0));
		$this->addLeftSystem(18, new BattleLaser(5, 6, 6, 240, 0));
		$this->addLeftSystem(19, new TwinArray(3, 6, 2, 180, 60));
		$this->addLeftSystem(20, new TwinArray(3, 6, 2, 180, 60));
		$this->addLeftSystem(21, new Thruster(5, 15, 0, 5, 3));
        
		$this->addRightSystem(22, new BattleLaser(5, 6, 6, 0, 120));
		$this->addRightSystem(23, new BattleLaser(5, 6, 6, 0, 120));
		$this->addRightSystem(24, new TwinArray(3, 6, 2, 300, 180));
		$this->addRightSystem(25, new TwinArray(3, 6, 2, 300, 180));
		$this->addRightSystem(26, new Thruster(5, 15, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 5, 42));
        $this->addAftSystem(28, new Structure( 5, 40));
        $this->addLeftSystem(29, new Structure( 5, 56));
        $this->addRightSystem(30, new Structure( 5, 56));
        $this->addPrimarySystem(32, new Structure( 7, 40));
	    
	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    9 => "Structure",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "TAG:C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
                    5 => "Battle Laser",
                    8 => "Twin Array",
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
                    7 => "Battle Laser",
                    11 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    7 => "Battle Laser",
                    11 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            )
        );

    }
}

?>
