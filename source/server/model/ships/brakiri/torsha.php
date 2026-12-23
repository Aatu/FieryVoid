<?php declare(strict_types=1);
class Torsha extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 800;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Torsha";
        $this->imagePath = "img/ships/torsha.png";
        $this->shipClass = "Torsha Scout Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>6, "light"=>12);
        $this->occurence = "rare";
        $this->variantOf = "Devaskar Carrier";
        
		$this->notes = 'Ly-Nakir Industries';//Corporation producing the design
		$this->isd = 2251;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.75;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 14, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(4, 20, 9, 9));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 10, 3));
	    $this->addPrimarySystem(4, new Hangar(4, 20));
        $this->addPrimarySystem(5, new ShieldGenerator(4, 12, 4, 2));
   
        $this->addFrontSystem(6, new GravitonPulsar(3, 5, 2, 240, 60));
        $this->addFrontSystem(7, new GravitonPulsar(3, 5, 2, 240, 60));
        $this->addFrontSystem(8, new GraviticThruster(4, 8, 0, 4, 1));
        $this->addFrontSystem(9, new GraviticThruster(4, 8, 0, 4, 1));
        $this->addFrontSystem(10, new GravitonPulsar(3, 5, 2, 300, 120));
        $this->addFrontSystem(11, new GravitonPulsar(3, 5, 2, 300, 120));

        $this->addAftSystem(12, new GraviticBolt(3, 5, 2, 120, 300));
        $this->addAftSystem(13, new GraviticBolt(3, 5, 2, 60, 240));  
        $this->addAftSystem(14, new GraviticThruster(3, 16, 0, 5, 2));
        $this->addAftSystem(15, new GraviticThruster(3, 16, 0, 5, 2));

        $this->addLeftSystem(16, new GraviticShield(0, 6, 0, 2, 240, 0));
        $this->addLeftSystem(17, new GravitonPulsar(3, 5, 2, 240, 60));
        $this->addLeftSystem(18, new GravitonPulsar(3, 5, 2, 120, 300));
        $this->addLeftSystem(19, new GraviticShield(0, 6, 0, 2, 180, 240));
        $this->addLeftSystem(20, new GraviticThruster(4, 13, 0, 5, 3));

        $this->addRightSystem(21, new GraviticShield(0, 6, 0, 2, 0, 120));
        $this->addRightSystem(22, new GravitonPulsar(3, 5, 2, 300, 120));
        $this->addRightSystem(23, new GravitonPulsar(3, 5, 2, 60, 240));
        $this->addRightSystem(24, new GraviticShield(0, 6, 0, 2, 120, 180));
        $this->addRightSystem(25, new GraviticThruster(4, 13, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure(4, 36));
        $this->addAftSystem(27, new Structure(4, 36));
        $this->addLeftSystem(28, new Structure(4, 44));
        $this->addRightSystem(29, new Structure(4, 44));
        $this->addPrimarySystem(31, new Structure(4, 36));
		
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Shield Generator",
					12 => "ELINT Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					8 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "TAG:Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Gravitic Shield",
					9 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Gravitic Shield",
					9 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}
