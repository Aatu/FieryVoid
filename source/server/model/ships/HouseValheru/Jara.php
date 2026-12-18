<?php declare(strict_types=1);
class Jara extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
		$this->faction = "House Valheru";
        $this->phpclass = "Jara";
        $this->imagePath = "img/ships/jara.png";
        $this->shipClass = "Jara Skirmisher";
//			$this->variantOf = "Haven Patrol Boat";
//			$this->occurence = "rare";
        $this->agile = true;
        $this->canvasSize = 100;
		$this->unofficial = true;

	    $this->notes = 'Common variant if part of a House Valheru only force.';
	    
	    $this->isd = 2150;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 70; //14 *5
         
        $this->addPrimarySystem(new Reactor(4, 10, 0, 2));
        $this->addPrimarySystem(new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(new Scanner(3, 10, 3, 7));
        $this->addPrimarySystem(new Engine(3, 9, 0, 10, 2));
		$this->addPrimarySystem(new Hangar(4, 1, 1));
		$this->addPrimarySystem(new Thruster(2, 10, 0, 4, 3));
		$this->addPrimarySystem(new Thruster(2, 10, 0, 4, 4));
		
        $this->addFrontSystem(new TwinArray(2, 6, 2, 180, 60));
		$this->addFrontSystem(new TwinArray(3, 6, 2, 270, 90));
        $this->addFrontSystem(new TwinArray(2, 6, 2, 300, 180));
//		$this->addFrontSystem(new HeavyParticleBeam(3, 6, 2, 270, 90));
        $this->addFrontSystem(new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(new Thruster(2, 8, 0, 2, 1));
		
		$this->addAftSystem(new TwinArray(2, 6, 2, 120, 360));
        $this->addAftSystem(new TwinArray(2, 6, 2, 0, 240));
        $this->addAftSystem(new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(new Thruster(2, 10, 0, 5, 2));
       
        $this->addPrimarySystem(new Structure( 4, 33));

		$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        11 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        10 => "Twin Array",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        10 => "Twin Array",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
	    
		
    }

}



?>
