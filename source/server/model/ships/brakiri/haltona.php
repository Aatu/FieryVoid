
<?php
class Haltona extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 525;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Haltona";
        $this->imagePath = "img/ships/haltona.png";
        $this->shipClass = "Haltona Frigate";
        $this->shipSizeClass = 1;
        $this->canvasSize = 100;
        $this->occurence = "rare";
        $this->variantOf = "Halik Fighter-Killer";
        
		$this->notes = 'Ak-Habil Conglomerate';//Corporation producing the design
		$this->isd = 2257;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;

        $this->agile = true;
        $this->gravitic = true;
        
        $this->addPrimarySystem(0, new Reactor(4, 13, 0, -4));
        $this->addPrimarySystem(1, new CnC(6, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 9, 5, 7));
        $this->addPrimarySystem(3, new Engine(4, 9, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(3, 1, 1));
        $this->addPrimarySystem(5, new GraviticThruster(4, 10, 0, 5, 3));
        $this->addPrimarySystem(6, new GraviticThruster(4, 10, 0, 5, 4));
   
        $this->addFrontSystem(7, new GravitonPulsar(3, 5, 2, 270, 90));
        $this->addFrontSystem(8, new GravitonPulsar(3, 5, 2, 270, 90));
        $this->addFrontSystem(9, new GravitonBeam(4, 8, 8, 300, 360));
        $this->addFrontSystem(10, new GravitonBeam(4, 8, 8, 0, 60));
        $this->addFrontSystem(11, new GraviticThruster(4, 8, 0, 2, 1));
        $this->addFrontSystem(12, new GraviticThruster(4, 8, 0, 2, 1));

        $this->addAftSystem(13, new GravitonPulsar(3, 5, 2, 90, 270));
        $this->addAftSystem(14, new GravitonPulsar(3, 5, 2, 90, 270));
        $this->addAftSystem(15, new GraviticThruster(4, 10, 0, 5, 2));
        $this->addAftSystem(16, new GraviticThruster(4, 10, 0, 5, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(18, new Structure(4, 54));
		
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
					7 => "Graviton Beam",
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
