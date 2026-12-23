<?php declare(strict_types=1);
class zzunoffNaSton extends BaseShip{
    	/*Narn Na'Ston Explorer, Showdowns-10 (unofficial)*/
	/*it's not a T'Loth variant, but is based on T'Loth hull elements - so I used T'Loth image*/

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 900;
		$this->faction = "Narn Regime";
        $this->phpclass = "zzunoffNaSton";
        $this->imagePath = "img/ships/tloth.png";
        $this->shipClass = "Na'Ston Explorer";
		$this->fighters = array("cargo shuttles"=>12); 
        

	//$this->occurence = "rare";
	$this->limited = 33;
	$this->isd = 2221;
 		$this->unofficial = 'S'; //design released after AoG demise
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		//exploration ship


        $this->forwardDefense = 17;
        $this->sideDefense = 18;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0; 


        $this->addPrimarySystem(0, new Reactor(5, 21, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 27, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 24, 6, 8));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 3));
		$this->addPrimarySystem(4, new JumpEngine(5, 24, 3, 20));
		$this->addPrimarySystem(5, new Hangar(5, 14, 12));
        $this->addPrimarySystem(6, new CargoBay(2, 50));
        
	//fwd
        $this->addFrontSystem(7, new TwinArray(2, 6, 2, 240, 60));
        $this->addFrontSystem(8, new TwinArray(2, 6, 2, 270, 90));
        $this->addFrontSystem(9, new TwinArray(2, 6, 2, 300, 120));
        $this->addFrontSystem(10, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(11, new Thruster(4, 15, 0, 4, 1));
      
	//aft
	$this->addAftSystem(12, new TwinArray(2, 6, 2, 90, 270));
	$this->addAftSystem(13, new TwinArray(2, 6, 2, 90, 270));
	$this->addAftSystem(14, new Thruster(4, 9, 0, 3, 2));
	$this->addAftSystem(15, new Thruster(4, 9, 0, 3, 2));
	$this->addAftSystem(16, new Thruster(4, 9, 0, 3, 2));
	$this->addAftSystem(17, new Thruster(4, 9, 0, 3, 2));
	$this->addAftSystem(18, new Thruster(4, 9, 0, 3, 2));
	$this->addAftSystem(19, new Thruster(4, 9, 0, 3, 2));
        
	//left
	$this->addLeftSystem(20, new TwinArray(2, 6, 2, 180, 0));
	$this->addLeftSystem(21, new MediumPlasma(4, 5, 3, 300, 0));
	$this->addLeftSystem(22, new MediumPlasma(4, 5, 3, 300, 0));
        $this->addLeftSystem(23, new Thruster(4, 20, 0, 6, 3));
              
	//right
	$this->addRightSystem(24, new TwinArray(2, 6, 2, 0, 180));
	$this->addRightSystem(25, new MediumPlasma(4, 5, 3, 0, 60));
	$this->addRightSystem(26, new MediumPlasma(4, 5, 3, 0, 60));
	$this->addRightSystem(27, new Thruster(4, 20, 0, 6, 4));

	//structures
        $this->addFrontSystem(28, new Structure(4, 52));
        $this->addAftSystem(29, new Structure(4, 75));
        $this->addLeftSystem(30, new Structure(4, 75));
        $this->addRightSystem(31, new Structure(4, 75));
        $this->addPrimarySystem(33, new Structure(5, 68));
		
		/*NOTE: Na'Ston hit chart on SCS seems to be in error, I correct it as I see fit*/
		$this->hitChart = array( 
			0=> array(
				7 => "Structure",
				9 => "Cargo Bay",
				11 => "Jump Engine",
				13 => "ELINT Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				9 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				10 => "Thruster",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				7 => "Medium Plasma Cannon",
				9 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				7 => "Medium Plasma Cannon",
				9 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
		);	
    }
}
?>
