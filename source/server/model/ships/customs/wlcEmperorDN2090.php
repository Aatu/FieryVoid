<?php declare(strict_types=1);
class wlcEmperorDN2090 extends BaseShip{
/*Wolfgang Lackner's ongoing campaign*/
/*Centauri Emperor Dreadnought, refit ISD 2090*/
/*enormous ship implemented as a capital*/
    
    	function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1100;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "wlcEmperorDN2090";
        $this->shipClass = "Emperor Dreadnought";
		$this->variantOf = "Garut Survey Ship";
	$this->limited = 10;   
        //$this->occurence = "rare"; 
        $this->fighters = array("heavy"=>24); 
		$this->unofficial = true;
		$this->isd = 2090;
		
		$this->notes = 'ALTERNATE UNIVERSE - unit designed for "In ancient times" campaign';

        $this->shipSizeClass = 3; //Enormousis not implemented
        $this->Enormous = true;		
        $this->forwardDefense = 19;
        $this->sideDefense = 20;
	$this->iniativebonus = 0;

        $this->imagePath = "img/ships/sakar.png";



        $this->turncost = 2;
        $this->turndelaycost = 2;
        $this->accelcost = 8;
        $this->rollcost = 6;
        $this->pivotcost = 6;
       
        $this->addPrimarySystem(0, new Reactor(6, 36, 0, 0));
        //$this->addPrimarySystem(new CnC(6, 25, 0, 0)); //no dual bridges!!! - combine into one stronger instead
        //$this->addPrimarySystem(new CnC(7, 16, 0, 0)); 
	$this->addPrimarySystem(1, new CnC(7, 40, 0, 0)); //"combined" bridge
        $this->addPrimarySystem(2, new Scanner(5, 25, 6, 9));
        $this->addPrimarySystem(3, new Engine(5, 36, 0, 12, 3));
	$this->addPrimarySystem(4, new Hangar(5, 12));
	$this->addPrimarySystem(5, new AssaultLaser(4, 6, 4, 0, 360));
	$this->addPrimarySystem(6, new TwinArray(3, 6, 2, 0, 360));
        
	$this->addFrontSystem(7, new Thruster(3, 20, 0, 5, 1));
        $this->addFrontSystem(8, new Thruster(3, 20, 0, 5, 1));
	$this->addFrontSystem(9, new Hangar(3, 18));
        $this->addFrontSystem(10, new AssaultLaser(3, 6, 4, 240, 360));
	$this->addFrontSystem(11, new AssaultLaser(3, 6, 4, 300, 60));
	$this->addFrontSystem(12, new AssaultLaser(3, 6, 4, 300, 60));
	$this->addFrontSystem(13, new AssaultLaser(3, 6, 4, 0, 120));
        $this->addFrontSystem(14, new TwinArray(3, 6, 2, 240, 60));
	$this->addFrontSystem(15, new TwinArray(3, 6, 2, 300, 120));
	$this->addFrontSystem(16, new SentinelPointDefense(2, 4, 2, 240, 60));
	$this->addFrontSystem(17, new SentinelPointDefense(2, 4, 2, 300, 120));
		
        $this->addAftSystem(18, new Thruster(4, 16, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(4, 16, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(4, 16, 0, 3, 2));
        $this->addAftSystem(21, new Thruster(4, 16, 0, 3, 2));
	$this->addAftSystem(22, new JumpEngine(5, 32, 6, 20));
	$this->addAftSystem(23, new AssaultLaser(3, 6, 4, 120, 240));
	$this->addAftSystem(24, new AssaultLaser(3, 6, 4, 120, 240));
	$this->addAftSystem(25, new TwinArray(3, 6, 2, 120, 300));
	$this->addAftSystem(26, new TwinArray(3, 6, 2, 60, 240));
	$this->addAftSystem(27, new SentinelPointDefense(2, 4, 2, 90, 270));
		
	$this->addLeftSystem(28, new Thruster(4, 30, 0, 8, 3));
        $this->addLeftSystem(29, new AssaultLaser(3, 6, 4, 240, 360));
	$this->addLeftSystem(30, new TwinArray(3, 6, 2, 180, 360));
	$this->addLeftSystem(31, new TwinArray(3, 6, 2, 180, 360));
	$this->addLeftSystem(32, new CargoBay(3, 12));
		
	$this->addRightSystem(33, new Thruster(4, 30, 0, 8, 4));
        $this->addRightSystem(34, new AssaultLaser(3, 6, 4, 0, 120));
	$this->addRightSystem(35, new TwinArray(3, 6, 2, 0, 180));
	$this->addRightSystem(36, new TwinArray(3, 6, 2, 0, 180));
	$this->addRightSystem(37, new CargoBay(3, 12));
		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(38, new Structure( 4, 110));
        $this->addAftSystem(39, new Structure( 4, 140));
        $this->addLeftSystem(40, new Structure( 4, 120));
        $this->addRightSystem(41, new Structure( 4, 120));
        $this->addPrimarySystem(43, new Structure( 5, 112));


       
	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Structure",
			9 => "Twin Array",
			10 => "Assault Laser",
			13 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			7 => "Assault Laser",
			9 => "Sentinel Point Defense",
			10 => "Twin Array",
			12 => "Hangar",
			18 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			7 => "Jump Engine",
			8 => "Sentinel Point Defense",
			9 => "Twin Array",
			11 => "Assault Laser",
			18 => "Structure",
			20 => "Primary",
		),

		3=> array(
			5 => "Thruster",
			8 => "Twin Array",
			10 => "Assault Laser",
			11 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),

		4=> array(
			5 => "Thruster",
			8 => "Twin Array",
			10 => "Assault Laser",
			11 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
		),

	);


    }
}
