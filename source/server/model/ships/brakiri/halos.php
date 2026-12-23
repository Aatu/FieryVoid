<?php declare(strict_types=1);
class Halos extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 800;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Halos";
        $this->imagePath = "img/ships/halos.png";
        $this->shipClass = "Halos Heavy Scout";
        $this->shipSizeClass = 3;
        $this->occurence = "rare";
	    $this->variantOf = "Avioki Heavy Cruiser";
        
		$this->notes = 'Ak-Habil Conglomerate';//Corporation producing the design
		$this->isd = 2250;
		
        $this->forwardDefense = 14;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.5;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(6, 22, 0, 9));
        $this->addPrimarySystem(1, new CnC(8, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 16, 10, 10));
        $this->addPrimarySystem(3, new Engine(6, 16, 0, 15, 4));
        $this->addPrimarySystem(4, new JumpEngine(5, 12, 4, 28));
	$this->addPrimarySystem(5, new Hangar(5, 2, 1));
   
        $this->addFrontSystem(6, new GravitonPulsar(3, 5, 2, 240, 60));
        $this->addFrontSystem(7, new GravitonPulsar(3, 5, 2, 300, 120));
        $this->addFrontSystem(8, new GraviticThruster(5, 10, 0, 4, 1));
        $this->addFrontSystem(9, new GraviticThruster(5, 10, 0, 4, 1));

        $this->addAftSystem(10, new GravitonPulsar(3, 5, 2, 120, 300));
        $this->addAftSystem(11, new GravitonPulsar(3, 5, 2, 60, 240));
        $this->addAftSystem(12, new GraviticThruster(5, 15, 0, 8, 2));
        $this->addAftSystem(13, new GraviticThruster(5, 15, 0, 8, 2));

        $this->addLeftSystem(14, new GravitonPulsar(4, 5, 2, 240, 60));
        $this->addLeftSystem(15, new GraviticCannon(5, 6, 5, 300, 0));
        $this->addLeftSystem(16, new GraviticThruster(5, 15, 0, 6, 3));

        $this->addRightSystem(17, new GravitonPulsar(4, 5, 2, 300, 120));
        $this->addRightSystem(18, new GraviticCannon(5, 6, 5, 0, 60));
        $this->addRightSystem(19, new GraviticThruster(5, 15, 0, 6, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure(6, 36));
        $this->addAftSystem(21, new Structure(6, 36));
        $this->addLeftSystem(22, new Structure(6, 48));
        $this->addRightSystem(23, new Structure(6, 48));
        $this->addPrimarySystem(25, new Structure(6, 44));
		
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Jump Engine",
					12 => "ELINT Scanner",
					15 => "Engine",
					16 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Gravitic Cannon",
					8 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Gravitic Cannon",
					8 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
		);
		
		
    }
}
