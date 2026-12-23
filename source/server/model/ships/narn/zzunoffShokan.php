<?php declare(strict_types=1);
class zzunoffShoKan extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 550;
		$this->faction = "Narn Regime";
        $this->phpclass = "zzunoffShoKan";
        $this->imagePath = "img/ships/shokar.png";
        $this->shipClass = "Sho'Kan Scout Cruiser";
        $this->limited = 33;
        $this->fighters = array("normal"=>6);
	    
        $this->variantOf = "Sho'Kar Light Scout Cruiser";
	$this->occurence = "common";
	$this->isd = 2216;
 		$this->unofficial = 'S'; //design released after AoG demise

        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        
        $this->iniativebonus = 10;  //+2
        
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 21, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 9, 2));
		$this->addPrimarySystem(4, new JumpEngine(5, 24, 3, 20));
		$this->addPrimarySystem(5, new Hangar(5, 8));
        
        $this->addFrontSystem(6, new TwinArray(3, 6, 2, 270, 90));
        $this->addFrontSystem(7, new MediumPlasma(3, 5, 3, 300, 60));   
        $this->addFrontSystem(8, new TwinArray(3, 6, 2, 270, 90));     
        $this->addFrontSystem(9, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(4, 10, 0, 3, 1));
		

        $this->addAftSystem(11, new TwinArray(3, 6, 2, 120, 300));
        $this->addAftSystem(12, new TwinArray(3, 6, 2, 60, 240));
        $this->addAftSystem(13, new Thruster(3, 12, 0, 5, 2));
        $this->addAftSystem(14, new Thruster(3, 12, 0, 5, 2));
		
		$this->addLeftSystem(15, new MediumPlasma(3, 5, 3, 240, 0));
		$this->addLeftSystem(16, new Thruster(3, 15, 0, 3, 3));
		
		$this->addRightSystem(17, new MediumPlasma(3, 5, 3, 0, 120));
		$this->addRightSystem(18, new Thruster(3, 15, 0, 3, 4));
		

		//structures
        $this->addFrontSystem(19, new Structure(4, 42));
        $this->addAftSystem(20, new Structure(3, 38));
        $this->addLeftSystem(21, new Structure(4, 42));
        $this->addRightSystem(22, new Structure(4, 42));
        $this->addPrimarySystem(24, new Structure(5, 36));        
		
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				11 => "Jump Engine",
				13 => "ELINT Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "Medium Plasma Cannon",
				11 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				9 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				6 => "Thruster",
				9 => "Medium Plasma Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				6 => "Thruster",
				9 => "Medium Plasma Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}
