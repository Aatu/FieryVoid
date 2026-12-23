<?php declare(strict_types=1);
class Calorta extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 570;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Calorta";
        $this->imagePath = "img/ships/calorta.png";
        $this->shipClass = "Calorta Elint Cruiser";
        $this->occurence = "uncommon";
        $this->limited = 33;
        $this->variantOf = "Ikorta Light Assault Cruiser";
        
		$this->notes = 'Pri-Wakat Concepts & Solutions';//Corporation producing the design
		$this->isd = 2250;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(7, 18, 0, 2));
        $this->addPrimarySystem(1, new CnC(8, 12, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(6, 20, 9, 9));
        $this->addPrimarySystem(3, new Engine(6, 14, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(6, 2, 2));
        $this->addAftSystem(5, new GraviticThruster(6, 15, 0, 6, 1));
        $this->addAftSystem(6, new GraviticThruster(6, 18, 0, 10, 2));
        $this->addAftSystem(7, new GravitonPulsar(4, 5, 2, 90, 270));

        $this->addLeftSystem(8, new GravitonPulsar(4, 5, 2, 240, 60));
        $this->addLeftSystem(9, new GravitonPulsar(4, 5, 2, 240, 0));
        $this->addLeftSystem(10, new GravitonPulsar(4, 5, 2, 180, 0));
        $this->addLeftSystem(11, new GraviticThruster(6, 15, 0, 6, 3));

        $this->addRightSystem(12, new GravitonPulsar(4, 5, 2, 300, 120));
        $this->addRightSystem(13, new GravitonPulsar(4, 5, 2, 0, 120));
        $this->addRightSystem(14, new GravitonPulsar(4, 5, 2, 0, 180));
        $this->addRightSystem(15, new GraviticThruster(6, 15, 0, 6, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(17, new Structure(7, 40));
        $this->addLeftSystem(18, new Structure(6, 48));
        $this->addRightSystem(19, new Structure(6, 48));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "2:Thruster",
					11 => "2:Graviton Pulsar",
					14 => "ELINT Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			3=> array(
					4 => "Thruster",
					10 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					10 => "Graviton Pulsar",
					18 => "Structure",
					20 => "Primary",
			),
		);
		
    }
}
