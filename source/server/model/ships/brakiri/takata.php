<?php declare(strict_types=1);
class Takata extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	    $this->pointCost = 950;
	    $this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Takata";
        $this->imagePath = "img/ships/tashkat.png"; 
        $this->shipClass = "Takata Mine Cruiser";
        $this->variantOf = "Tashkat Advanced Cruiser";
        $this->occurence = "rare";
        $this->shipSizeClass = 3;

        $this->limited = 33;
		$this->notes = 'Im-Rehsa Technologies';//Corporation producing the design
	    $this->isd = 2264;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        


        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 2*5;
        $this->gravitic = true;

    $this->addPrimarySystem(0, new Reactor(6, 27, 0, 2));
    $this->addPrimarySystem(1, new CnC(8, 16, 0, 0));
    $this->addPrimarySystem(2, new Scanner(6, 16, 9, 10));
    $this->addPrimarySystem(3, new Engine(6, 18, 0, 16, 2));
	$this->addPrimarySystem(4, new ShieldGenerator(5, 16, 4, 4));
    $this->addPrimarySystem(5, new JumpEngine(6, 20, 6, 16));
	$this->addPrimarySystem(6, new Hangar(6, 3, 2));
   

	$this->addFrontSystem(7, new GraviticShield(0, 6, 0, 3, 240, 0));
	$this->addFrontSystem(8, new GravitonPulsar(3, 5, 2, 240, 60));
	$this->addFrontSystem(9, new GravitonPulsar(3, 5, 2, 300, 120));
	$this->addFrontSystem(10, new GraviticMine(4, 0, 0, 300, 60));
	$this->addFrontSystem(11, new GraviticMine(4, 0, 0, 300, 60));
	$this->addFrontSystem(12, new GraviticMine(4, 0, 0, 300, 60));
	$this->addFrontSystem(13, new GraviticShield(0, 6, 0, 3, 0, 120));
	$this->addFrontSystem(14, new GraviticThruster(5, 10, 0, 6, 1));
	$this->addFrontSystem(15, new GraviticThruster(5, 10, 0, 6, 1));
   
	$this->addAftSystem(16, new GraviticShield(0, 6, 0, 3, 180, 240));
	$this->addAftSystem(17, new GraviticShield(0, 6, 0, 3, 120, 180));
    $this->addAftSystem(18, new GravitonPulsar(3, 5, 2, 120, 300));
	$this->addAftSystem(19, new GravitonPulsar(3, 5, 2, 90, 270));
    $this->addAftSystem(20, new GravitonPulsar(4, 8, 8, 60, 240));
    $this->addAftSystem(21, new GraviticThruster(5, 15, 0, 8, 2));
    $this->addAftSystem(22, new GraviticThruster(5, 15, 0, 8, 2));


    $this->addLeftSystem(23, new GraviticThruster(5, 13, 0, 8, 3));
	$this->addLeftSystem(24, new GraviticMine(4, 12, 16, 240, 360));
	$this->addLeftSystem(25, new GraviticMine(4, 12, 16, 240, 360));	
        
    $this->addRightSystem(26, new GraviticThruster(5, 13, 0, 8, 4));
    $this->addRightSystem(27, new GraviticMine(4, 12, 16, 0, 120));
    $this->addRightSystem(28, new GraviticMine(4, 12, 16, 0, 120));	

        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure(5, 46));
        $this->addAftSystem(30, new Structure(5, 42));
        $this->addLeftSystem(31, new Structure(5, 48));
        $this->addRightSystem(32, new Structure(5, 48));
        $this->addPrimarySystem(34, new Structure(6, 40));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Shield Generator",
					10 => "Jump Engine",
					12 => "Scanner",
					15 => "Engine",
					16 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					5 => "Gravitic Shield",
					7 => "Graviton Pulsar",
					10 => "Gravitic Mine",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Gravitic Shield",
					11 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					8 => "Gravitic Mine",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					8 => "Gravitic Mine",
					18 => "Structure",
					20 => "Primary",
			),
		);
				
    }
}
?>
