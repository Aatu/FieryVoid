<?php declare(strict_types=1);
class VelraxKareshAssaultCarrierRefit2 extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 355;
	$this->faction = "Nexus Velrax Republic";
        $this->phpclass = "VelraxKareshAssaultCarrierRefit2";
        $this->imagePath = "img/ships/Nexus/velraxHisshrim.png";
        $this->shipClass = "Karesh Assault Carrier (2115)";
			$this->variantOf = "Hisshrim Patrol Carrier (2105)";
			$this->occurence = "uncommon";
	    $this->isd = 2115;
        $this->canvasSize = 125;
		$this->unofficial = true;

        $this->fighters = array("assault shuttles"=>12, "Breaching Pods"=>2);

        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 8, 4));
        $this->addAftSystem(4, new Thruster(3, 15, 0, 6, 1));
        $this->addAftSystem(5, new Thruster(4, 20, 0, 8, 2));

        $this->addLeftSystem(6, new Quarters(3, 12));
        $this->addLeftSystem(7, new NexusStreakInterceptor(2, 4, 1, 180, 60));
        $this->addLeftSystem(8, new DualIonBolter(2, 4, 4, 240, 60));
        $this->addLeftSystem(9, new DualIonBolter(2, 4, 4, 120, 300));
		$this->addLeftSystem(10, new Hangar(3, 8, 6, 3));
        $this->addLeftSystem(11, new Thruster(3, 12, 0, 4, 3));

        $this->addRightSystem(12, new CargoBay(3, 12));
        $this->addRightSystem(13, new NexusStreakInterceptor(2, 4, 1, 300, 180));
        $this->addRightSystem(14, new DualIonBolter(2, 4, 4, 300, 120));
        $this->addRightSystem(15, new DualIonBolter(2, 4, 4, 60, 240));
		$this->addRightSystem(16, new Hangar(3, 8, 6, 3));
        $this->addRightSystem(17, new Thruster(3, 12, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(19, new Structure(4, 50));
        $this->addLeftSystem(20, new Structure(4, 50));
        $this->addRightSystem(21, new Structure(4, 50));
    
            $this->hitChart = array(
        		0=> array(
        				7 => "Structure",
        				12 => "2:Thruster",
        				15 => "Scanner",
        				17 => "Engine",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				4 => "Thruster",
        				6 => "Dual Ion Bolter",
						8 => "Quarters",
						10 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				6 => "Dual Ion Bolter",
						8 => "Cargo Bay",
						10 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
