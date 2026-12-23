<?php declare(strict_types=1);
class PrivateerLessara extends BaseShip{

    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 490;
        $this->faction = "Raiders";
        $this->phpclass = "PrivateerLessara";
        $this->imagePath = "img/ships/CentauriPrivateerLessara.png";
        $this->shipClass = "Centauri Privateer Lessara Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>18);
		$this->isd = 2124;
        
		$this->notes = "Used only by Centauri Privateers";

        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 4;       
         
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 9, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 8, 4));	
		$this->addPrimarySystem(4, new Hangar(5, 20));	
        
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new CargoBay(4, 20));
        $this->addFrontSystem(8, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(9, new CargoBay(4, 20));
        $this->addFrontSystem(10, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(11, new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(12, new TwinArray(3, 6, 2, 300, 180));
		
        $this->addAftSystem(13, new Thruster(4, 13, 0, 5, 2));
        $this->addAftSystem(14, new Thruster(4, 13, 0, 5, 2));
        $this->addAftSystem(15, new JumpEngine(4, 20, 5, 48));
        $this->addAftSystem(16, new TwinArray(3, 6, 2, 120, 0));
        $this->addAftSystem(17, new TwinArray(3, 6, 2, 0, 240));
        
		$this->addLeftSystem(18, new Thruster(4, 15, 0, 4, 3));
        $this->addLeftSystem(19, new MediumPlasma(3, 5, 3, 240, 60));

    	$this->addRightSystem(20, new Thruster(4, 15, 0, 4, 4));
        $this->addRightSystem(21, new MediumPlasma(3, 5, 3, 300, 120));     
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(5, 44));
        $this->addAftSystem(23, new Structure(5, 44));
        $this->addLeftSystem(24, new Structure(5, 48));
        $this->addRightSystem(25, new Structure(5, 48));
        $this->addPrimarySystem(27, new Structure(5, 44));
		


	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Structure",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			3 => "Thruster",
			6 => "Twin Array",
			9 => "Cargo Bay",
			10 => "Medium Plasma Cannon",
			18 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			9 => "Jump Engine",
			11 => "Twin Array",
			18 => "Structure",
			20 => "Primary",
		),

		3=> array(
			6 => "Thruster",
			8 => "Medium Plasma Cannon",
			18 => "Structure",
			20 => "Primary",
		),

		4=> array(
			6 => "Thruster",
			8 => "Medium Plasma Cannon",
			18 => "Structure",
			20 => "Primary",
		),

	);

		
    }
}
?>