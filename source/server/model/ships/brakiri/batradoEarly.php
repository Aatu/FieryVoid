<?php declare(strict_types=1);
class BatradoEarly extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 460;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "BatradoEarly";
        $this->imagePath = "img/ships/avioki.png";
        $this->shipClass = "Batrado Armed Transport (Early)";
			$this->occurence = "uncommon";
			$this->variantOf = 'Avioki Heavy Cruiser';
        $this->shipSizeClass = 3;
		$this->fighters = array("cargo shuttles"=>4);		
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		
		$this->notes = 'Tor-Sikar LogTech';//Corporation producing the design
		$this->isd = 2238;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.5;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(6, 18, 0, 4));
        $this->addPrimarySystem(1, new CnC(8, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 8, 7));
        $this->addPrimarySystem(3, new Engine(6, 16, 0, 15, 4));
        $this->addPrimarySystem(4, new JumpEngine(5, 10, 4, 28));
		$this->addPrimarySystem(5, new Hangar(5, 4, 1));
   
        $this->addFrontSystem(6, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addFrontSystem(7, new GraviticBolt(3, 5, 2, 300, 120));
        $this->addFrontSystem(8, new GraviticThruster(5, 10, 0, 4, 1));
        $this->addFrontSystem(9, new GraviticThruster(5, 10, 0, 4, 1));

        $this->addAftSystem(10, new GraviticBolt(3, 5, 2, 120, 300));
        $this->addAftSystem(11, new GraviticBolt(3, 5, 2, 60, 240));
        $this->addAftSystem(12, new GraviticThruster(5, 15, 0, 8, 2));
        $this->addAftSystem(13, new GraviticThruster(5, 15, 0, 8, 2));

        $this->addLeftSystem(14, new CargoBay(5, 40));
        $this->addLeftSystem(15, new GraviticThruster(5, 15, 0, 6, 3));

        $this->addRightSystem(16, new CargoBay(5, 40));
        $this->addRightSystem(17, new GraviticThruster(5, 15, 0, 6, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure(6, 36));
        $this->addAftSystem(19, new Structure(6, 36));
        $this->addLeftSystem(20, new Structure(6, 48));
        $this->addRightSystem(21, new Structure(6, 48));
        $this->addPrimarySystem(23, new Structure(6, 44));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Jump Engine",
					12 => "Scanner",
					15 => "Engine",
					16 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Gravitic Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Gravitic Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					8 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					8 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);		
    }
}
