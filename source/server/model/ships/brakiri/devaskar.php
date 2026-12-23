<?php declare(strict_types=1);
class Devaskar extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Devaskar";
        $this->imagePath = "img/ships/devaskar.png";
        $this->shipClass = "Devaskar Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>6, "light"=>12);
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
		$this->notes = 'Ly-Nakir Industries';//Corporation producing the design
		$this->isd = 2228;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.75;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 8, 7));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 10, 3));
        $this->addPrimarySystem(4, new JumpEngine(4, 12, 4, 32));
	$this->addPrimarySystem(5, new Hangar(4, 20));
        $this->addPrimarySystem(6, new ShieldGenerator(4, 12, 4, 2));
   
        $this->addFrontSystem(7, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addFrontSystem(8, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addFrontSystem(9, new GraviticThruster(4, 8, 0, 4, 1));
        $this->addFrontSystem(10, new GraviticThruster(4, 8, 0, 4, 1));
        $this->addFrontSystem(11, new GraviticBolt(3, 5, 2, 300, 120));
        $this->addFrontSystem(12, new GraviticBolt(3, 5, 2, 300, 120));

        $this->addAftSystem(13, new GraviticBolt(3, 5, 2, 120, 300));
        $this->addAftSystem(14, new GraviticBolt(3, 5, 2, 60, 240));        
        $this->addAftSystem(15, new GraviticThruster(3, 16, 0, 5, 2));
        $this->addAftSystem(16, new GraviticThruster(3, 16, 0, 5, 2));

        $this->addLeftSystem(17, new GraviticShield(0, 6, 0, 2, 240, 0));
        $this->addLeftSystem(18, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addLeftSystem(19, new GraviticBolt(3, 5, 2, 120, 300));
        $this->addLeftSystem(20, new GraviticShield(0, 6, 0, 2, 180, 240));
        $this->addLeftSystem(21, new GraviticThruster(4, 13, 0, 5, 3));

        $this->addRightSystem(22, new GraviticShield(0, 6, 0, 2, 0, 120));
        $this->addRightSystem(23, new GraviticBolt(3, 5, 2, 300, 120));
        $this->addRightSystem(24, new GraviticBolt(3, 5, 2, 60, 240));
        $this->addRightSystem(25, new GraviticShield(0, 6, 0, 2, 120, 180));
        $this->addRightSystem(26, new GraviticThruster(4, 13, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(4, 36));
        $this->addAftSystem(28, new Structure(4, 36));
        $this->addLeftSystem(29, new Structure(4, 44));
        $this->addRightSystem(30, new Structure(4, 44));
        $this->addPrimarySystem(32, new Structure(4, 36));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Shield Generator",
					10 => "Jump Engine",
					12 => "Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					8 => "Gravitic Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Gravitic Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Gravitic Shield",
					9 => "Gravitic Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Gravitic Shield",
					9 => "Gravitic Bolt",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}
