<?php declare(strict_types=1);
class Dargarian extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 700;
		$this->faction = "House Valheru";
        $this->phpclass = "Dargarian";
        $this->imagePath = "img/ships/dargarian4.png";
        $this->shipClass = "Dargarian Trench Runner";
//    		$this->variantOf = "Dargan Strike Cruiser";
//    		$this->occurence = "rare";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>6);
//		$this->customFighter = array("Rutarian"=>6);
        $this->limited = 10;
		$this->unofficial = true;

	    $this->notes = 'Common variant if part of a House Valheru only force.';
	    
	    $this->isd = 2242;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	    
        $this->addPrimarySystem(new Reactor(6, 22, 0, 0));
        $this->addPrimarySystem(new CnC(7, 18, 0, 0));
        $this->addPrimarySystem(new Scanner(6, 20, 4, 9));
        $this->addPrimarySystem(new Engine(6, 20, 0, 12, 2));
		$this->addPrimarySystem(new Hangar(6, 7, 6));
        $this->addPrimarySystem(new TwinArray(4, 6, 2, 90, 270));
		
//      $this->addFrontSystem(new TwinArray(3, 6, 2, 270, 90));
//      $this->addFrontSystem(new TwinArray(3, 6, 2, 270, 90));
//		$this->addFrontSystem(new TwinArray(3, 6, 2, 270, 90));
        $this->addFrontSystem(new HeavyParticleBeam(3, 6, 2, 270, 90));
        $this->addFrontSystem(new HeavyParticleBeam(3, 6, 2, 270, 90));
		$this->addFrontSystem(new HeavyParticleBeam(3, 6, 2, 270, 90));
        $this->addFrontSystem(new HeavyArray(4, 8, 4, 300, 60));
        $this->addFrontSystem(new Thruster(5, 10, 0, 3, 1));
        $this->addFrontSystem(new Thruster(5, 10, 0, 3, 1));

        $this->addAftSystem(new JumpEngine(5, 20, 3, 16));
       	$this->addAftSystem(new TwinArray(3, 6, 2, 90, 270));
        $this->addAftSystem(new Thruster(4, 8, 0, 3, 2));
		$this->addAftSystem(new Thruster(5, 14, 0, 6, 2));
        $this->addAftSystem(new Thruster(4, 8, 0, 3, 2));
        
		$this->addLeftSystem(new HeavyArray(4, 8, 4, 240, 360));
//		$this->addLeftSystem(new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(new HeavyParticleBeam(3, 6, 2, 180, 360));
		$this->addLeftSystem(new Thruster(5, 15, 0, 5, 3));
		
		$this->addRightSystem(new HeavyArray(4, 8, 4, 0, 120));
//		$this->addRightSystem(new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(new HeavyParticleBeam(3, 6, 2, 0, 180));
		$this->addRightSystem(new Thruster(5, 15, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 5, 44));
        $this->addAftSystem(new Structure( 5, 44));
        $this->addLeftSystem(new Structure( 5, 52));
        $this->addRightSystem(new Structure( 5, 52));
        $this->addPrimarySystem(new Structure( 7, 39));
  
	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    8 => "Structure",
                    10 => "Twin Array",
                    13 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
                    6 => "Heavy Array",
                    9 => "Heavy Particle Beam",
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
                    6 => "Heavy Array",
                    9 => "Heavy Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    6 => "Heavy Array",
                    9 => "Heavy Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            )
        );
	    
    }
}

?>
