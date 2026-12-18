<?php declare(strict_types=1);
class Corvax extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 815;
	$this->faction = "House Valheru";
        $this->phpclass = "Corvax";
        $this->imagePath = "img/ships/Corvax3.png";
        $this->shipClass = "Corvax Sniper";
//			$this->variantOf = "Covran Scout";
//			$this->occurence = "rare";
        $this->shipSizeClass = 3;
        $this->limited = 33;
		$this->unofficial = true;

	    $this->notes = 'Common variant if part of a House Valheru only force.';

		$this->fighters = array("normal"=>6);	    

		$this->isd = 2;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 3 * 5;
         
        $this->addPrimarySystem(new Reactor(6, 16, 0, 0));
        $this->addPrimarySystem(new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(new ElintScanner(6, 20, 7, 13));
        $this->addPrimarySystem(new Engine(6, 16, 0, 8, 3));
		$this->addPrimarySystem(new Hangar(6, 8, 6));
		$this->addPrimarySystem(new GuardianArray(5, 4, 2, 0, 360));
        
        $this->addFrontSystem(new TwinArray(3, 6, 2, 270, 90));
        $this->addFrontSystem(new Thruster(5, 15, 0, 6, 1));
		$this->addFrontSystem(new AssaultLaser(4, 6, 6, 315, 45));
		
        $this->addAftSystem(new TwinArray(3, 6, 2, 90, 270));
		$this->addAftSystem(new JumpEngine(5, 18, 3, 16));
        $this->addAftSystem(new Thruster(5, 10, 0, 4, 2));
        $this->addAftSystem(new Thruster(5, 10, 0, 4, 2));
        
		$this->addLeftSystem(new Thruster(5, 15, 0, 4, 3));
		$this->addLeftSystem(new AssaultLaser(4, 6, 6, 225, 360));
		
		$this->addRightSystem(new Thruster(5, 15, 0, 4, 4));
		$this->addRightSystem(new AssaultLaser(4, 6, 6, 0, 135));        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 5, 40));
        $this->addAftSystem(new Structure( 5, 40));
        $this->addLeftSystem(new Structure( 5, 40));
        $this->addRightSystem(new Structure( 5, 40));
        $this->addPrimarySystem(new Structure( 6, 39));

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    8 => "Structure",
					10 => "Guardian Array",
                    12 => "ELINT Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
                    5 => "Twin Array",
					8 => "Assault Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    4 => "Thruster",
					6 => "Twin Array",		    
                    12 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    5 => "Thruster",
					8 => "Assault Laser",
                    16 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    5 => "Thruster",
					8 => "Assault Laser",
                    16 => "Structure",
                    20 => "Primary",
            )
        );
	    
	    
		
    }

}



?>
