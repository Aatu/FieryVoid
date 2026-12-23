<?php declare(strict_types=1);
class Covran extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 730;
	$this->faction = "Centauri Republic";
        $this->phpclass = "Covran";
        $this->imagePath = "img/ships/covran.png";
        $this->shipClass = "Covran Scout";
        $this->shipSizeClass = 3;
        $this->limited = 33;
	    
	$this->isd = 2191;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 3 *5;
        
         
        $this->addPrimarySystem(0, new Reactor(6, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(6, 20, 7, 14));
        //$this->addPrimarySystem(new ElintArray(6, 6, 2));
        $this->addPrimarySystem(3, new Engine(6, 16, 0, 8, 3));
	$this->addPrimarySystem(4, new Hangar(6, 2, 1));
		
        
        $this->addFrontSystem(5, new GuardianArray(3, 4, 2, 180, 60));
        $this->addFrontSystem(6, new GuardianArray(3, 4, 2, 300, 180));
        $this->addFrontSystem(7, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(8, new TwinArray(3, 6, 2, 300, 180));
        $this->addFrontSystem(9, new Thruster(5, 15, 0, 6, 1));
		
        $this->addAftSystem(10, new GuardianArray(3, 4, 2, 120, 0));
        $this->addAftSystem(11, new GuardianArray(3, 4, 2, 0, 240));
        $this->addAftSystem(12, new TwinArray(3, 6, 2, 120, 0));
        $this->addAftSystem(13, new TwinArray(3, 6, 2, 0, 240));
	$this->addAftSystem(14, new JumpEngine(5, 18, 3, 16));
        $this->addAftSystem(15, new Thruster(5, 10, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(5, 10, 0, 4, 2));
        
		$this->addLeftSystem(17, new Thruster(5, 15, 0, 4, 3));
		
		$this->addRightSystem(18, new Thruster(5, 15, 0, 4, 4));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 5, 40));
        $this->addAftSystem(20, new Structure( 5, 40));
        $this->addLeftSystem(21, new Structure( 5, 45));
        $this->addRightSystem(22, new Structure( 5, 45));
        $this->addPrimarySystem(24, new Structure( 6, 36));
		
	    
	    

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    8 => "Structure",
                    12 => "ELINT Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
		    5 => "Guardian Array",
                    9 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    4 => "Thruster",
		    6 => "Guardian Array",
                    9 => "Twin Array",		    
                    12 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    5 => "Thruster",
                    16 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    5 => "Thruster",
                    16 => "Structure",
                    20 => "Primary",
            )
        );
	    
	    
		
    }

}



?>
