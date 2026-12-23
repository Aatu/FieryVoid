<?php declare(strict_types=1);
class Halik extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 450;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Halik";
        $this->imagePath = "img/ships/halik.png";
        $this->shipClass = "Halik Fighter-Killer";
        $this->agile = true;
        $this->gravitic = true;
        $this->canvasSize = 100;
        
		$this->notes = 'Ak-Habil Conglomerate';//Corporation producing the design
		$this->isd = 2250;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
	$this->iniativebonus = 60;

        $this->gravitic = true;
        
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 11, 5, 7));
        $this->addPrimarySystem(3, new Engine(4, 9, 0, 10, 2));
    	$this->addPrimarySystem(4, new Hangar(3, 1, 1));
    	$this->addPrimarySystem(5, new GraviticThruster(4, 10, 0, 5, 3));
    	$this->addPrimarySystem(6, new GraviticThruster(4, 10, 0, 5, 4));
		
        $this->addFrontSystem(7, new GraviticThruster(4, 8, 0, 2, 1));
        $this->addFrontSystem(8, new GraviticThruster(4, 8, 0, 2, 1));
        $this->addFrontSystem(9, new GravitonPulsar(3, 6, 2, 180, 0));
        $this->addFrontSystem(10, new GravitonPulsar(3, 6, 2, 240, 60));
        $this->addFrontSystem(11, new GravitonPulsar(3, 6, 2, 270, 90));
        $this->addFrontSystem(12, new GravitonPulsar(3, 6, 2, 270, 90));
        $this->addFrontSystem(13, new GravitonPulsar(3, 6, 2, 300, 120));
        $this->addFrontSystem(14, new GravitonPulsar(3, 6, 2, 0, 180));
        
        $this->addAftSystem(15, new GraviticThruster(4, 10, 0, 5, 2));
        $this->addAftSystem(16, new GraviticThruster(4, 10, 0, 5, 2));
        $this->addAftSystem(17, new GravitonPulsar(3, 6, 2, 90, 270));
        $this->addAftSystem(18, new GravitonPulsar(3, 6, 2, 90, 270));
		
        $this->addPrimarySystem(20, new Structure( 4, 54));
		
		$this->hitChart = array(
			0=> array(
					8 => "Thruster",
					11 => "Scanner",
					14 => "Engine",
					15 => "Hangar",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					10 => "Graviton Pulsar",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Graviton Pulsar",
					17 => "Structure",
					20 => "Primary",
			),
		);

    }
}
?>
