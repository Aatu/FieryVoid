<?php declare(strict_types=1);
class Preyhawk extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 575;
	$this->faction = "Drazi Freehold";
        $this->phpclass = "Preyhawk";
        $this->imagePath = "img/ships/drazi/DraziPreyhawk.png";
        $this->shipClass = "Preyhawk Battlecruiser";
        $this->occurence = "rare";
	    $this->variantOf = "Sunhawk Battlecruiser";
	    $this->isd = 2232;
        $this->canvasSize = 200;

        $this->forwardDefense = 14;
        $this->sideDefense = 13;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;

        $this->addPrimarySystem(0, new Reactor(5, 14, 0, 2));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addFrontSystem(5, new ScatterPulsar(4, 4, 2, 300, 60));
        $this->addAftSystem(6, new Thruster(4, 15, 0, 5, 1));
        $this->addAftSystem(7, new Thruster(5, 21, 0, 10, 2));

        $this->addLeftSystem(8, new HeavyBolter(4, 10, 6, 240, 0));
        $this->addLeftSystem(9, new QuadPulsar(4, 10, 4, 240, 0));
        $this->addLeftSystem(10, new Thruster(4, 15, 0, 5, 3));
        $this->addLeftSystem(11, new ScatterPulsar(4, 4, 2, 240, 60));

        $this->addRightSystem(12, new HeavyBolter(4, 10, 6, 0, 120));
        $this->addRightSystem(13, new QuadPulsar(4, 10, 4, 0, 120));
        $this->addRightSystem(14, new Thruster(4, 15, 0, 5, 4));
        $this->addRightSystem(15, new ScatterPulsar(4, 4, 2, 300, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(17, new Structure(6, 36));
        $this->addLeftSystem(18, new Structure(5, 44));
        $this->addRightSystem(19, new Structure(5, 44));
    
            $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "2:Thruster",
					12 => "1:Scatter Pulsar",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				3 => "Thruster",
        				5 => "Quad Pulsar",
        				7 => "Heavy Bolter",
					9 => "Scatter Pulsar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				3 => "Thruster",
        				5 => "Quad Pulsar",
        				7 => "Heavy Bolter",
					9 => "Scatter Pulsar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
